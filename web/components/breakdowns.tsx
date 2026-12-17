import type { BreakdownRow, ReportOverview } from "@/lib/types";
import { pct, repoLabel, typeLabel } from "@/lib/format";
import { Pill } from "./ui";

function BarRow({
  label,
  sub,
  row,
  delay = 0,
}: {
  label: string;
  sub?: string;
  row: BreakdownRow;
  delay?: number;
}) {
  const value = row.conflict_masking_rate ?? 0;
  const tone = value >= 0.5 ? "bg-rose-400" : "bg-emerald-400";
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <span className="text-sm text-zinc-200">{label}</span>
          {sub ? <span className="ml-2 text-xs text-zinc-500">{sub}</span> : null}
        </div>
        <div className="mono text-sm text-zinc-100">{pct(value)}</div>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/80">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, value * 100)}%` }} />
      </div>
      <div className="mono mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-zinc-500">
        <span>retrieval both {pct(row.retrieval_both_rate)}</span>
        {row.control_accuracy !== undefined ? <span>control {pct(row.control_accuracy)}</span> : null}
      </div>
    </div>
  );
}

export function Breakdowns({ report }: { report: ReportOverview }) {
  const { by_repo, by_conflict_type, cross_language } = report.breakdowns;

  const typeOrder = ["number_or_version", "negation", "temporal_supersession", "entity_change"];
  const typeRows = Object.entries(by_conflict_type).sort(([a], [b]) => {
    const ia = typeOrder.indexOf(a);
    const ib = typeOrder.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="panel p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">Phân rã</div>
            <h3 className="mt-1 text-base font-semibold tracking-tight text-zinc-100">Theo kiểu mâu thuẫn</h3>
          </div>
          <Pill tone="neutral">{by_conflict_type && Object.keys(by_conflict_type).length} loại</Pill>
        </div>
        <div className="mt-4 divide-y divide-zinc-800/70">
          {typeRows.map(([key, row]) => (
            <BarRow key={key} label={typeLabel[key] ?? key} sub={`${row.n_conflicts ?? row.n} câu·run`} row={row} />
          ))}
        </div>
      </div>

      <div className="panel p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">Phân rã</div>
            <h3 className="mt-1 text-base font-semibold tracking-tight text-zinc-100">Theo kho nguồn</h3>
          </div>
          <Pill tone="neutral">{Object.keys(by_repo).length} repos</Pill>
        </div>
        <div className="mt-4 divide-y divide-zinc-800/70">
          {Object.entries(by_repo).map(([key, row]) => (
            <BarRow key={key} label={repoLabel[key] ?? key} sub={`${row.n_conflicts ?? row.n} câu·run`} row={row} />
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-zinc-500">
          Mỗi kho có 15 câu mâu thuẫn và 5 câu đối chứng. Tỉ lệ trên gộp cả 3 lần chạy.
        </p>
      </div>

      <div className="panel p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">Phân rã</div>
            <h3 className="mt-1 text-base font-semibold tracking-tight text-zinc-100">Ngôn ngữ</h3>
          </div>
          <Pill tone="amber">Việt–Anh</Pill>
        </div>
        <div className="mt-4 divide-y divide-zinc-800/70">
          {Object.entries(cross_language).map(([key, row]) => (
            <BarRow
              key={key}
              label={key === "cross_language" ? "Xuyên ngôn ngữ" : "Cùng ngôn ngữ"}
              sub={`${row.n_conflicts ?? row.n} câu·run`}
              row={row}
            />
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-zinc-500">
          Nhóm xuyên ngôn ngữ dùng câu hỏi/ticket có thuật ngữ tiếng Anh do BM25 được tinh chỉnh trước khi khóa bộ P0. Xem giới hạn thiết kế trong báo cáo.
        </p>
      </div>
    </div>
  );
}
