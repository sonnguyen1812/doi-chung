# Impeccable UI redesign: installation and evidence

The P0 Evidence Workbench UI was redesigned from the dark amber/rose dashboard (rejected as AI slop) to the "Conformance Sheet" world using [pbakaus/impeccable](https://github.com/pbakaus/impeccable) version 4.13.16.

## Installation for Antigravity

The skill was installed globally for Antigravity from the published npm package, not copied into the repository. Exact command run:

```powershell
npx -y impeccable@4.13.16 install -y --providers=antigravity --scope=global
```

Installer output:

```text
Installing for all your projects (global), in ~.

Downloading impeccable skills...
Installed impeccable into: .agent (global)
Installed hooks into: C:\Users\AvadaGroup\.gemini\config\hooks.json

Done! Next: in your agent's chat (not this terminal), type /impeccable init, then ask it to /impeccable critique a page.
```

What that wrote on this machine:

- Skill folder: `C:\Users\AvadaGroup\.gemini\config\skills\impeccable\` containing `SKILL.md` (version `4.13.16`), `reference/` playbooks (init, new-work, craft-floor, operate, document, finish review, audit, polish, and others), and `scripts/` (engine launcher `impeccable.cmd`, engine `VERSION` `0.1.51`, command metadata, live-browser scripts).
- Hooks: `C:\Users\AvadaGroup\.gemini\config\hooks.json` gained an `impeccable` entry with a `PostToolUse` command hook for `write_file|edit_file|write_to_file|replace_file_content|multi_replace_file_content` and a `Stop` hook, both calling `C:\Users\AvadaGroup\.gemini\config\skills\impeccable\scripts\impeccable.cmd hook`. The existing `orca-status` hooks were left untouched.
- No `.agent/` folder was added to the repo; the global install puts the skill in the Antigravity user skills directory. Antigravity's skill catalog may need a reload before `/impeccable` appears as a slash command; this session invoked the installed launcher directly.

Two environment details were needed for the unattended run:

- Headless URL scans and screenshots need `CHROME_PATH` pointing at the installed Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) and `PUPPETEER_DANGEROUS_NO_SANDBOX=1`; without them the detector engine failed to launch its browser.
- `DO_NOT_TRACK=1` was set for `concept-seed` to opt out of the telemetry prompt because the user was asleep and could not answer it.

## Workflow followed

All design work happened in a fresh worktree `d:\AI-engineer\doi-chung-impeccable` on branch `feat/impeccable-ui`, created from base `31bebef`.

1. `impeccable.cmd context` reported `NO_PRODUCT_MD`. Because the user was asleep, product truth was inferred from the repository and labeled as inferred in `PRODUCT.md` (schema marker `impeccable:product-schema 1`).
2. Redesign routed through the new-world flow: seven grounded directions were derived from the evidence-audit world, ranked, and rolled with `impeccable.cmd concept-seed --scope direction --mode operate`. The roll returned assigned index 6 of the grounded list and `seed:454642e6b6467beb`. Challengers from the catalog were weighed: `japanese-high-density-web` competitive (raised density courage), `crouwel-grid-specimen` declined (raised strict square-grid cells), `ikeda-datamatics` declined (raised the compact three-cell run bar).
3. Candidate 6, the technical conformance sheet / inspection certificate, was recorded with its six-block direction contract in `.impeccable/surfaces/web-components-dashboard-tsx.md` through `impeccable.cmd surface-brief write`.
4. `reference/craft-floor.md` was read before edits; `reference/operate.md` and `reference/mode-operate.md` governed the dashboard mode.
5. The UI was rebuilt: Barlow + JetBrains Mono via `next/font` with Vietnamese subsets, cool paper tokens, square corners, 1px rules, rectangular status stamps, threshold ruler, hand-built CSS bars replacing Recharts, gate table, and restyled question explorer/detail band.
6. Final verification: source and live detector scans, `first-viewport` fold/action checks, CDP interaction checks, error-state recovery, and a finish review by an isolated read-only reviewer following `reference/degraded/finish-reviewer.md`.

The finish reviewer first returned `disposition: fix` with five fixes: remove residual 2px radii and sheet shadow, restore the exact OWN-WORLD ground/ink/rule tokens, make the decision prose fully dynamic, use utility blue for selected tabs, and replace the one-sided error stripe. All five were applied; recaptures were reviewed and the reviewer returned every fix resolved, `remaining: clear`, `disposition: ship`.

## Detector evidence

Baseline before the redesign (old dark dashboard at `31bebef`):

| Target | Total | Primary | Advisory | Main findings |
| --- | ---: | ---: | ---: | --- |
| Source `web/app web/components` | 1 | 0 | 1 | `codex-grid-background` |
| Live desktop (default 1280x800) | 33 | 32 | 1 | 12 tiny-text, 10 undersized-ui-text, 5 low-contrast, 3 kicker-above-heading, 1 nested-cards, 1 line-length, 1 unbalanced-heading |
| Live mobile 390x844 | 37 | 31 | 6 | same plus 5 straggler |

After the redesign (current worktree, `web/out` built):

| Target | Total | Primary | Advisory |
| --- | ---: | ---: | ---: |
| Source `web/app web/components` | 0 | 0 | 0 |
| Live desktop 1440x900 | 0 | 0 | 0 |
| Live mobile 390x844 | 0 | 0 | 0 |

`first-viewport` check:

```text
390x844  ok    thesis h1: 100% shows in the first viewport
390x844  ok    primary action button[role=tab][aria-selected=false]: wholly inside the first viewport
390x844  ok    longest empty stretch: 76px at y 83 of 10288px
390x844  ok    primary action button[role=tab][aria-selected=false]: answers a click
1440x900 ok    thesis h1: 100% shows in the first viewport
1440x900 ok    primary action button[role=tab][aria-selected=false]: wholly inside the first viewport
1440x900 ok    longest empty stretch: 84px at y 44 of 5431px
1440x900 ok    primary action button[role=tab][aria-selected=false]: answers a click
```

`--figures-supplied` was passed because every displayed number comes from the frozen reports in `reports/`, not invented sample data.

## Interaction and build evidence

Built on the worktree with `bun run build`:

```text
Route (app)                                 Size  First Load JS
┌ ○ /                                    23.9 kB         132 kB
├ ○ /_not-found                            993 B         104 kB
└ ○ /icon.svg                                0 B            0 B
```

Previous bundle first-load JS was 240 kB; removing Recharts after replacing the run chart with CSS bars reduced it to 132 kB.

Chrome CDP verification on the redesigned page:

```text
INITIAL h1 "RAG thường che 53.3% mâu thuẫn." tabs 3 rows 40 errorText false
fonts   Barlow for UI; JetBrains Mono for .mono
DETAIL  hasSideA true hasSideB true hasAnswer true hasChunks true clickedRun2 true
        hasRun2 true detailsCount 7 regexCount 1 chunkCount 6 regexOpen true
        chunkOpenBefore false chunkOpenAfter true chunkTextLen 160 citedBadge true
FILTER  ok true counter "20/40 hiển thị" rows 20
EMPTY_RESET emptyText true hasReset true reset counter "40/40 hiển thị"
CLEAN   clicked true h1 "RAG thường che 60.0% mâu thuẫn."
PILOT   clicked true h1 "RAG thường che 77.8% mâu thuẫn." hasDynamicCite true
MOBILE  innerWidth 390 scrollWidth 390 detailScrollWidth 390
ERRORS []
BAD_RESPONSES []
```

Error state with `/api/report/*` blocked through CDP:

```text
ERROR_STATE {"hasTitle":true,"hasRetry":true,"h1":"Không gọi được API Rust"}
RECOVERED {"h1":"RAG thường che 53.3% mâu thuẫn.","rows":40}
```

## Clean clone verification

Fresh clone of `main` at `2e35db3` on 2026-12-17:

- `python -m pytest -q`: 14 passed.
- `cargo test`: 2 passed; `cargo build --release`: succeeded in 2m17s.
- `bun install --frozen-lockfile` + `bun run build`: 51 packages, static export succeeded, route 23.9 kB, first-load JS 132 kB.
- Actix release on `127.0.0.1:18081`: `/api/health` ok; official 40 questions masking 0.5333; pilot masking 0.7778 citation presence 0.9917.
- Full CDP check: Barlow and JetBrains Mono loaded; h1 53.3%; 40 rows; detail Side A/B/answer; 7 details = 1 regex + 6 chunk accordions; Run 2 switch; empty/reset 40/40; Clean clone 60.0%; Pilot 77.8% with 99.2% citation detail; mobile 390 with detail open scrollWidth 390; errors []; bad responses [].
- `impeccable detect --json` on clean clone desktop 1440x900 and mobile 390x844: 0 findings each.
- Cache check: 2.041 GB / 20 GB (`CLEANUP: not needed, under limit.`). Registered worktrees total 4.203 GB / 20 GB.

## Files

- `PRODUCT.md`: product truth with inferred facts labeled.
- `DESIGN.md`: token-bearing design system for the Conformance Sheet world.
- `.impeccable/design.json`: sidecar tokens, component snippets, and narrative.
- `.impeccable/surfaces/web-components-dashboard-tsx.md`: surface brief and direction contract.
- `web/app/globals.css`, `web/app/layout.tsx`, `web/components/*`: implementation.
- `docs/screenshots/workbench-overview.png`, `workbench-evidence.png`, `workbench-mobile.png`: updated captures.
- `decisions.tsv`: append-only log entries for installation, redesign, verification, and reviewer outcomes.
