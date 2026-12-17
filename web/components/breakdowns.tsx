import type { BreakdownRow, ReportOverview } from "@/lib/types";
import { pct, repoLabel, typeLabel } from "@/lib/format";

function BarRow({
  label,
  sub,
  row,
}: {
  label: string;
  sub?: string;
  row: BreakdownRow;
}) {
  const value = row.conflict_masking_rate ?? 0;
  const high = value >= 0.5;
  return (
    <div className="breakdown-row">
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[14px] font-medium text-[var(--ink)]">{label}</span>
          {sub ? <span className="mono ml-2 text-[12px] text-[var(--muted)]">{sub}</span> : null}
        </div>
        <div className="mono text-[15px] font-semibold text-[var(--ink)]">{pct(value)}</div>
      </div>
      <div className="mini-track mt-2" role="img" aria-label={`${label}: ${pct(value)} masked`}>
        <div
          className="mini-fill"
          style={{
            width: `${Math.min(100, value * 100)}%`,
            background: high ? "var(--red)" : "var(--green)",
          }}
        />
      </div>
      <div className="mono mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-[var(--muted)]">
        <span>truy xuất đủ 2 phía {pct(row.retrieval_both_rate)}</span>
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
    <div className="sheet overflow-hidden">
      <div className="breakdown-grid">
        <div className="breakdown-col">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--ink)]">Theo kiểu mâu thuẫn</h3>
            <span className="mono text-[12px] text-[var(--muted)]">{Object.keys(by_conflict_type).length} loại</span>
          </div>
          <div className="mt-4">
            {typeRows.map(([key, row]) => (
              <BarRow
                key={key}
                label={typeLabel[key] ?? key}
                sub={`${row.n_conflicts ?? row.n} câu·run`}
                row={row}
              />
            ))}
          </div>
        </div>

        <div className="breakdown-col">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--ink)]">Theo kho nguồn</h3>
            <span className="mono text-[12px] text-[var(--muted)]">{Object.keys(by_repo).length} repos</span>
          </div>
          <div className="mt-4">
            {Object.entries(by_repo).map(([key, row]) => (
              <BarRow
                key={key}
                label={repoLabel[key] ?? key}
                sub={`${row.n_conflicts ?? row.n} câu·run`}
                row={row}
              />
            ))}
          </div>
          <p className="mt-4 max-w-[62ch] text-[13px] leading-[1.5] text-[var(--muted)]">
            Mỗi kho có 15 câu mâu thuẫn và 5 câu đối chứng. Tỉ lệ trên gộp cả 3 lần chạy.
          </p>
        </div>

        <div className="breakdown-col">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--ink)]">Ngôn ngữ</h3>
            <span className="mono text-[12px] text-[var(--muted)]">Việt–Anh</span>
          </div>
          <div className="mt-4">
            {Object.entries(cross_language).map(([key, row]) => (
              <BarRow
                key={key}
                label={key === "cross_language" ? "Xuyên ngôn ngữ" : "Cùng ngôn ngữ"}
                sub={`${row.n_conflicts ?? row.n} câu·run`}
                row={row}
              />
            ))}
          </div>
          <p className="mt-4 max-w-[62ch] text-[13px] leading-[1.5] text-[var(--muted)]">
            Nhóm xuyên ngôn ngữ dùng câu hỏi/ticket có thuật ngữ tiếng Anh do BM25 được tinh chỉnh trước khi khóa bộ P0.
            Xem giới hạn thiết kế trong báo cáo.
          </p>
        </div>
      </div>
    </div>
  );
}
