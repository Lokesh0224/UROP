# Synthetic civic complaint experiment — measured results

This is a newly run, template-generated synthetic-data experiment, not evidence
of a historical experiment or municipal deployment accuracy.

## Dataset and protocol

- Seed: 42; 1,000 pairs; 100 scenario groups; 500 positive and 500 negative pairs.
- Train/validation/test: 700/150/150 pairs, each balanced.
- Scenario groups and normalized exact texts are isolated across partitions.
- Ten issue types; positives describe the same issue and landmark; negatives change the issue or landmark.
- Model, checkpoint and threshold selected only on validation F1 (precision breaks ties).
- Cosine threshold grid: -1.00 to 1.00 in 0.01 increments; duplicate when score >= threshold.
- Fine-tuning: 3 epochs, AdamW, learning rate 2e-05, batch size 8, CosineSimilarityLoss.
- Saved checkpoint: epoch 1. Independent test scores reported after validation choices.

## Pretrained model selection — validation results

| Model | Precision | Recall | F1 | Threshold |
|---|---:|---:|---:|---:|
| all-MiniLM-L6-v2 | 0.782 | 0.813 | 0.797 | 0.69 |
| all-MiniLM-L12-v2 | 0.734 | 0.920 | 0.817 | 0.69 |
| all-mpnet-base-v2 | 0.744 | 0.853 | 0.795 | 0.70 |

Selected **all-MiniLM-L12-v2** under the predefined validation selection rule.
This means best-performing among these candidates on this synthetic validation set.

## Held-out test — selected model before and after fine-tuning

| Model | Precision | Recall | F1 | Threshold |
|---|---:|---:|---:|---:|
| Pretrained baseline | 0.744 | 0.773 | 0.758 | 0.69 |
| Fine-tuned | 1.000 | 0.987 | 0.993 | 0.83 |

Test F1 change: **+0.235**.

| Version | TP | FP | FN | TN |
|---|---:|---:|---:|---:|
| Pretrained | 58 | 20 | 17 | 55 |
| Fine-tuned | 74 | 0 | 1 | 75 |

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
