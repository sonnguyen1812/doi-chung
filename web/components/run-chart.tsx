"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ReportRun } from "@/lib/types";
import { ms, num, pct } from "@/lib/format";

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: any[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-zinc-700 bg-zinc-950/95 px-3 py-2 text-xs shadow-xl">
      <div className="mb-1 font-medium text-zinc-200">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-4 text-zinc-400">
          <span>{p.name}</span>
          <span className="mono text-zinc-100">{pct(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

export function RunChart({ runs }: { runs: ReportRun[] }) {
  const data = runs.map((r) => ({
    name: `Run ${r.run}`,
    Masking: r.conflict_masking_rate,
    Conditional: r.masked_given_both_retrieved_rate ?? 0,
    Surfaced: r.conflict_surfaced_rate,
  }));

  return (
    <div className="panel p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">Ba lần chạy độc lập</div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-zinc-100">Masking qua từng run</h2>
        </div>
        <div className="mono text-xs text-zinc-500">vạch ngang: ngưỡng E5 50%</div>
      </div>
      <div className="mt-4 h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#272b33" vertical={false} />
            <XAxis dataKey="name" stroke="#8c93a0" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis
              stroke="#8c93a0"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              domain={[0, 1]}
              tickFormatter={(v) => `${Math.round(v * 100)}%`}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
            <Legend wrapperStyle={{ fontSize: 12, color: "#a1a1aa" }} />
            <ReferenceLine y={0.5} stroke="#f2b84b" strokeDasharray="4 4" strokeOpacity={0.75} />
            <Bar dataKey="Masking" name="Masking" fill="#fb7185" radius={[4, 4, 0, 0]} maxBarSize={34} />
            <Bar dataKey="Conditional" name="Conditional" fill="#f2b84b" radius={[4, 4, 0, 0]} maxBarSize={34} />
            <Bar dataKey="Surfaced" name="Surfaced" fill="#34d399" radius={[4, 4, 0, 0]} maxBarSize={34} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500">
              <th className="py-2 pr-3 font-medium">Run</th>
              <th className="py-2 pr-3 font-medium">Masking</th>
              <th className="py-2 pr-3 font-medium">Conditional</th>
              <th className="py-2 pr-3 font-medium">Both values</th>
              <th className="py-2 pr-3 font-medium">Retrieval both</th>
              <th className="py-2 pr-3 font-medium">Control</th>
              <th className="py-2 pr-3 font-medium">p50 / p95</th>
              <th className="py-2 pr-3 font-medium">Tokens</th>
              <th className="py-2 font-medium">Lỗi</th>
            </tr>
          </thead>
          <tbody className="mono text-zinc-300">
            {runs.map((r) => (
              <tr key={r.run} className="border-b border-zinc-800/60 last:border-0">
                <td className="py-2.5 pr-3 text-zinc-500">#{r.run}</td>
                <td className="py-2.5 pr-3 text-rose-300">{pct(r.conflict_masking_rate)}</td>
                <td className="py-2.5 pr-3 text-amber-300">{pct(r.masked_given_both_retrieved_rate)}</td>
                <td className="py-2.5 pr-3">{pct(r.both_values_present_rate)}</td>
                <td className="py-2.5 pr-3">{pct(r.retrieval_both_rate)}</td>
                <td className="py-2.5 pr-3 text-emerald-300">{pct(r.control_accuracy)}</td>
                <td className="py-2.5 pr-3">{ms(r.latency_ms_p50)} / {ms(r.latency_ms_p95)}</td>
                <td className="py-2.5 pr-3">{num(r.total_tokens)}</td>
                <td className="py-2.5 text-zinc-400">{r.generation_errors}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
