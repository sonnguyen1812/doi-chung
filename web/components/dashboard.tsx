"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, Github, RefreshCw } from "lucide-react";
import type { ReportOverview } from "@/lib/types";
import { ms, num, pct, pp } from "@/lib/format";
import { Badge, Stamp } from "./ui";
import { MetricCards } from "./metric-cards";
import { RunChart } from "./run-chart";
import { Breakdowns } from "./breakdowns";
import { QuestionExplorer } from "./question-explorer";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

async function fetchReport(key: string): Promise<ReportOverview> {
  const res = await fetch(`${API_BASE}/api/report/${encodeURIComponent(key)}`);
  if (!res.ok) {
    throw new Error(`API trả về ${res.status}`);
  }
  return (await res.json()) as ReportOverview;
}

function GateRow({
  code,
  label,
  status,
  detail,
}: {
  code: string;
  label: string;
  status: "pass" | "fail" | "warn" | "legacy";
  detail: string;
}) {
  const statusLabel =
    status === "pass" ? "Đạt" : status === "fail" ? "Trượt" : status === "warn" ? "Sát ngưỡng" : "Lịch sử";

  return (
    <tr className="border-t border-[var(--rule)]">
      <td className="mono w-[42px] py-2.5 pr-2 align-top text-[12px] font-medium text-[var(--ink-2)]">{code}</td>
      <td className="py-2.5 pr-3 align-top">
        <div className="text-[14px] font-medium leading-snug text-[var(--ink)]">{label}</div>
        <div className="mono mt-0.5 text-[12px] leading-snug text-[var(--muted)]">{detail}</div>
      </td>
      <td className="py-2.5 pl-2 align-top text-right">
        <Stamp tone={status}>{statusLabel}</Stamp>
      </td>
    </tr>
  );
}

