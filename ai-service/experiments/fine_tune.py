"""Fine-tune the selected embedder; select checkpoint/threshold on validation only."""
import argparse
import csv
import json
import math
import random
from pathlib import Path

import numpy as np

from common import (calibrate, environment, load_data, metrics, new_output,
                    save_json, scores)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", required=True)
    parser.add_argument("--selection", required=True, help="selection.json from select_model.py")
    parser.add_argument("--output", required=True, help="New run directory")
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--learning-rate", type=float, default=2e-5)
    parser.add_argument("--device", default="cpu")
    args = parser.parse_args()
    if args.epochs < 1 or args.batch_size < 1 or not (
            math.isfinite(args.learning_rate) and args.learning_rate > 0):
        parser.error("epochs, batch-size and learning-rate must be positive and finite")
    selection = json.loads(Path(args.selection).read_text(encoding="utf-8"))
    seed = selection["split"]["seed"]
    splits, manifest = load_data(args.data, seed)
    if manifest != selection["split"]:
        raise ValueError("Dataset or split differs from the model-selection run")
    out = new_output(args.output)
    import torch
    from sentence_transformers import SentenceTransformer, losses
    from torch.optim import AdamW
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    model = SentenceTransformer(selection["selected_model"], device=args.device)
    loss_fn = losses.CosineSimilarityLoss(model)
    optimizer = AdamW(model.parameters(), lr=args.learning_rate)
    baseline, _ = calibrate(model, splits["validation"], args.batch_size)
    baseline_test_scores = scores(model, splits["test"], args.batch_size)
    best = None
    history = []
    for epoch in range(1, args.epochs + 1):
        model.train()
        order = list(splits["train"])
        random.Random(seed + epoch).shuffle(order)
        total_loss = 0.0
        for start in range(0, len(order), args.batch_size):
            batch = order[start:start + args.batch_size]
            features = [{k: v.to(model.device) for k, v in
                         model.tokenize([row[column] for row in batch]).items()}
                        for column in ("text_a", "text_b")]
            labels = torch.tensor([r["label"] for r in batch],
                                  dtype=torch.float32, device=model.device)
            optimizer.zero_grad()
            loss = loss_fn(features, labels)
            if not torch.isfinite(loss):
                raise ValueError("Non-finite training loss")
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            total_loss += loss.item() * len(batch)
        validation, sweep = calibrate(model, splits["validation"], args.batch_size)
        history.append({"epoch": epoch, "train_loss": total_loss / len(order),
                        "validation": validation})
        print(history[-1], flush=True)
        if best is None or (validation["f1"], validation["precision"]) > (
                best["validation"]["f1"], best["validation"]["precision"]):
            best = {"epoch": epoch, "validation": validation}
            model.save(str(out / "model"))
            save_json(out / "thresholds.json", sweep)
    model = SentenceTransformer(str(out / "model"), device=args.device)
    final_scores = scores(model, splits["test"], args.batch_size)
    with (out / "test_predictions.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=["group_id", "text_a", "text_b", "label",
            "baseline_score", "baseline_prediction", "fine_tuned_score", "fine_tuned_prediction"])
        writer.writeheader()
        for row, before, after in zip(splits["test"], baseline_test_scores, final_scores):
            writer.writerow({**row, "baseline_score": float(before),
                "baseline_prediction": int(before >= baseline["threshold"]),
                "fine_tuned_score": float(after),
                "fine_tuned_prediction": int(after >= best["validation"]["threshold"])})
    # Final test metrics are calculated only after checkpoint and threshold are locked.
    report = {"stage": "fine_tuning", "base_model": selection["selected_model"],
              "config": vars(args), "environment": environment(), "split": manifest,
              "loss": "CosineSimilarityLoss (MSE against binary pair labels)",
              "history": history, "best": best, "baseline_validation": baseline,
              "baseline_test": metrics(splits["test"], baseline_test_scores, baseline["threshold"]),
              "fine_tuned_test": metrics(splits["test"], final_scores, best["validation"]["threshold"])}
    save_json(out / "metrics.json", report)
    print(json.dumps({k: report[k] for k in ("baseline_test", "fine_tuned_test")}, indent=2))


if __name__ == "__main__":
    main()
