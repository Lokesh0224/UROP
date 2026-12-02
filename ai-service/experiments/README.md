# Model selection and fine-tuning

These scripts implement experiments for semantic duplicate detection. They do not
establish that any experiment has already been performed. No dataset, scores or
training history is fabricated. MiniLM is a candidate, not a predetermined winner.

Use the AI service virtual environment and dependencies from `requirements.txt`.
No additional training dependencies are needed. Commands below run from `ai-service`.
First-time loading of pretrained models requires internet access and downloads.

## Reproduce the synthetic seed experiment

```sh
.venv/bin/python experiments/generate_seed_data.py --output experiments/data/synthetic_seed42.csv
OMP_NUM_THREADS=4 MKL_NUM_THREADS=4 TOKENIZERS_PARALLELISM=false \
  .venv/bin/python experiments/select_model.py --data experiments/data/synthetic_seed42.csv \
  --output experiments/runs/seed42_selection --batch-size 8
OMP_NUM_THREADS=4 MKL_NUM_THREADS=4 TOKENIZERS_PARALLELISM=false \
  .venv/bin/python experiments/fine_tune.py --data experiments/data/synthetic_seed42.csv \
  --selection experiments/runs/seed42_selection/selection.json \
  --output experiments/runs/seed42_finetune --epochs 3 --batch-size 8
.venv/bin/python -m pip install -r experiments/requirements-report.txt
.venv/bin/python experiments/build_report.py \
  --selection experiments/runs/seed42_selection/selection.json \
  --training experiments/runs/seed42_finetune/metrics.json \
  --output experiments/results/seed42
```

Use different output names if artifacts already exist. The generator produces
1,000 template-generated pairs from 100 scenarios. These are rule-labeled,
not independently annotated. Both scenario isolation and the shared-template
limitation are documented in the dataset metadata and generated report.

## Dataset

Supply a UTF-8 CSV with these columns:

```csv
text_a,text_b,label,group_id
"Pothole outside school gate","Road hole at the school entrance",1,scenario_001
"Pothole outside school gate","Streetlight broken near the school",0,scenario_001
```

This is a format illustration, not a runnable experiment dataset. Each row is a
pair: 1 means the same incident; 0 means distinct incidents. Approximately 1,000
pairs are different from 1,000 individual complaints. Include difficult negative
pairs (similar wording but distinct incidents) and varied positive paraphrases.
Review synthetic labels and record the generator, prompt, seed and review method.

Assign the same `group_id` to all pairs from the same source incident/scenario
family, including its paraphrases. If a pair connects two families, merge those
families into one group throughout the dataset. Scripts additionally merge groups
sharing normalized exact text. They cannot detect undisclosed paraphrase leakage.
Reversed/repeated pairs are rejected. At least 10 independent components and both
labels in each resulting partition are required; use substantially more groups
for meaningful evaluation.

Splits are deterministic, approximately 70/15/15 by independent group, not row
count. Both scripts use the same seed, file SHA-256 and exact row-index manifest.
Do not modify the dataset between stages.

## Run

```sh
.venv/bin/python experiments/select_model.py \
  --data data/civic_pairs.csv --output experiments/runs/selection_01

.venv/bin/python experiments/fine_tune.py \
  --data data/civic_pairs.csv \
  --selection experiments/runs/selection_01/selection.json \
  --output experiments/runs/finetune_01 --epochs 3
```

`select_model.py` compares MiniLM-L6, MiniLM-L12 and MPNet by default. Override
with `--models MODEL_A MODEL_B`. It evaluates cosine thresholds from -1 to 1
in increments of 0.01, maximizes validation F1, and breaks ties by precision
(then higher threshold within a model). Cross-model ties preserve candidate order.
It leaves the test set unevaluated and saves every validation threshold sweep.

`fine_tune.py` uses AdamW and CosineSimilarityLoss to update embedding weights
on training pairs. It selects the best epoch and threshold using validation data,
then reports precision, recall, F1, accuracy and confusion counts on the held-out
test set for both the pretrained baseline and fine-tuned checkpoint. The trained
checkpoint is saved even if it underperforms the baseline; inspect both results.
Do not repeatedly tune after inspecting test scores; obtain a fresh test set if
test feedback influences further development. Synthetic test results do not
establish municipal deployment performance.

Run directories must be new to prevent overwriting earlier evidence. Reports
record configuration, timestamp, package versions, dataset hash and splits.
For archival reproducibility, retain the input CSV, environment lockfile and
exact downloaded model snapshots alongside the outputs. Seeds do not guarantee
bit-for-bit reproducibility across hardware and package versions.

These are text-pair experiments. They do not evaluate the backend's complete
duplicate policy, including geography, category filters or routing. They also
do not automatically change production models or thresholds. To evaluate the
saved checkpoint in the service, set `EMBEDDING_MODEL_PATH` to its absolute
`model` directory; backend threshold configuration must be handled separately.

API references: [SentenceTransformer](https://www.sbert.net/docs/package_reference/sentence_transformer/SentenceTransformer.html)
and [CosineSimilarityLoss](https://sbert.net/docs/package_reference/sentence_transformer/losses.html).
