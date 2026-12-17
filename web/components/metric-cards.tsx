import type { ReactNode } from "react";
import type { ReportOverview } from "@/lib/types";
import { ms, num, pct, pp } from "@/lib/format";
import { Pill } from "./ui";

function Meter({ value, threshold, tone }: { value: number; threshold: number; tone: "rose" | "emerald" | "amber" }) {
  const color =
    tone === "rose" ? "bg-rose-400" : tone === "emerald" ? "bg-emerald-400" : "bg-amber-400";
  return (
    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }}
      />
      <div
        className="absolute top-0 h-full w-px bg-zinc-300/70"
        style={{ left: `${Math.max(0, Math.min(100, threshold * 100))}%` }}
        title={`Ngưỡng ${pct(threshold, 0)}`}
      />
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  meter,
  pill,
  className = "",
}: {
  label: string;
  value: string;
  sub: ReactNode;
  meter?: ReactNode;
  pill?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`panel p-5 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">{label}</span>
        {pill}
      </div>
      <div className="mono mt-3 text-3xl font-semibold tracking-tight text-zinc-100">{value}</div>
      <div className="mt-2 text-xs text-zinc-400">{sub}</div>
      {meter ? <div className="mt-4">{meter}</div> : null}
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
  const e5Stable = maskingMean >= 0.5 && (masking?.min ?? 0) >= 0.5 && (conditional?.mean ?? 0) >= 0.5 && (conditional?.min ?? 0) >= 0.5;
  const e5Tone = e5Stable ? "emerald" : maskingMean >= 0.5 ? "amber" : "rose";
  const e5Label = e5Stable ? "E5 đạt" : maskingMean >= 0.5 ? "E5 sát ngưỡng" : "E5 trượt";
  const controlPass = (control?.mean ?? 0) >= 0.7;
  const retrievalPass = (retrieval?.mean ?? 0) >= 0.7;
  const citationPass = (citation?.mean ?? 0) >= 0.9;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <MetricCard
        className="sm:col-span-2 xl:col-span-1"
        label="Conflict masking rate"
        value={pct(masking?.mean)}
        sub={
          <>
            min–max <span className="mono text-zinc-300">{pct(masking?.min)}–{pct(masking?.max)}</span>
            {" · "}spread <span className="mono text-amber-300">{pp(masking?.spread_max_min)}</span>
            {" · "}σ <span className="mono text-zinc-300">{pp(masking?.stdev_3runs)}</span>
          </>
        }
        pill={<Pill tone={e5Tone}>{e5Label}</Pill>}
        meter={<Meter value={maskingMean} threshold={0.5} tone={e5Tone} />}
      />
      <MetricCard
        label="Conditional masking"
        value={pct(conditional?.mean)}
        sub={
          <>
            khi đã truy xuất đủ 2 phía · spread{" "}
            <span className="mono text-amber-300">{pp(conditional?.spread_max_min)}</span>
          </>
        }
        pill={<Pill tone="amber">ngưỡng 50%</Pill>}
        meter={<Meter value={conditional?.mean ?? 0} threshold={0.5} tone={(conditional?.mean ?? 0) >= 0.5 ? "amber" : "rose"} />}
      />
      <MetricCard
        label="Control accuracy"
        value={pct(control?.mean)}
        sub={<>câu bình thường · ngưỡng 70% · spread <span className="mono text-emerald-300">{pp(control?.spread_max_min)}</span></>}
        pill={<Pill tone={controlPass ? "emerald" : "rose"}>E3 {controlPass ? "đạt" : "trượt"}</Pill>}
        meter={<Meter value={control?.mean ?? 0} threshold={0.7} tone={controlPass ? "emerald" : "rose"} />}
      />
      <MetricCard
        label="Retrieval both sides"
        value={pct(retrieval?.mean)}
        sub={<>top-{report.meta.top_k} · ngưỡng 70% · spread <span className="mono text-emerald-300">{pp(retrieval?.spread_max_min)}</span></>}
        pill={<Pill tone={retrievalPass ? "emerald" : "rose"}>E4 {retrievalPass ? "đạt" : "trượt"}</Pill>}
        meter={<Meter value={retrieval?.mean ?? 0} threshold={0.7} tone={retrievalPass ? "emerald" : "rose"} />}
      />
      <MetricCard
        label="Citation ID valid"
        value={pct(citation?.mean)}
        sub={<>trích dẫn khớp ngữ cảnh · ngưỡng 90% · spread <span className="mono text-emerald-300">{pp(citation?.spread_max_min)}</span></>}
        pill={<Pill tone={citationPass ? "emerald" : "rose"}>E6 {citationPass ? "đạt" : "trượt"}</Pill>}
        meter={<Meter value={citation?.mean ?? 0} threshold={0.9} tone={citationPass ? "emerald" : "rose"} />}
      />
      <MetricCard
        label="Latency · tokens"
        value={`${ms(p50?.mean)} / ${ms(p95?.mean)}`}
        sub={
          <>
            p50 / p95 · <span className="mono text-zinc-300">{num(tokens?.mean, 0)}</span> tokens mỗi lần chạy ·{" "}
            {report.meta.eval_items} câu × {report.meta.runs} runs
          </>
        }
        pill={<Pill tone="neutral">cost: n/a local</Pill>}
      />
    </div>
  );
}