function DecisionCard({ report }: { report: ReportOverview }) {
  const s = report.summary;
  const isLegacy = report.name === "pilot";
  const masking = s.conflict_masking_rate;
  const conditional = s.masked_given_both_retrieved_rate;
  const control = s.control_accuracy;
  const retrieval = s.retrieval_both_rate;
  const citation = s.citation_id_valid_rate;

  const e2Pass = (masking?.spread_max_min ?? 1) < 0.03;
  const e3Pass = (control?.mean ?? 0) >= 0.7;
  const e4Pass = (retrieval?.mean ?? 0) >= 0.7;
  const e5Pass = (masking?.mean ?? 0) >= 0.5 && (conditional?.mean ?? 0) >= 0.5;
  const e5Stable = (masking?.min ?? 0) >= 0.5 && (conditional?.min ?? 0) >= 0.5;
  const e6Pass = (citation?.mean ?? 0) >= 0.9;
  const citationPresence = s.citation_presence_rate;
  const decisionHold = !e2Pass || !e3Pass || !e4Pass || !e6Pass;
  const decisionTitle = decisionHold ? "Chưa đi tiếp P1" : !e5Pass ? "Thu hẹp phạm vi" : "Đủ điều kiện sang P1";
  const decisionSub = decisionHold ? "chưa thu hẹp phạm vi" : !e5Pass ? "cảnh báo tài liệu lỗi thời" : "mở P1";

  return (
    <div className="ledger-col p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--ink)]">Cổng P0</h2>
        {report.name === "official" && report.meta ? (
          <Badge tone="blue">đã chấm lại sau audit</Badge>
        ) : isLegacy ? (
          <Badge tone="neutral">bản lịch sử</Badge>
        ) : (
          <Badge tone="green">clean clone</Badge>
        )}
      </div>

      <div className="mt-4 border-y border-[var(--ink)] py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[24px] font-bold leading-[1.15] tracking-[-0.015em] text-[var(--ink)]">
              {decisionTitle}
            </p>
            <p className="mt-1 text-[14px] text-[var(--muted)]">{decisionSub}</p>
          </div>
          <Stamp tone={e2Pass ? "pass" : "fail"}>{e2Pass ? "E2 đạt" : "E2 trượt"}</Stamp>
        </div>
        <p className="mt-3 max-w-[52ch] text-[13px] leading-[1.55] text-[var(--ink-2)]">
          {e2Pass ? (
            <>
              E2 đạt với spread{" "}
              <span className="mono font-medium text-[var(--green-ink)]">{pp(masking?.spread_max_min)}</span> dưới ngưỡng 3 pp.
            </>
          ) : (
            <>
              E2 trượt vì spread{" "}
              <span className="mono font-medium text-[var(--red-ink)]">{pp(masking?.spread_max_min)}</span> lớn hơn
              ngưỡng 3 pp.
            </>
          )}{" "}
          {e5Pass && e5Stable ? (
            <>
              E5 đạt với masking trung bình{" "}
              <span className="mono font-medium text-[var(--green-ink)]">{pct(masking?.mean)}</span>, thấp nhất{" "}
              <span className="mono font-medium text-[var(--green-ink)]">{pct(masking?.min)}</span>.
            </>
          ) : e5Pass ? (
            <>
              E5 sát ngưỡng với masking trung bình{" "}
              <span className="mono font-medium text-[var(--amber-ink)]">{pct(masking?.mean)}</span>, thấp nhất{" "}
              <span className="mono font-medium text-[var(--red-ink)]">{pct(masking?.min)}</span> ở một lần chạy.
            </>
          ) : (
            <>
              E5 trượt với masking trung bình{" "}
              <span className="mono font-medium text-[var(--red-ink)]">{pct(masking?.mean)}</span> (conditional{" "}
              <span className="mono font-medium text-[var(--red-ink)]">{pct(conditional?.mean)}</span>) dưới ngưỡng 50%.
            </>
          )}
        </p>
      </div>

      <table className="mt-3 w-full border-collapse text-left">
        <tbody>
          <GateRow
            code="E1"
            label="Chạy lại từ clone sạch"
            status={report.name === "pilot" ? "legacy" : "pass"}
            detail={report.name === "pilot" ? "bản pilot trước kiểm toán" : "snapshot hash khớp · harness 3 runs 0 lỗi"}
          />
          <GateRow
            code="E2"
            label="Spread 3 lần chạy < 3 pp"
            status={e2Pass ? "pass" : "fail"}
            detail={`spread ${pp(masking?.spread_max_min)} · σ ${pp(masking?.stdev_3runs)} · min–max ${pct(masking?.min)}–${pct(masking?.max)}`}
          />
          <GateRow
            code="E3"
            label="Control accuracy >= 70%"
            status={e3Pass ? "pass" : "fail"}
            detail={`${pct(control?.mean)} · spread ${pp(control?.spread_max_min)}`}
          />
          <GateRow
            code="E4"
            label="Truy xuất đủ hai phía >= 70%"
            status={e4Pass ? "pass" : "fail"}
            detail={`${pct(retrieval?.mean)} · top-${report.meta.top_k}`}
          />
          <GateRow
            code="E5"
            label="Masking >= 50% (ổn định cả 3 run)"
            status={e5Pass && e5Stable ? "pass" : e5Pass ? "warn" : "fail"}
            detail={`mean ${pct(masking?.mean)} · conditional ${pct(conditional?.mean)} · thấp nhất ${pct(masking?.min)}`}
          />
          <GateRow
            code="E6"
            label="Citation ID hợp lệ >= 90%"
            status={e6Pass ? "pass" : "fail"}
            detail={`${pct(citation?.mean)} hợp lệ · ${pct(citationPresence?.mean)} câu có trích dẫn`}
          />
        </tbody>
      </table>

      <p className="mt-4 border-t border-[var(--rule)] pt-3 text-[13px] leading-[1.55] text-[var(--ink-2)]">
        <span className="font-semibold text-[var(--ink)]">Trước P1:</span> mở rộng bộ câu lên tối thiểu 100 câu, lặp mẫu
        majority vote hoặc backend tất định, khóa rubric rồi chạy lại E2/E5.
      </p>
    </div>
  );
}

