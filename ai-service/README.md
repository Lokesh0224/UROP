# Standalone duplicate scoring service

**Without `AI_SERVICE_API_KEY`, run this service on loopback only.** Start it with `uvicorn app:app --host 127.0.0.1 --port 8000`. Do not expose it on a public interface.

The service computes semantic cosine similarity for descriptions only. It does not classify or decide whether reports are duplicates; the backend applies thresholds. Scores are **not calibrated probabilities**. Even a one-word-different pair such as “first bridge” and “second bridge” can score very high, so interpret scores cautiously.

## Setup and run

Requires Python 3.10 or newer.

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --host 127.0.0.1 --port 8000
```

The default model is `sentence-transformers/all-MiniLM-L6-v2`. Set `EMBEDDING_MODEL_PATH` to a Hugging Face model name or local model directory. Download/cache the model once while online, or save it to a local directory, then run offline:

```sh
python -c 'from sentence_transformers import SentenceTransformer; SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2").save("./models/all-MiniLM-L6-v2")'
HF_HUB_OFFLINE=1 EMBEDDING_MODEL_PATH=./models/all-MiniLM-L6-v2 uvicorn app:app --host 127.0.0.1 --port 8000
```

The model loads once during application startup. If loading fails, the process still starts: `/health` reports `degraded`, non-empty scoring requests receive 503, and empty candidate lists still return 200.

## API

`GET /health` returns `{"status":"ok","model_loaded":true}` or the degraded/false variant.

`POST /duplicates` accepts a description and candidate objects (`id`, `description`). It returns candidate IDs, their original zero-based request indexes and cosine scores, sorted descending with request order preserved for ties. Whitespace is normalized. Defaults are 2,000 characters per description and 50 candidates; override with `MAX_DESCRIPTION_LENGTH` and `MAX_CANDIDATES`. Candidate IDs must be unique, non-empty strings no longer than 100 characters. Errors use `{"error":{"code":"...","message":"..."}}`; submitted text is never included in errors.

## Tests

```sh
pip install -r requirements-dev.txt
pytest
RUN_REAL_MODEL_TEST=1 pytest tests/test_real_model.py
```

The real-model test downloads the model if it is not cached; skip it when offline.

## Vercel

Use this directory as the project root. `build.py` bundles MiniLM and the CPU-only dependencies avoid GPU libraries. Set `EMBEDDING_MODEL_PATH=models/all-MiniLM-L6-v2` and the shared `AI_SERVICE_API_KEY`. All routes, including health, require `Authorization: Bearer <key>`. See the root README for the complete deployment environment.
