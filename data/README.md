# Data provenance

This directory holds the frozen P0 snapshot for Đối Chứng.

## Pinned public repositories

| Repo | URL | Commit | License |
| --- | --- | --- | --- |
| `click` | https://github.com/pallets/click | `656c391b60c93f2cb052967f7e9c66a8d678900d` | BSD-3-Clause |
| `giapha-os` | https://github.com/homielab/giapha-os | `f510b8aac4cb30526b3b474f49be77d83ba9f562` | MIT |

## Files

- `repos.json`: pinned commit metadata for both repositories.
- `tickets.jsonl`: 24 real closed GitHub issues and pull requests fetched from the two repositories (12 per repo).
- `corpus.jsonl`: 2,035 chunks extracted deterministically from markdown docs, READMEs, changelogs, Python docstrings, TypeScript JSDoc blocks, real GitHub tickets, and 30 planted conflict tickets. Each chunk records repo, path, commit SHA, date, source type, language, text, line range, and whether it is planted.
- `eval_questions.jsonl`: 40 frozen P0 questions. There are 30 conflict questions and 10 control questions. Each conflict item records both conflicting chunk sets and deterministic regex matchers for each side.

## Regenerate

From a clean clone with `gh` authenticated and network access:

```bash
python scripts/fetch_repos.py
python -m doi_chung.build_snapshot
```

The build is deterministic. `.gitattributes` pins `eol=lf`, so the raw file SHA-256 hashes of `data/corpus.jsonl` and `data/eval_questions.jsonl` match after regeneration from a fresh clone.
