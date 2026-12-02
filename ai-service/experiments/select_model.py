"""Compare pretrained embeddings on validation data, without training weights."""
import argparse
import gc

from common import calibrate, environment, load_data, new_output, save_json


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", required=True)
    parser.add_argument("--output", required=True, help="New run directory")
    parser.add_argument("--models", nargs="+", default=[
        "sentence-transformers/all-MiniLM-L6-v2",
        "sentence-transformers/all-MiniLM-L12-v2",
        "sentence-transformers/all-mpnet-base-v2"])
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--device", default="cpu")
    args = parser.parse_args()
    if args.batch_size < 1:
        parser.error("batch-size must be positive")
    splits, manifest = load_data(args.data, args.seed)
    out = new_output(args.output)
    save_json(out / "split.json", manifest)
    from sentence_transformers import SentenceTransformer
    candidates = []
    for index, name in enumerate(args.models):
        model = SentenceTransformer(name, device=args.device)
        best, sweep = calibrate(model, splits["validation"], args.batch_size)
        candidate = {"model": name, "validation": best}
        candidates.append(candidate)
        save_json(out / f"thresholds_{index}.json", sweep)
        print(f"{name}: validation {best}", flush=True)
        del model
        gc.collect()
    winner = max(candidates, key=lambda c: (c["validation"]["f1"],
                                            c["validation"]["precision"]))
    save_json(out / "selection.json", {
        "stage": "pretrained_model_selection", "criterion": "validation F1, then precision",
        "config": vars(args), "environment": environment(), "split": manifest,
        "candidates": candidates, "selected_model": winner["model"],
        "validation": winner["validation"],
        "test_evaluated": False})
    print(f"Selected by measured validation performance: {winner['model']}")


if __name__ == "__main__":
    main()
