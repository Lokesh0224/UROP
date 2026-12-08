"""Standalone semantic duplicate-scoring API."""

from __future__ import annotations

import hmac
import logging
import os
import time
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Any, Callable

import numpy as np
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, StrictStr, field_validator

logger = logging.getLogger("ai_service")
DEFAULT_MODEL = "sentence-transformers/all-MiniLM-L6-v2"


@dataclass(frozen=True)
class Settings:
    embedding_model_path: str = DEFAULT_MODEL
    max_description_length: int = 2000
    max_candidates: int = 50

    @classmethod
    def from_env(cls) -> "Settings":
        return cls(
            embedding_model_path=os.getenv("EMBEDDING_MODEL_PATH", DEFAULT_MODEL),
            max_description_length=int(os.getenv("MAX_DESCRIPTION_LENGTH", "2000")),
            max_candidates=int(os.getenv("MAX_CANDIDATES", "50")),
        )


class Candidate(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    id: StrictStr
    description: StrictStr

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str) -> str:
        return " ".join(value.split())


class DuplicateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    description: StrictStr
    candidates: list[Candidate]

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str) -> str:
        return " ".join(value.split())


def _default_loader(model_path: str) -> Any:
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(model_path)


def _error(status_code: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status_code, content={"error": {"code": code, "message": message}})


def create_app(
    settings: Settings | None = None,
    embedder_loader: Callable[[str], Any] | None = None,
) -> FastAPI:
    config = settings or Settings.from_env()
    loader = embedder_loader or _default_loader

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.embedder = None
        try:
            app.state.embedder = loader(config.embedding_model_path)
            logger.info("embedding model loaded")
        except Exception as exc:  # Startup remains available for health and empty requests.
            logger.error("embedding model load failed: %s", type(exc).__name__)
        yield
        app.state.embedder = None

    app = FastAPI(lifespan=lifespan)

    @app.middleware("http")
    async def require_service_key(request: Request, call_next):
        key = os.getenv("AI_SERVICE_API_KEY")
        if os.getenv("VERCEL") and not key:
            return _error(503, "not_configured", "Service authentication is not configured.")
        if key and not hmac.compare_digest(request.headers.get("authorization", ""), f"Bearer {key}"):
            return _error(401, "unauthorized", "Service authentication required.")
        return await call_next(request)

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(request: Request, exc: RequestValidationError):
        # Deliberately discard validation details: they can contain submitted text.
        return _error(422, "invalid_request", "Request body is invalid.")

    @app.get("/health")
    async def health(request: Request):
        loaded = request.app.state.embedder is not None
        return {"status": "ok" if loaded else "degraded", "model_loaded": loaded}

    @app.post("/duplicates")
    async def duplicates(payload: DuplicateRequest, request: Request):
        started = time.perf_counter()
        description = payload.description
        candidates = payload.candidates
        if not description:
            return _error(422, "invalid_request", "Description must not be blank.")
        if len(description) > config.max_description_length or any(
            not item.description or len(item.description) > config.max_description_length
            for item in candidates
        ):
            return _error(422, "invalid_request", "A description is blank or exceeds the configured length limit.")
        if len(candidates) > config.max_candidates:
            return _error(422, "invalid_request", "Candidate count exceeds the configured limit.")
        ids = [item.id for item in candidates]
        if any(not candidate_id.strip() or len(candidate_id) > 100 for candidate_id in ids) or len(set(ids)) != len(ids):
            return _error(422, "invalid_request", "Candidate ids must be non-empty, unique strings of at most 100 characters.")
        if not candidates:
            return {"results": []}

        embedder = request.app.state.embedder
        if embedder is None:
            return _error(503, "model_unavailable", "The embedding model is unavailable.")
        try:
            texts = [description, *(candidate.description for candidate in candidates)]
            vectors = np.asarray(embedder.encode(texts), dtype=np.float64) #converts the description and all candidate descriptions into embedding vectors.
            if vectors.ndim != 2 or vectors.shape[0] != len(texts) or not np.isfinite(vectors).all():
                raise ValueError("invalid embedding output")
            norms = np.linalg.norm(vectors, axis=1, keepdims=True) #Calculate each vector’s length
            normalized = np.divide(vectors, norms, out=np.zeros_like(vectors), where=norms != 0) #Normalize the embeddings
            raw_scores = np.clip(normalized[1:] @ normalized[0], -1.0, 1.0) #Calculate cosine similarity
            results = [
                {"id": candidate.id, "index": index, "score": round(float(raw_scores[index]), 6)} #Round and rank the scores
                for index, candidate in enumerate(candidates)
            ]
            results.sort(key=lambda result: -result["score"])
            logger.info("scored candidates=%d duration_ms=%.2f", len(candidates), (time.perf_counter() - started) * 1000)
            return {"results": results}
        except Exception as exc:
            logger.error("inference failed candidates=%d error_type=%s", len(candidates), type(exc).__name__)
            return _error(500, "inference_failed", "Unable to score candidates.")

    return app


app = create_app()