function Header({
  report,
  active,
  onSelect,
  isFetching,
}: {
  report: ReportOverview;
  active: string;
  onSelect: (key: string) => void;
  isFetching: boolean;
}) {
  const reports = report.available_reports ?? [];
  return (
    <header className="site-header">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-8">
        <a href="#top" className="flex shrink-0 items-center gap-3 text-white">
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0">
            <rect x="1" y="1" width="9" height="20" fill="#7ea6ff" />
            <rect x="12" y="1" width="9" height="20" fill="#f7f8f5" />
          </svg>
          <span className="text-[17px] font-bold uppercase leading-none tracking-[0.06em]">Đối Chứng</span>
          <span className="hidden border-l border-[#3a424a] pl-3 text-[12px] leading-none text-[#c4ccd3] sm:inline">
            P0 · Evidence Workbench
          </span>
        </a>

        <div className="order-3 w-full min-w-0 overflow-x-auto sm:order-none sm:ml-auto sm:w-auto">
          <div className="report-tabs" role="tablist" aria-label="Chọn báo cáo">
            {reports.map((r) => (
              <button
                key={r.key}
                type="button"
                role="tab"
                aria-selected={active === r.key}
                onClick={() => onSelect(r.key)}
                className="report-tab"
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <a
          href="https://github.com/sonnguyen1812/doi-chung"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-[#4a545c] px-3 text-[13px] font-medium text-[#e4e9ec] transition-colors hover:border-[#8ea0ab] hover:text-white"
        >
          <Github className="h-3.5 w-3.5" />
          GitHub
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
      {isFetching ? (
        <>
          <div className="header-progress" aria-hidden="true" />
          <span className="sr-only" role="status">
            Đang tải báo cáo
          </span>
        </>
      ) : null}
    </header>
  );
}

function SectionHead({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-x-5 gap-y-1">
      <h2 className="text-[24px] font-bold leading-tight tracking-[-0.015em] text-[var(--ink)] sm:text-[28px]">
        {title}
      </h2>
      {aside ? <div className="text-[13px] leading-snug text-[var(--muted)]">{aside}</div> : null}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="min-h-screen">
      <header className="site-header">
        <div className="mx-auto flex max-w-[1480px] items-center gap-3 px-4 py-3 sm:px-8">
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <rect x="1" y="1" width="9" height="20" fill="#7ea6ff" />
            <rect x="12" y="1" width="9" height="20" fill="#f7f8f5" />
          </svg>
          <span className="text-[17px] font-bold uppercase leading-none tracking-[0.06em] text-white">Đối Chứng</span>
        </div>
      </header>
      <main className="mx-auto max-w-[1480px] px-4 py-6 sm:px-8 sm:py-8" aria-busy="true">
        <span className="sr-only" role="status">
          Đang tải dữ liệu baseline P0 từ Actix API...
        </span>
        <div className="sheet overflow-hidden">
          <div className="hero-ledger">
            <div className="p-5 sm:p-8">
              <div className="skeleton h-12 w-4/5" />
              <div className="skeleton mt-5 h-4 w-full" />
              <div className="skeleton mt-2 h-4 w-3/4" />
              <div className="skeleton mt-8 h-5 w-full" />
              <div className="skeleton mt-5 h-12 w-full" />
              <div className="skeleton mt-6 h-16 w-full" />
            </div>
            <div className="ledger-col p-5 sm:p-7">
              <div className="skeleton h-6 w-28" />
              <div className="skeleton mt-5 h-16 w-full" />
              <div className="skeleton mt-4 h-6 w-full" />
              <div className="skeleton mt-3 h-6 w-full" />
              <div className="skeleton mt-3 h-6 w-full" />
              <div className="skeleton mt-3 h-6 w-full" />
              <div className="skeleton mt-3 h-6 w-full" />
            </div>
          </div>
        </div>
        <div className="skeleton mt-8 h-8 w-80 max-w-full" />
        <div className="skeleton mt-4 h-52 w-full" />
      </main>
    </div>
  );
}

export function Dashboard({ initialReport = "official" }: { initialReport?: string }) {
  const [reportKey, setReportKey] = useState(initialReport);
  const query = useQuery({
    queryKey: ["report", reportKey],
    queryFn: () => fetchReport(reportKey),
    placeholderData: (previous) => previous,
    retry: false,
  });

  if (query.isError) {
    return (
      <main className="grid min-h-screen place-items-center px-5 py-10">
        <div className="sheet w-full max-w-xl border-[var(--red)] p-6">
          <Badge tone="red">Lỗi API</Badge>
          <h1 className="mt-3 text-[24px] font-bold tracking-[-0.015em] text-[var(--ink)]">
            Không gọi được API Rust
          </h1>
          <p className="mt-2 max-w-[60ch] text-[14px] leading-[1.55] text-[var(--muted)]">
            {(query.error as Error).message}. Chạy <span className="mono text-[var(--ink-2)]">cargo run --release</span>{" "}
            trong <span className="mono text-[var(--ink-2)]">server/</span> rồi mở lại trang tại{" "}
            <span className="mono text-[var(--ink-2)]">http://127.0.0.1:8080</span>.
          </p>
          <button type="button" onClick={() => query.refetch()} className="btn-primary mt-4">
            <RefreshCw className="h-4 w-4" />
            Thử lại
          </button>
        </div>
      </main>
    );
  }

  if (!query.data) {
    return <DashboardSkeleton />;
  }

  const report = query.data;
  const s = report.summary;
  const masking = s.conflict_masking_rate;
  const conditional = s.masked_given_both_retrieved_rate;
  const modelVersion = report.meta.model_versions?.[0] ?? "unknown";
  const commits = Array.from(new Set(report.corpus.map((c) => `${c.repo_id}@${c.commit_sha.slice(0, 7)}`)));
  const maskMean = Math.max(0, Math.min(100, (masking?.mean ?? 0) * 100));
  const maskMin = Math.max(0, Math.min(100, (masking?.min ?? 0) * 100));
  const maskMax = Math.max(0, Math.min(100, (masking?.max ?? 0) * 100));

  return (
    <div className="min-h-screen" id="top">
      <Header report={report} active={reportKey} onSelect={setReportKey} isFetching={query.isFetching} />

      <main className="mx-auto max-w-[1480px] px-4 pb-10 pt-5 sm:px-8 sm:pt-7">
        <section className="sheet hero-ledger overflow-hidden">
          <div className="p-5 sm:p-8">
            <h1 className="max-w-[19ch] text-[34px] font-bold leading-[1.04] tracking-[-0.025em] text-[var(--ink)] sm:text-[46px] lg:text-[52px]">
              RAG thường che <span className="text-[var(--red)]">{pct(masking?.mean)}</span> mâu thuẫn.
            </h1>
            <p className="mt-4 max-w-[62ch] text-[16px] leading-[1.6] text-[var(--muted)]">
              Đối Chứng đo phần mà câu trả lời RAG thông thường trộn mất khi tài liệu, docstring và ticket nói khác nhau.{" "}
              <span className="text-[var(--ink-2)]">30 câu gài mâu thuẫn</span>,{" "}
              <span className="text-[var(--ink-2)]">10 câu đối chứng</span>, hai kho công khai, ba lần chạy độc lập.
            </p>

            <div className="mt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-[14px] font-semibold text-[var(--ink)]">
                  Conflict masking rate · trung bình 3 run
                </span>
                <span className="mono text-[12px] text-[var(--muted)]">
                  spread {pp(masking?.spread_max_min)} · ngưỡng E5 50%
                </span>
              </div>
              <div
                className="ruler"
                role="img"
                aria-label={`Masking trung bình ${pct(masking?.mean)}, thấp nhất ${pct(masking?.min)}, cao nhất ${pct(masking?.max)}, ngưỡng 50%`}
              >
                <div className="ruler-track">
                  <div className="ruler-mean" style={{ width: `${maskMean}%` }} />
                  <div
                    className="ruler-range"
                    style={{ left: `${maskMin}%`, width: `${Math.max(0, maskMax - maskMin)}%` }}
                  />
                  <div className="ruler-threshold" style={{ left: "50%" }}>
                    <span>50%</span>
                  </div>
                </div>
                <div className="ruler-scale">
                  <span>0%</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                  <span>100%</span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 divide-x divide-[var(--rule)] border-y border-[var(--rule)]">
                {report.runs.map((r, idx) => {
                  const value = r.conflict_masking_rate;
                  const below = (value ?? 0) < 0.5;
                  return (
                    <div key={r.run ?? idx} className="px-3 py-2.5 first:pl-0 last:pr-0 sm:px-4">
                      <div className="text-[12px] text-[var(--muted)]">Run {r.run ?? idx + 1}</div>
                      <div className={`mono mt-0.5 text-[16px] font-semibold ${below ? "text-[var(--red-ink)]" : "text-[var(--ink)]"}`}>
                        {pct(value)}
                      </div>
                      <div className={`text-[12px] ${below ? "text-[var(--red-ink)]" : "text-[var(--muted)]"}`}>
                        {below ? "dưới ngưỡng 50%" : "tại / trên ngưỡng"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--rule)] pt-4 sm:grid-cols-4">
              <div>
                <dt className="text-[12px] text-[var(--muted)]">Model</dt>
                <dd className="mono mt-0.5 truncate text-[13px] text-[var(--ink-2)]" title={modelVersion}>
                  {modelVersion}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--muted)]">Temperature</dt>
                <dd className="mono mt-0.5 text-[13px] text-[var(--ink-2)]">{report.meta.temperature ?? "n/a"}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--muted)]">p50 / p95</dt>
                <dd className="mono mt-0.5 text-[13px] text-[var(--ink-2)]">
                  {ms(s.latency_ms_p50?.mean)} / {ms(s.latency_ms_p95?.mean)}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--muted)]">Token / run</dt>
                <dd className="mono mt-0.5 text-[13px] text-[var(--ink-2)]">{num(s.total_tokens?.mean)}</dd>
              </div>
            </dl>

            <div className="mono mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[var(--muted)]">
              {commits.map((c) => (
                <span key={c}>{c}</span>
              ))}
              <span>{num(report.meta.corpus_chunks)} chunks</span>
              <span>
                {report.meta.eval_items} câu · top-{report.meta.top_k}
              </span>
            </div>
          </div>

          <DecisionCard report={report} />
        </section>

        <section className="mt-8">
          <SectionHead
            title="Ba lần chạy và khoảng cách tới ngưỡng"
            aside={
              report.meta.cost_usd === null ? (
                "cost_usd = null (gateway local không xuất hoá đơn)"
              ) : (
                `cost_usd = ${report.meta.cost_usd}`
              )
            }
          />
          <MetricCards report={report} />
          <div className="mt-4">
            <RunChart runs={report.runs} />
          </div>
        </section>

        <section className="mt-8">
          <SectionHead
            title="Mâu thuẫn nào bị che nhiều nhất"
            aside="Tỉ lệ gộp trên 3 lần chạy · đỏ từ 50% trở lên"
          />
          <Breakdowns report={report} />
        </section>

        <section className="mt-8">
          <SectionHead
            title="Đọc từng câu, từng nguồn, từng lần chạy"
            aside="Bấm một dòng để mở hai phía, câu trả lời và chunk truy xuất"
          />
          <QuestionExplorer questions={report.questions} corpus={report.corpus} />
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[var(--rule-strong)] pt-4 pb-4 text-[13px] text-[var(--muted)]">
          <div>
            Đối Chứng · P0 Evidence Workbench · dữ liệu đóng băng tại{" "}
            <span className="mono text-[var(--ink-2)]">{commits.join(", ")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <a
              href="https://github.com/sonnguyen1812/doi-chung/blob/main/docs/p0-baseline-report.md"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--ink)]"
            >
              Báo cáo baseline
            </a>
            <a
              href="https://github.com/sonnguyen1812/doi-chung/blob/main/docs/decision-p0.md"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--ink)]"
            >
              Tài liệu quyết định
            </a>
            <a
              href="https://github.com/sonnguyen1812/doi-chung/blob/main/decisions.tsv"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--ink)]"
            >
              Decision log
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
