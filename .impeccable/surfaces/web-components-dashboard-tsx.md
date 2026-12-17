---
version: 1
slug: "web-components-dashboard-tsx"
primary_target: "web/components/dashboard.tsx"
related_targets: []
---

# Surface brief: P0 Evidence Workbench

## Scope
Redesign the single-page P0 Evidence Workbench (`web/app/page.tsx`, `web/components/*`, `web/app/globals.css`) served by the Rust Actix server. Preserve all data, values, tabs, filters, accessible names, and the P0 decision text.

## Mode
operate

## Audience and job
Engineers and researchers auditing the frozen P0 baseline: read the headline masking rate and gate verdict, scan the three runs and breakdowns, then open individual questions to compare Side A, Side B, model answer, grades, and retrieved chunks.

## Proof
Frozen P0 JSON reports in `reports/`, 40 questions in `data/eval_questions.jsonl`, 2,035 chunks in `data/corpus.jsonl`, and thresholds in `docs/decision-p0.md`. 53.3% mean masking, 16.7 pp spread (E2 fail), E5 borderline, P1 held.

## Constraints
Vietnamese-first copy; read-only; no live model calls; no invented data; dynamic E1-E6 evaluation; keyboard and mobile 390px support; WCAG AA contrast; no pill clusters, no gradient blobs, no kickers, no nested cards, no dark-glow default.

## Open decisions
Sơn went to bed and delegated the redesign; unattended run proceeds with the assigned direction after the concept-seed roll.

## Direction contract

**THESIS:** The workbench is a working technical conformance sheet for one claim, "standard RAG masks conflicts": ruled evidence columns, rectangular PASS/FAIL stamps, and a physical 50% threshold ruler across three run ticks. It refuses the dark glass dashboard with glowing blobs, gradient hero text, pill badges, and nested cards.

**OWN-WORLD:** Cool white paper ground (#f4f5f2) with white modules, near-black ink (#151719), hairline rules (#d4d9d2). Utility blue marks selection and citations; signal red marks masked/fail; forest green marks surfaced/pass; amber marks borderline. Square corners, flat 1px borders, no blur or glow. Compact grotesque Barlow for UI with JetBrains Mono only for IDs, paths, numbers. Rectangular status blocks replace pills. Signature moves: the threshold ruler (run ticks + 50% notch) and the gate ledger.

**STORY:** The reviewer sees 53.3% masked and "Chưa đi tiếp P1 · chưa thu hẹp phạm vi" immediately, verifies E2 fail and E5 borderline in the gate ledger, reads the run ruler and breakdowns, then filters the 40 questions and opens any row to compare Side A vs Side B, the three model answers, grade flags, and chunks.

**FIRST VIEWPORT:** A sticky solid-ink masthead with the Đối Chứng wordmark, report tabs, and GitHub link. Below it, a strict 1440px sheet: left 62% carries report metadata, the h1 "RAG thường che 53.3% mâu thuẫn.", a short Vietnamese thesis line, the 0-100% masking ruler with three run ticks and the 50% threshold, and a ruled meta strip. Right 38% is the Gate Ledger: verdict, six E1-E6 rows with rectangular status stamps and measured values aligned in columns, and the next-step note. No empty poster space; dense but ordered.

**RAISES:** From `japanese-high-density-web` (competitive): pack the first viewport with the real evidence as a dense ruled module system instead of a giant hero with dead space. From `crouwel-grid-specimen` (declined): align every module to one strict square grid with crisp hairlines and square status blocks, never rounded pill clusters. From `ikeda-datamatics` (declined): render each question's three run outcomes as a compact three-cell numeric bar so state reads at a glance.

**FORM:** Candidate 6 of 7 grounded directions (technical conformity sheet / inspection certificate); seed:454642e6b6467beb.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
