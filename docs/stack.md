# Stack and runtime for the P0 Evidence Workbench

This layer visualizes the frozen P0 baseline data. It is an evidence workbench, not the P4 product screen yet.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| API and runtime server | Rust 1.94, Actix Web 4, actix-files, actix-cors, serde_json | One fast native binary serves both the JSON API and the built frontend. Pure Rust backend as requested. |
| Frontend | Next.js 15 static export, React 19, TypeScript, Tailwind CSS v4, TanStack Query, Recharts, Lucide | Static export is served directly by Actix. Component density and charting fit the evidence table. Next.js was chosen over SvelteKit for speed of delivery here; both were acceptable. |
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

Verified in worktree `d:\AI-engineer\doi-chung-workbench`:

- `cargo test`: 2 passed (`loads_official_overview`, `health_and_report_routes_work`).
- `cargo build --release`: succeeded.
- `bun run build`: static export succeeded, route `/` pre-rendered.
- Actix API checks: `/api/health` 200, `/api/reports` returns `clean_clone`, `official`, `pilot`; `/api/report/official` returns 40 questions and 2,035 corpus chunks; `/api/report/clean_clone` returns masking 0.6000, spread 0.0666.
- Chrome CDP UI checks: 40 question buttons, clicking a row opens Side A, Side B, model answer, and retrieved chunks; switching to Clean clone updates H1 to 60.0%; mobile viewport 390 has `scrollWidth = 390` (no horizontal overflow); no runtime exceptions (only favicon 404 fixed by `app/icon.svg`).

Screenshots: `docs/screenshots/workbench-overview.png`, `docs/screenshots/workbench-evidence.png`, `docs/screenshots/workbench-mobile.png`.
