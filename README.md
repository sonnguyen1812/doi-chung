# Đối Chứng

Đối Chứng is a retrieval-augmented system that detects conflicts between documentation, docstrings, and tickets. It builds a provenance-aware claim graph over time, answers only from uncontested claims, and points directly at where sources are outdated or disagree.

This repository is at phase P0: the evaluation harness, two pinned public repositories, and the standard RAG baseline.

## Status

- P0: in progress. Decision thresholds are pre-registered in `docs/decision-p0.md`.
- P1 to P6: not started.

## Reproduce

Requires Python 3.11 or newer. The harness uses the Python standard library only.

```bash
python -m pytest
python -m doi_chung.harness --runs 3
```

To regenerate the frozen snapshot from the pinned public commits:

```bash
python scripts/fetch_repos.py
python scripts/build_snapshot.py
```

## Decision log

See `decisions.tsv` for the append-only decision trail.
