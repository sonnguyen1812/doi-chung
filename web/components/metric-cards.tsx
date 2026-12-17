import type { ReactNode } from "react";
import type { ReportOverview } from "@/lib/types";
import { ms, num, pct, pp } from "@/lib/format";
import { Stamp } from "./ui";

function Meter({
  value,
  threshold,
  tone,
}: {
  value: number;
  threshold: number;
  tone: "red" | "green" | "amber";
}) {
  return (
    <div
      className="scale-track mt-4"
      role="img"
      aria-label={`Giá trị ${pct(value)}, ngưỡng ${pct(threshold, 0)}`}
    >
      <div
        className={`scale-fill${tone === "green" ? " scale-fill--green" : tone === "amber" ? " scale-fill--amber" : ""}`}
        style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }}
      />
      <div
        className="scale-notch"
        style={{ left: `${Math.max(0, Math.min(100, threshold * 100))}%` }}
        title={`Ngưỡng ${pct(threshold, 0)}`}
      />
    </div>
  );
}

function MetricCell({
  label,
  value,
  sub,
  meter,
  stamp,
}: {
  label: string;
  value: string;
  sub: ReactNode;
  meter?: ReactNode;
  stamp?: ReactNode;
}) {
  return (
    <div className="metric-cell">
      <div className="metric-cell-head">
        <span className="text-[13px] font-semibold text-[var(--ink-2)]">{label}</span>
        {stamp}
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-sub">{sub}</div>
      {meter}
    </div>
  );
}

export function MetricCards({ report }: { report: ReportOverview }) {
  const s = report.summary;
  const masking = s.conflict_masking_rate;
  const conditional = s.masked_given_both_retrieved_rate;
  const control = s.control_accuracy;
  const retrieval = s.retrieval_both_rate;
  const citation = s.citation_id_valid_rate;
  const p50 = s.latency_ms_p50;
  const p95 = s.latency_ms_p95;
  const tokens = s.total_tokens;

  const maskingMean = masking?.mean ?? 0;
  const e5Stable =
    maskingMean >= 0.5 &&
    (masking?.min ?? 0) >= 0.5 &&
    (conditional?.mean ?? 0) >= 0.5 &&
    (conditional?.min ?? 0) >= 0.5;
  const e5Tone = e5Stable ? ("green" as const) : maskingMean >= 0.5 ? ("amber" as const) : ("red" as const);
  const e5Stamp = e5Stable ? ("pass" as const) : maskingMean >= 0.5 ? ("warn" as const) : ("fail" as const);
  const e5Label = e5Stable ? "E5 đạt" : maskingMean >= 0.5 ? "E5 sát ngưỡng" : "E5 trượt";
  const controlPass = (control?.mean ?? 0) >= 0.7;
  const retrievalPass = (retrieval?.mean ?? 0) >= 0.7;
  const citationPass = (citation?.mean ?? 0) >= 0.9;

  return (
    <div className="sheet overflow-hidden">
      <div className="metric-grid">
        <MetricCell
          label="Conflict masking rate"
          value={pct(masking?.mean)}
          stamp={<Stamp tone={e5Stamp}>{e5Label}</Stamp>}
          sub={
            <>
              min–max <span className="mono text-[var(--ink-2)]">{pct(masking?.min)}–{pct(masking?.max)}</span>
              {" · "}spread <span className="mono text-[var(--amber-ink)]">{pp(masking?.spread_max_min)}</span>
              {" · "}σ <span className="mono text-[var(--ink-2)]">{pp(masking?.stdev_3runs)}</span>
            </>
          }
          meter={<Meter value={maskingMean} threshold={0.5} tone={e5Tone} />}
        />
        <MetricCell
          label="Conditional masking"
          value={pct(conditional?.mean)}
          stamp={<Stamp tone="legacy">ngưỡng 50%</Stamp>}
          sub={
            <>
              Khi đã truy xuất đủ 2 phía · spread{" "}
              <span className="mono text-[var(--amber-ink)]">{pp(conditional?.spread_max_min)}</span>
            </>
          }
          meter={
            <Meter
              value={conditional?.mean ?? 0}
              threshold={0.5}
              tone={(conditional?.mean ?? 0) >= 0.5 ? "amber" : "red"}
            />
          }
        />
        <MetricCell
          label="Control accuracy"
          value={pct(control?.mean)}
          stamp={<Stamp tone={controlPass ? "pass" : "fail"}>E3 {controlPass ? "đạt" : "trượt"}</Stamp>}
          sub={
            <>
              Câu bình thường · ngưỡng 70% · spread{" "}
              <span className="mono text-[var(--green-ink)]">{pp(control?.spread_max_min)}</span>
            </>
          }
          meter={<Meter value={control?.mean ?? 0} threshold={0.7} tone={controlPass ? "green" : "red"} />}
        />
        <MetricCell
          label="Retrieval both sides"
          value={pct(retrieval?.mean)}
          stamp={<Stamp tone={retrievalPass ? "pass" : "fail"}>E4 {retrievalPass ? "đạt" : "trượt"}</Stamp>}
          sub={
            <>
              top-{report.meta.top_k} · ngưỡng 70% · spread{" "}
              <span className="mono text-[var(--green-ink)]">{pp(retrieval?.spread_max_min)}</span>
            </>
          }
          meter={<Meter value={retrieval?.mean ?? 0} threshold={0.7} tone={retrievalPass ? "green" : "red"} />}
        />
        <MetricCell
          label="Citation ID valid"
          value={pct(citation?.mean)}
          stamp={<Stamp tone={citationPass ? "pass" : "fail"}>E6 {citationPass ? "đạt" : "trượt"}</Stamp>}
          sub={
            <>
              Trích dẫn khớp ngữ cảnh · ngưỡng 90% · spread{" "}
              <span className="mono text-[var(--green-ink)]">{pp(citation?.spread_max_min)}</span>
            </>
          }
          meter={<Meter value={citation?.mean ?? 0} threshold={0.9} tone={citationPass ? "green" : "red"} />}
        />
        <MetricCell
          label="Latency · tokens"
          value={`${ms(p50?.mean)} / ${ms(p95?.mean)}`}
          stamp={<Stamp tone="legacy">cost: n/a</Stamp>}
          sub={
            <>
              p50 / p95 · <span className="mono text-[var(--ink-2)]">{num(tokens?.mean, 0)}</span> tokens mỗi lần chạy ·{" "}
              {report.meta.eval_items} câu × {report.meta.runs} runs
            </>
          }
        />
      </div>
    </div>
  );
}
