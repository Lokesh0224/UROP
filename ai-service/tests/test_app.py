import json
from contextlib import asynccontextmanager

import numpy as np
import pytest
from httpx import ASGITransport, AsyncClient

from app import Settings, create_app


class HashedEmbedder:
    def encode(self, texts):
        rows = []
        for text in texts:
            vec = np.zeros(64)
            for word in text.lower().split():
                vec[sum(word.encode()) % len(vec)] += 1
            rows.append(vec)
        return np.asarray(rows)


@asynccontextmanager
async def client(loader=None, settings=None):
    app = create_app(settings=settings, embedder_loader=loader or (lambda _path: HashedEmbedder()))
    async with app.router.lifespan_context(app):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
            yield c


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_health_ok_and_degraded_and_loader_once():
    calls = []
    async with client(lambda path: calls.append(path) or HashedEmbedder()) as c:
        assert (await c.get("/health")).json() == {"status": "ok", "model_loaded": True}
        for i in range(3):
            await c.post("/duplicates", json={"description": "a b", "candidates": [{"id": str(i), "description": "a b"}]})
    assert len(calls) == 1
    async with client(lambda _path: (_ for _ in ()).throw(RuntimeError("secret"))) as c:
        assert (await c.get("/health")).json() == {"status": "degraded", "model_loaded": False}


@pytest.mark.anyio
async def test_empty_candidates_when_model_unavailable():
    async with client(lambda _path: 1 / 0) as c:
        assert (await c.post("/duplicates", json={"description": "valid", "candidates": []})).json() == {"results": []}


@pytest.mark.anyio
async def test_ranking_stable_ties_identical_and_range():
    async with client() as c:
        r = await c.post("/duplicates", json={"description": "alpha beta", "candidates": [
            {"id": "a", "description": "alpha"}, {"id": "b", "description": "alpha"},
            {"id": "same", "description": "alpha beta"}, {"id": "other", "description": "gamma"},
        ]})
        results = r.json()["results"]
        assert [x["id"] for x in results] == ["same", "a", "b", "other"]
        assert results[0]["score"] == pytest.approx(1.0)
        assert all(-1 <= x["score"] <= 1 for x in results)
        assert [x["score"] for x in results] == sorted((x["score"] for x in results), reverse=True)


@pytest.mark.parametrize("body", [
    {}, {"description": "  \n", "candidates": []}, {"description": 12, "candidates": []},
    {"description": "valid", "candidates": "bad"},
    {"description": "valid", "candidates": [{"id": "x", "description": " "}]},
    {"description": "valid", "candidates": [{"id": "", "description": "x"}]},
    {"description": "valid", "candidates": [{"id": "  \t", "description": "x"}]},
    {"description": "valid", "candidates": [{"description": "x"}]},
    {"description": "valid", "candidates": [{"id": "x" * 101, "description": "x"}]},
    {"description": "valid", "candidates": [{"id": "x", "description": "x"}, {"id": "x", "description": "y"}]},
    {"description": "valid", "candidates": [{"id": "x", "description": 3}]},
])
@pytest.mark.anyio
async def test_invalid_requests_are_sanitized(body):
    secret = "submitted-secret-text"
    body = json.loads(json.dumps(body).replace("valid", secret))
    async with client(settings=Settings(max_description_length=10, max_candidates=1)) as c:
        response = await c.post("/duplicates", json=body)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "invalid_request"
    assert secret not in response.text


@pytest.mark.anyio
async def test_length_and_count_limits_and_invalid_json():
    async with client(settings=Settings(max_description_length=3, max_candidates=1)) as c:
        assert (await c.post("/duplicates", json={"description": "long", "candidates": []})).status_code == 422
        assert (await c.post("/duplicates", json={"description": "ok", "candidates": [
            {"id": "a", "description": "a"}, {"id": "b", "description": "b"}
        ]})).status_code == 422
        assert (await c.post("/duplicates", json={"description": "ok", "candidates": [{"id": "a", "description": "long"}]})).status_code == 422
        response = await c.post("/duplicates", content="{bad", headers={"content-type": "application/json"})
        assert response.status_code == 422
        assert response.json() == {"error": {"code": "invalid_request", "message": "Request body is invalid."}}


@pytest.mark.anyio
async def test_inference_failure_is_generic():
    class Broken:
        def encode(self, _texts):
            raise RuntimeError("private inference detail")
    async with client(lambda _path: Broken()) as c:
        response = await c.post("/duplicates", json={"description": "a", "candidates": [{"id": "x", "description": "b"}]})
    assert response.status_code == 500
    assert response.json() == {"error": {"code": "inference_failed", "message": "Unable to score candidates."}}
    assert "private inference detail" not in response.text


@pytest.mark.anyio
async def test_service_authentication(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_API_KEY", "test-service-key")
    async with client() as c:
        assert (await c.get("/health")).status_code == 401
        assert (await c.get("/health", headers={"authorization": "Bearer wrong"})).status_code == 401
        assert (await c.get("/health", headers={"authorization": "Bearer test-service-key"})).status_code == 200


@pytest.mark.anyio
async def test_vercel_requires_service_auth_configuration(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.delenv("AI_SERVICE_API_KEY", raising=False)
    async with client() as c:
        assert (await c.get("/health")).status_code == 503
