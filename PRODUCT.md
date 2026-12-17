# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Engineers and researchers reviewing the frozen P0 baseline for Đối Chứng, usually at a desk on a desktop screen, sometimes checking a specific question on a phone. They need to verify what standard RAG answered, which sources were retrieved, and whether the pre-registered exit gates passed. (Inferred from the repository and the user's brief during an unattended run.)

## Product Purpose

Đối Chứng measures how often ordinary retrieval-augmented generation masks conflicts between documentation and tickets. The P0 Evidence Workbench presents the frozen baseline evidence from 30 planted-conflict questions, 10 control questions, two pinned public repositories, and three independent runs. Success means a reviewer can audit the numbers, the gate verdicts, both sides of every conflict, the three model answers, and the retrieved chunks without calling the model or trusting a summary alone.

## Positioning

Every displayed number is tied to a frozen report file, a pinned repository commit, and an exact chunk ID. The workbench shows the conflict side by side: Side A from the original source and Side B from the planted ticket, with grading flags and retrieved chunks for each run. It is an evidence surface, not a product mock or a live evaluation console.

## Operating Context

The UI is served locally by the Rust Actix server on `127.0.0.1:8080`. It reads `data/corpus.jsonl`, `data/eval_questions.jsonl`, and the committed reports under `reports/`. The P0 data and thresholds are frozen. The Python evaluation harness remains the only path that calls a model; this UI is read-only.

## Capabilities and Constraints

- Three report views: `official`, `clean_clone`, and historical `pilot`.
- Dynamic E1-E6 gate evaluation from the selected report's summary values.
- Three-run comparison, spread against pre-registered thresholds, breakdowns by conflict type, repository, and language.
- Filterable explorer for all 40 questions with expandable Side A/Side B evidence, per-run model answers, grade chips, and retrieved chunk text.
- All copy is Vietnamese-first with English technical terms where the source uses them.
- The P0 decision is fixed: P1 is held and narrowing scope is held until the measurement is fixed. The UI must not soften or invert that verdict.
- Must keep working without network access once built; no live model calls, no fabricated data or pricing.

## Brand Commitments

Name: Đối Chứng. Existing voice: direct, measured, evidence-first Vietnamese technical writing from `docs/decision-p0.md`, `docs/p0-baseline-report.md`, and `decisions.tsv`. No logo or photographic assets exist. The prior dark amber/rose dashboard was rejected by the user as AI slop, so it is an anti-reference rather than a visual commitment. (Visual rejection inferred from "UI quá AI slop"; no replacement look was prescribed.)

## Evidence on Hand

- `data/corpus.jsonl`: 2,035 corpus chunks from `pallets/click` and `homielab/giapha-os`.
- `data/eval_questions.jsonl`: 40 questions (30 conflict, 10 control) with Side A/Side B quotes, paths, chunk IDs, and grading patterns.
- `reports/p0_baseline_runs.json`: official regraded baseline.
- `reports/clean_clone_baseline_runs.json`: clean-clone rerun.
- `reports/p0_baseline_pilot_temp02.json`: historical pilot.
- `docs/decision-p0.md`, `docs/p0-baseline-report.md`, `decisions.tsv`: thresholds, measured results, and decision log.
- `docs/screenshots/`: prior UI captures (anti-reference only).
- No customer testimonials, photographs, or deployment claims exist and none should be invented.

## Product Principles

1. Evidence over presentation: the data and its provenance lead every screen.
2. Show the failure honestly: failed gates and borderline metrics stay visible, not softened.
3. Dense can still be readable: scan runs, source pairs, and chunks quickly without decorative chrome.
4. One frozen source of truth: every value comes from the JSON reports and nothing is invented.
5. Verify by inspection: a reviewer can open any question and trace the exact output to retrieved chunks.

## Accessibility & Inclusion

Keyboard reachable controls, visible focus styles, WCAG AA contrast (body text at least 4.5:1, large text at least 3:1), readable type at 390 px mobile width, and reduced-motion support.

## Assumptions recorded during unattended run

Sơn asked for a complete autonomous run while sleeping and did not prescribe a visual direction. The user, positioning, and constraints above are drawn from repository evidence and labeled inferred where appropriate. No user interview was possible.
