"""Build presentation tables and charts from measured experiment outputs."""
import argparse
import csv
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt


def read(path):
    return json.loads(Path(path).read_text())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--selection", required=True)
    parser.add_argument("--training", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    selection_path, training_path = Path(args.selection), Path(args.training)
    selection, training = read(selection_path), read(training_path)
    assert selection["split"] == training["split"], "Mismatched experiments"
    out = Path(args.output)
    out.mkdir(parents=True, exist_ok=False)
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 11,
                         "axes.spines.top": False, "axes.spines.right": False})
    comparisons = [{"model": c["model"].split("/")[-1], **c["validation"]}
                   for c in selection["candidates"]]
    tests = [{"model": label, **training[key]} for label, key in
             (("Pretrained baseline", "baseline_test"), ("Fine-tuned", "fine_tuned_test"))]
    for name, rows in (("model_comparison", comparisons), ("heldout_test", tests)):
        with (out / f"{name}.csv").open("w", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
            writer.writeheader()
            writer.writerows(rows)
    fig, ax = plt.subplots(figsize=(9, 5))
    for index, candidate in enumerate(selection["candidates"]):
        sweep = read(selection_path.parent / f"thresholds_{index}.json")
        ax.plot([r["threshold"] for r in sweep], [r["f1"] for r in sweep],
                label=candidate["model"].split("/")[-1], linewidth=2)
    sweep = read(training_path.parent / "thresholds.json")
    ax.plot([r["threshold"] for r in sweep], [r["f1"] for r in sweep],
            label="Fine-tuned validation winner", linestyle="--", color="black")
    ax.set(xlim=(0, 1), ylim=(0, 1.03), xlabel="Cosine-similarity threshold",
           ylabel="Validation F1", title="Threshold calibration on synthetic validation pairs (n=150)")
    ax.grid(alpha=.2)
    ax.legend(fontsize=9)
    fig.tight_layout()
    fig.savefig(out / "threshold_calibration.png", dpi=180)
    plt.close(fig)
    fig, ax = plt.subplots(figsize=(8, 5))
    for i, metric in enumerate(("precision", "recall", "f1")):
        ax.bar([j + (i-1)*.23 for j in range(2)], [r[metric] for r in tests],
               width=.23, label=metric.capitalize())
    ax.set(xticks=[0, 1], xticklabels=[r["model"] for r in tests], ylim=(0, 1.1),
           ylabel="Score", title="Held-out synthetic test results (n=150)")
    ax.legend(loc="upper left", ncols=3, fontsize=9)
    fig.tight_layout()
    fig.savefig(out / "heldout_comparison.png", dpi=180)
    plt.close(fig)
    counts = training["split"]["counts"]
    def table(rows):
        return "| Model | Precision | Recall | F1 | Threshold |\n|---|---:|---:|---:|---:|\n" + "\n".join(
            f"| {r['model']} | {r['precision']:.3f} | {r['recall']:.3f} | {r['f1']:.3f} | {r['threshold']:.2f} |" for r in rows)
    winner = selection["selected_model"].split("/")[-1]
    before, after = training["baseline_test"], training["fine_tuned_test"]
    text = f"""# Synthetic civic complaint experiment — measured results

This is a newly run, template-generated synthetic-data experiment, not evidence
of a historical experiment or municipal deployment accuracy.

## Dataset and protocol

- Seed: {training['split']['seed']}; 1,000 pairs; 100 scenario groups; 500 positive and 500 negative pairs.
- Train/validation/test: {counts['train']}/{counts['validation']}/{counts['test']} pairs, each balanced.
- Scenario groups and normalized exact texts are isolated across partitions.
- Ten issue types; positives describe the same issue and landmark; negatives change the issue or landmark.
- Model, checkpoint and threshold selected only on validation F1 (precision breaks ties).
- Cosine threshold grid: -1.00 to 1.00 in 0.01 increments; duplicate when score >= threshold.
- Fine-tuning: {training['config']['epochs']} epochs, AdamW, learning rate {training['config']['learning_rate']}, batch size {training['config']['batch_size']}, CosineSimilarityLoss.
- Saved checkpoint: epoch {training['best']['epoch']}. Independent test scores reported after validation choices.

## Pretrained model selection — validation results

{table(comparisons)}

Selected **{winner}** under the predefined validation selection rule.
This means best-performing among these candidates on this synthetic validation set.

## Held-out test — selected model before and after fine-tuning

{table(tests)}

Test F1 change: **{after['f1'] - before['f1']:+.3f}**.

| Version | TP | FP | FN | TN |
|---|---:|---:|---:|---:|
| Pretrained | {before['tp']} | {before['fp']} | {before['fn']} | {before['tn']} |
| Fine-tuned | {after['tp']} | {after['fp']} | {after['fn']} | {after['tn']} |

## Figures

![Validation threshold sweep](threshold_calibration.png)

![Held-out test comparison](heldout_comparison.png)

## Interpretation and limits

Labels follow explicit generation rules and have not been independently annotated.
Scenario groups are held out, but linguistic templates, issue vocabulary and
landmark types are shared across splits; this is not template-disjoint evaluation.
There are only 15 test scenario groups, and pairs within a group are correlated.
The artificial 50/50 label balance may differ greatly from deployment prevalence,
so production precision may differ. Landmark distinctions are textual assumptions,
not verified geographic incident identities. This evaluates text-pair similarity,
not the backend's complete spatial/category duplicate policy.

Neither model selection nor fine-tuning establishes general superiority or
real-world readiness. Validate on independently labeled municipal complaints
before making those claims. No production configuration was changed.

## Evidence

See the source selection.json, split.json, all threshold sweeps, training
metrics.json, test_predictions.csv, dataset metadata and saved model directory.
The metrics report records package versions, timestamp and dataset SHA-256.
"""
    (out / "RESULTS.md").write_text(text)
    print(text)


if __name__ == "__main__":
    main()
