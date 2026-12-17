# Stack and runtime for the P0 Evidence Workbench

This layer visualizes the frozen P0 baseline data. It is an evidence workbench, not the P4 product screen yet.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| API and runtime server | Rust 1.94, Actix Web 4, actix-files, actix-cors, serde_json | One native Actix process serves both the JSON API and the built static frontend. Data, corpus, and reports are read from disk at runtime via `DOI_CHUNG_ROOT` or the repo root. Pure Rust backend as requested. |
| Frontend | Next.js 15 static export, React 19, TypeScript, Tailwind CSS v4, TanStack Query, Lucide | Static export is served by Actix. Next.js was kept because the dashboard components were already prepared in the earlier attempt; SvelteKit was not prototyped. Both were allowed; Next.js was chosen for delivery speed. Run charts are hand-built CSS bars; Recharts was removed to cut first-load JS from 240 kB to 132 kB. |
| Build tools | Cargo, Bun 1.4 | Cargo builds the Rust server; Bun installs and builds the Next.js export. |
| Eval and model pipeline | Python 3.13 harness from P0, `agy-byom` gateway | Unchanged from P0. The UI reads frozen results and does not call the model. |
| Future data layer | SQLite + `sqlx` + `sqlite-vec` at P1/P3 | Matches the blueprint data model. P0 reads JSONL and report JSON. |

## Runtime shape

- `web/` builds to static files in `web/out`.
- `server/` is an Actix Web process on `http://127.0.0.1:8080`.
- `/api/health`, `/api/reports`, `/api/report/{name}` return data loaded from `data/` and `reports/`.
- `/` serves `web/out/index.html` and its static assets from the same Actix process.
- Report names: `official`, `clean_clone`, `pilot`.

## Run

From the repository root:

```powershell
cd web
bun install
bun run build
cd ..\server
cargo run --release
```

Open `http://127.0.0.1:8080`.

To run Next.js dev mode with hot reload, run Actix on port 8080 and start Next.js with `NEXT_PUBLIC_API_BASE=http://127.0.0.1:8080`:

```powershell
cd web
$env:NEXT_PUBLIC_API_BASE = "http://127.0.0.1:8080"
bun run dev
```

## Design system

The UI follows `PRODUCT.md` and `DESIGN.md`, built with the impeccable 4.13.16 skill set for Antigravity. The visual world is a technical conformance sheet: cool paper ground, ink masthead, square modules, hairline rules, rectangular PASS/FAIL stamps, a masking threshold ruler, and three-cell run strips. Barlow and JetBrains Mono are self-hosted through `next/font` with Vietnamese subsets. Installation and before/after evidence are in `docs/impeccable-ui.md`.

## Cache limit (20 GB)

Rust and Next.js build caches can grow quickly. `scripts/clean_build_cache.ps1` checks `server/target`, `web/.next`, `web/node_modules`, `.cache`, and the Cargo home cache. It defaults to a 20 GB limit and only cleans when the total is over the limit:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\clean_build_cache.ps1 -LimitGb 20
# add -Apply to actually clean when over limit
```

## Verify

```powershell
cd server
cargo test
cd ..\web
bun run build
```

Verified in worktree `d:\AI-engineer\doi-chung-impeccable` and from a clean clone of `main` at `2e35db3`:

- `python -m pytest -q`: 14 passed.
- `cargo test`: 2 passed (`loads_official_overview`, `health_and_report_routes_work`).
- `cargo build --release`: succeeded in 2m17s in the clean clone.
- `bun install --frozen-lockfile` and `bun run build`: 51 packages, static export succeeded, route `/` and `/icon.svg` prerendered, route size 23.9 kB, first-load JS 132 kB (down from 240 kB after removing Recharts).
- Actix API checks in the clean clone on `127.0.0.1:18081`: `/api/health` ok; `/api/report/official` returns 40 questions with masking 0.5333; `/api/report/pilot` returns masking 0.7778 and citation presence 0.9917.
- Full Chrome CDP checks in the clean clone: Barlow + JetBrains Mono loaded; tabs ordered Official, Clean clone, Pilot; 40 question rows; clicking row opens Side A, Side B, model answer, and 7 `<details>` panels total: 1 regex-pattern accordion plus 6 retrieved chunk accordions (`top_k = 6`); Run 2 switcher works; the regex accordion opens and clicking the first chunk accordion (`c_9e195fa2280d`) toggles it open with chunk text; repo filter `giapha-os` shows 20/40; empty filter state and reset restore 40/40; Clean clone updates H1 to 60.0%; Pilot updates H1 to 77.8% and dynamic citation detail shows 99.2%; mobile viewport 390 has `scrollWidth = 390` with detail open; zero console exceptions and zero HTTP errors (4xx/5xx).
- Impeccable detector: baseline old UI 33 findings desktop (32 primary, 1 advisory) and 37 mobile (31 primary, 6 advisory); after redesign 0 findings on source, live desktop 1440x900, live mobile 390x844 in both worktree and clean clone. `first-viewport` checks pass on 1440x900 and 390x844. Finish review disposition `ship` with all five material fixes resolved. Details in `docs/impeccable-ui.md`.
- Cache guard `scripts/clean_build_cache.ps1`: dry-run and `-Apply` tested in a temporary repo; uses git worktree discovery, includes `web/out`, and trims `.next`, `.cache`, `node_modules`, `out`, then Cargo target/cache until under limit. Clean clone total 2.041 GB / 20 GB; registered worktrees total 4.203 GB / 20 GB (`CLEANUP: not needed, under limit.`). Prior Actix workbench at `fcd2fe5` was clean-clone verified before the UI redesign.

Screenshots: `docs/screenshots/workbench-overview.png`, `docs/screenshots/workbench-evidence.png`, `docs/screenshots/workbench-mobile.png`.
