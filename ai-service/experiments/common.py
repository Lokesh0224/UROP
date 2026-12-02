"""Shared data validation, leakage-aware splits and duplicate metrics."""
import csv
import hashlib
import json
import random
from pathlib import Path

import numpy as np


def load_data(path, seed=42):
    """Keep shared text and synthetic scenario families in the same split."""
    raw = Path(path).read_bytes()
    with Path(path).open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        required = {"text_a", "text_b", "label", "group_id"}
        if not required <= set(reader.fieldnames or []):
            raise ValueError(f"CSV requires columns: {sorted(required)}")
        rows = []
        pairs = set()
        for number, row in enumerate(reader, 2):
            row = {k: " ".join(row[k].split()) for k in required}
            if not all(row.values()) or row["label"] not in {"0", "1"}:
                raise ValueError(f"Invalid text, group or binary label at row {number}")
            pair = tuple(sorted((row["text_a"].casefold(), row["text_b"].casefold())))
            if pair in pairs:
                raise ValueError(f"Repeated or reversed pair at row {number}")
            pairs.add(pair)
            row["label"] = int(row["label"])
            rows.append(row)

    parent = list(range(len(rows)))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    seen = {}
    for i, row in enumerate(rows):
        keys = [("group", row["group_id"])] + [
            ("text", row[k].casefold()) for k in ("text_a", "text_b")
        ]
        for key in keys:
            if key in seen:
                parent[root(i)] = root(seen[key])
            seen[key] = i
    components = {}
    for i in range(len(rows)):
        components.setdefault(root(i), []).append(i)
    groups = list(components.values())
    random.Random(seed).shuffle(groups)
    if len(groups) < 10:
        raise ValueError("Need at least 10 independent scenario/text groups for splitting")
    # Fractions are by independent component; row counts may differ from 70/15/15.
    a, b = int(len(groups) * .70), int(len(groups) * .85)
    indices = {name: sorted(i for group in subset for i in group) for name, subset in (
        ("train", groups[:a]), ("validation", groups[a:b]), ("test", groups[b:]))}
    splits = {name: [rows[i] for i in ids] for name, ids in indices.items()}
    for name, subset in splits.items():
        if {row["label"] for row in subset} != {0, 1}:
            raise ValueError(f"{name} needs both labels; add more independent groups")
    manifest = {"dataset_sha256": hashlib.sha256(raw).hexdigest(), "seed": seed,
                "indices": indices, "counts": {k: len(v) for k, v in splits.items()}}
    return splits, manifest


def scores(model, rows, batch_size):
    model.eval()
    texts = list(dict.fromkeys(r[k] for r in rows for k in ("text_a", "text_b")))
    embeddings = model.encode(texts, batch_size=batch_size, normalize_embeddings=True,
                              convert_to_numpy=True, show_progress_bar=False)
    lookup = dict(zip(texts, embeddings))
    values = np.array([np.dot(lookup[r["text_a"]], lookup[r["text_b"]]) for r in rows])
    if not np.isfinite(values).all():
        raise ValueError("Model produced non-finite scores")
    return np.clip(values, -1, 1)


def metrics(rows, values, threshold):
    actual = np.array([r["label"] for r in rows], dtype=bool)
    predicted = np.asarray(values) >= threshold
    tp = int(np.sum(actual & predicted))
    fp = int(np.sum(~actual & predicted))
    fn = int(np.sum(actual & ~predicted))
    tn = int(np.sum(~actual & ~predicted))
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    return {"threshold": float(threshold), "precision": precision, "recall": recall,
            "f1": 2 * tp / (2 * tp + fp + fn) if 2 * tp + fp + fn else 0.0,
            "accuracy": (tp + tn) / len(rows), "tp": tp, "fp": fp, "fn": fn, "tn": tn}


def calibrate(model, rows, batch_size):
    values = scores(model, rows, batch_size)
    sweep = [metrics(rows, values, t / 100) for t in range(-100, 101)]
    # Max F1; ties favor precision, then the higher threshold.
    best = max(sweep, key=lambda m: (m["f1"], m["precision"], m["threshold"]))
    return best, sweep


def save_json(path, data):
    Path(path).write_text(json.dumps(data, indent=2, allow_nan=False) + "\n")


def environment():
    import importlib.metadata
    import platform
    from datetime import datetime, timezone
    return {"created_at": datetime.now(timezone.utc).isoformat(),
            "python": platform.python_version(),
            "packages": {p: importlib.metadata.version(p) for p in
                         ("torch", "sentence-transformers", "numpy")}}


def new_output(path):
    out = Path(path)
    out.mkdir(parents=True, exist_ok=False)
    return out
