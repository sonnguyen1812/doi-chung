# Đối Chứng

Đối Chứng is a retrieval-augmented system that detects conflicts between documentation, docstrings, and tickets. It builds a provenance-aware claim graph over time, answers only from uncontested claims, and points directly at where sources are outdated or disagree.

This repository is at phase P0: the evaluation harness, two pinned public repositories, the standard RAG baseline, and the P0 decision are complete.

## P0 result

Measured on 30 planted-conflict questions and 10 control questions across `pallets/click` and `homielab/giapha-os`, 3 independent runs, model `deepseek-v4.1-flash` through the local `agy-byom` gateway:

- Standard RAG masks conflicts at mean **0.6222** across 3 runs (range 0.5667 to 0.7000).
- Control accuracy is **1.0000** in all runs.
- Both conflicting sides are retrieved at **0.9667** (29 of 30 questions).
- Citation IDs are valid at **1.0000** in all runs.
- 3-run spread of the primary metric is **0.1333**, so the pre-registered stability gate E2 failed. The upstream model still varies at temperature 0, and the 30-question benchmark has a minimum nonzero resolution of `1/30 = 0.0333`, above the 0.03 threshold.

**Decision:** do not narrow scope. Standard RAG hides the majority of conflicts, so the product premise stands. Hold P1 until the measurement stability is fixed by expanding the conflict set to at least 100 questions and rerunning the 3-run gate. Full numbers are in `docs/p0-baseline-report.md` and `docs/decision-p0.md`.

## Reproduce from a clean clone

Requires Python 3.11 or newer. The harness uses only the Python standard library.

```bash
python -m unittest discover -s tests
python -m doi_chung.harness --runs 3 --workers 4 --temperature 0.0 --out reports/p0_baseline_runs.json
```

The committed `data/corpus.jsonl` and `data/eval_questions.jsonl` run without network access. To regenerate them from the pinned public commits (requires `git` and network):

```bash
python scripts/fetch_repos.py
python -m doi_chung.build_snapshot
```

Live LLM calls use `LLM_BASE_URL` (default `http://127.0.0.1:24180`) and `LLM_MODEL` (default `deepseek-v4.1-flash`).

## Layout

- `doi_chung/`: BM25 retrieval, standard RAG prompt, model client, deterministic grading, harness, snapshot builder, and P0 conflict specification.
- `data/`: pinned repo metadata, GitHub tickets, frozen corpus snapshot, frozen eval questions.
- `docs/decision-p0.md`: pre-registered thresholds, exit criteria, measured result, and decision.
- `docs/p0-baseline-report.md`: full baseline report with command output, spread, breakdowns, noise analysis.
- `reports/`: raw official run JSON, console logs, pilot run, answer audit, determinism check.
- `decisions.tsv`: append-only decision log.
