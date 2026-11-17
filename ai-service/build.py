"""Bundle the embedding model so cold starts do not download model weights."""
import os

os.environ.pop("HF_HUB_OFFLINE", None)
os.environ.pop("TRANSFORMERS_OFFLINE", None)

from sentence_transformers import SentenceTransformer

SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2", device="cpu").save("models/all-MiniLM-L6-v2")
