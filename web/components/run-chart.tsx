import { Fragment } from "react";
import type { ReportRun } from "@/lib/types";
import { ms, num, pct } from "@/lib/format";

const SERIES = [
  { key: "conflict_masking_rate", label: "Masking", fill: "bar-fill--red" },
  { key: "masked_given_both_retrieved_rate", label: "Conditional", fill: "bar-fill--amber" },
  { key: "conflict_surfaced_rate", label: "Surfaced", fill: "bar-fill--green" },
] as const;

export function RunChart({ runs }: { runs: ReportRun[] }) {
  return (
    <div className="sheet p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--ink)]">Masking qua từng run</h3>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 bg-[var(--red)]" />
            Masking
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 bg-[var(--amber)]" />
            Conditional
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 bg-[var(--green)]" />
            Surfaced
          </span>
          <span>Vạch đứng: ngưỡng E5 50%</span>
        </div>
      </div>

      <div className="mt-5">
        <div className="bar-axis" aria-hidden="true">
          <span />
          <span />
          <div className="axis-ticks">
            <span>0%</span>
            <span>25%</span>
            <span className="font-semibold text-[var(--ink)]">50%</span>
            <span>75%</span>
            <span>100%</span>
          </div>
          <span />
        </div>

        <div className="mt-2 flex flex-col gap-4">
          {runs.map((r) => (
            <div key={r.run} className="run-group">
              <div className="run-label" style={{ gridColumn: 1, gridRow: "1 / span 3" }}>
                Run {r.run}
              </div>
              {SERIES.map((series, idx) => {
                const value = r[series.key] as number | null;
                const width = Math.max(0, Math.min(100, (value ?? 0) * 100));
                return (
                  <Fragment key={series.key}>
                    <span className="bar-series" style={{ gridColumn: 2, gridRow: idx + 1 }}>
                      {series.label}
                    </span>
                    <div
                      className="bar-track"
                      style={{ gridColumn: 3, gridRow: idx + 1 }}
                      role="img"
                      aria-label={`Run ${r.run} ${series.label} ${pct(value)}`}
                    >
                      <div className={`bar-fill ${series.fill}`} style={{ width: `${width}%` }} />
                      <div className="bar-threshold" />
                    </div>
                    <span className="bar-value" style={{ gridColumn: 4, gridRow: idx + 1 }}>
                      {pct(value)}
                    </span>
                  </Fragment>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 overflow-x-auto border-t border-[var(--rule)] pt-4">
        <table className="data-table min-w-[760px]">
          <thead>
            <tr>
              <th>Run</th>
              <th>Masking</th>
              <th>Conditional</th>
              <th>Both values</th>
              <th>Retrieval both</th>
              <th>Control</th>
              <th>p50 / p95</th>
              <th>Tokens</th>
              <th>Lỗi</th>
            </tr>
          </thead>
          <tbody className="mono">
            {runs.map((r) => (
              <tr key={r.run}>
                <td className="text-[var(--muted)]">#{r.run}</td>
                <td className="font-medium text-[var(--red-ink)]">{pct(r.conflict_masking_rate)}</td>
                <td className="font-medium text-[var(--amber-ink)]">{pct(r.masked_given_both_retrieved_rate)}</td>
                <td>{pct(r.both_values_present_rate)}</td>
                <td>{pct(r.retrieval_both_rate)}</td>
                <td className="text-[var(--green-ink)]">{pct(r.control_accuracy)}</td>
                <td>{ms(r.latency_ms_p50)} / {ms(r.latency_ms_p95)}</td>
                <td>{num(r.total_tokens)}</td>
                <td>{r.generation_errors}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
