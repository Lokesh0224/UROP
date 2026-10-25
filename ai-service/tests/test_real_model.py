import os
import asyncio

import pytest
from httpx import ASGITransport, AsyncClient

from app import create_app


@pytest.mark.skipif(os.getenv("RUN_REAL_MODEL_TEST") != "1", reason="set RUN_REAL_MODEL_TEST=1 to load the model")
def test_real_model_paraphrase_beats_unrelated_description():
    async def run():
      app = create_app()
      async with app.router.lifespan_context(app):
       async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        base = "There is a pothole in front of the university gate"
        response = await client.post("/duplicates", json={"description": base, "candidates": [
            {"id": "paraphrase", "description": "Deep hole in the road near the university entrance"},
            {"id": "other", "description": "garbage is piled up in front of the university gate"},
        ]})
        assert response.status_code == 200
        scores = {item["id"]: item["score"] for item in response.json()["results"]}
        assert scores["paraphrase"] > scores["other"]
    asyncio.run(run())
