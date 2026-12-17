"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Braces,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Database,
  GitBranch,
  Github,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Terminal,
  XCircle,
} from "lucide-react";
import type { ReportOverview } from "@/lib/types";
import { ms, num, pct, pp } from "@/lib/format";
import { Pill, cn } from "./ui";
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
  const icon =
    status === "pass" ? (
      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
    ) : status === "fail" ? (
      <XCircle className="h-4 w-4 text-rose-400" />
    ) : status === "warn" ? (
      <CircleAlert className="h-4 w-4 text-amber-400" />
    ) : (
      <Clock3 className="h-4 w-4 text-zinc-500" />
    );
  const codeTone =
    status === "pass"
      ? "text-emerald-300 border-emerald-400/25 bg-emerald-400/8"
      : status === "fail"
        ? "text-rose-300 border-rose-400/25 bg-rose-400/8"
        : status === "warn"
          ? "text-amber-300 border-amber-400/25 bg-amber-400/8"
          : "text-zinc-400 border-zinc-700 bg-zinc-900";
  return (
    <div className="flex items-start gap-3 border-b border-zinc-800/70 py-2.5 last:border-0">
      <span className={cn("mono mt-0.5 rounded border px-1.5 py-0.5 text-[10px]", codeTone)}>{code}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-sm text-zinc-200">
          {icon}
          <span>{label}</span>
        </div>
        <div className="mono mt-0.5 text-[11px] text-zinc-500">{detail}</div>
      </div>
    </div>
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

  return (
    <div className="panel relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-amber-400/10 blur-3xl" />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
            Cổng P0
          </div>
          {report.name === "official" && report.meta ? (
            <Pill tone="sky">đã chấm lại sau audit</Pill>
          ) : isLegacy ? (
            <Pill tone="neutral">bản lịch sử</Pill>
          ) : (
            <Pill tone="emerald">clean clone</Pill>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-2xl font-semibold tracking-tight text-zinc-100">Chưa đi tiếp P1</span>
          <span className="text-sm text-zinc-400">· chưa thu hẹp phạm vi</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          E2 trượt vì spread{" "}
          <span className="mono text-rose-300">{pp(masking?.spread_max_min)}</span> lớn hơn ngưỡng 3 pp. E5{" "}
          {e5Stable ? "đạt" : "sát ngưỡng"} với masking trung bình{" "}
          <span className="mono text-amber-300">{pct(masking?.mean)}</span>, thấp nhất{" "}
          <span className="mono text-rose-300">{pct(masking?.min)}</span> ở một lần chạy.
        </p>

        <div className="mt-4">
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
        </div>

        <div className="mt-4 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3 text-xs leading-relaxed text-zinc-400">
          Trước P1: mở rộng bộ câu lên tối thiểu 100 câu, lặp mẫu majority vote hoặc backend tất định, khóa rubric rồi chạy lại E2/E5.
        </div>
      </div>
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
    <header className="sticky top-0 z-30 border-b border-zinc-800/70 bg-[#08090b]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg border border-amber-400/35 bg-amber-400/10">
            <Braces className="h-4 w-4 text-amber-300" />
          </div>
          <div>
            <div className="text-[13px] font-semibold uppercase tracking-[0.22em] text-zinc-100">Đối Chứng</div>
            <div className="text-[11px] text-zinc-500">Evidence Workbench · P0</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap rounded-lg border border-zinc-800 bg-zinc-900/60 p-0.5" role="tablist" aria-label="Chọn báo cáo">
            {reports.map((r) => (
              <button
                key={r.key}
                type="button"
                role="tab"
                aria-selected={active === r.key}
                onClick={() => onSelect(r.key)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-xs transition-colors",
                  active === r.key
                    ? "bg-zinc-800 text-zinc-100 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-300",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          {isFetching ? <Loader2 className="h-4 w-4 animate-spin text-zinc-500" aria-label="Đang tải" /> : null}
          <a
            href="https://github.com/sonnguyen1812/doi-chung"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 text-xs text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            <Github className="h-3.5 w-3.5" />
            GitHub
            <ArrowUpRight className="h-3 w-3 text-zinc-500" />
          </a>
        </div>
      </div>
    </header>
  );
}

function SectionHead({
  index,
  kicker,
  title,
  aside,
}: {
  index: string;
  kicker: string;
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
          <span className="mono text-amber-400">{index}</span>
          <span className="h-px w-6 bg-zinc-700" />
          {kicker}
        </div>
        <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-zinc-100 sm:text-2xl">{title}</h2>
      </div>
      {aside ? <div className="text-xs text-zinc-500">{aside}</div> : null}
    </div>
  );
}

export function Dashboard({ initialReport = "official" }: { initialReport?: string }) {
  const [reportKey, setReportKey] = useState(initialReport);
  const query = useQuery({
    queryKey: ["report", reportKey],
    queryFn: () => fetchReport(reportKey),
    placeholderData: (previous) => previous,
  });

  useEffect(() => {
    document.documentElement.dataset.report = reportKey;
  }, [reportKey]);

  if (query.isError) {
    return (
      <main className="grid min-h-screen place-items-center px-6">
        <div className="panel max-w-lg p-6">
          <div className="flex items-center gap-2 text-rose-300">
            <Terminal className="h-4 w-4" />
            <span className="text-sm font-medium">Không gọi được API Rust</span>
          </div>
          <h1 className="mt-2 text-xl font-semibold tracking-tight text-zinc-100">Actix server chưa chạy hoặc thiếu dữ liệu</h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            {(query.error as Error).message}. Chạy <span className="mono text-zinc-200">cargo run --release</span> trong{" "}
            <span className="mono text-zinc-200">server/</span> rồi mở lại trang tại{" "}
            <span className="mono text-zinc-200">http://127.0.0.1:8080</span>.
          </p>
          <button
            type="button"
            onClick={() => query.refetch()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 hover:bg-zinc-700"
          >
            <RefreshCw className="h-4 w-4" />
            Thử lại
          </button>
        </div>
      </main>
    );
  }

  if (!query.data) {
    return (
      <main className="mx-auto max-w-[1360px] px-5 py-10 sm:px-8">
        <div className="panel flex items-center gap-3 p-6 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
          Đang tải dữ liệu baseline P0 từ Actix API...
        </div>
      </main>
    );
  }

  const report = query.data;
  const s = report.summary;
  const masking = s.conflict_masking_rate;
  const modelVersion = report.meta.model_versions?.[0] ?? "unknown";
  const commits = Array.from(new Set(report.corpus.map((c) => `${c.repo_id}@${c.commit_sha.slice(0, 7)}`)));

  return (
    <div className="min-h-screen">
      <Header report={report} active={reportKey} onSelect={setReportKey} isFetching={query.isFetching} />

      <main className="mx-auto max-w-[1360px] px-5 pb-20 pt-8 sm:px-8">
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.85fr)]">
          <div className="enter">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="amber">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                P0 · BASELINE RAG THƯỜNG
              </Pill>
              <Pill tone="neutral">3 runs · {report.meta.eval_items} câu · top-{report.meta.top_k}</Pill>
              <Pill tone="neutral">
                <Database className="h-3 w-3" />
                {num(report.meta.corpus_chunks)} chunks
              </Pill>
            </div>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-[1.06] tracking-tight text-zinc-50 sm:text-5xl xl:text-[3.65rem]">
              RAG thường che{" "}
              <span className="text-rose-400">{pct(masking?.mean)}</span>{" "}
              mâu thuẫn.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-400">
              Đối Chứng đo phần mà câu trả lời RAG thông thường trộn mất khi tài liệu, docstring và ticket nói khác nhau.{" "}
              <span className="text-zinc-200">30 câu gài mâu thuẫn</span>,{" "}
              <span className="text-zinc-200">10 câu đối chứng</span>, hai kho công khai, ba lần chạy độc lập.
            </p>

            <div className="mt-6 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-3 border-t border-zinc-800/80 pt-5 sm:grid-cols-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-600">Model</div>
                <div className="mono mt-1 truncate text-xs text-zinc-300" title={modelVersion}>{modelVersion}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-600">Temperature</div>
                <div className="mono mt-1 text-xs text-zinc-300">{report.meta.temperature ?? "n/a"}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-600">p50 / p95</div>
                <div className="mono mt-1 text-xs text-zinc-300">
                  {ms(s.latency_ms_p50?.mean)} / {ms(s.latency_ms_p95?.mean)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-600">Token / run</div>
                <div className="mono mt-1 text-xs text-zinc-300">{num(s.total_tokens?.mean)}</div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <GitBranch className="h-3.5 w-3.5 text-zinc-600" />
                {commits.join(" · ")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5 text-zinc-600" />
                spread {pp(masking?.spread_max_min)}
              </span>
            </div>
          </div>

          <div className="enter enter-delay-1">
            <DecisionCard report={report} />
          </div>
        </section>

        <section className="mt-12 enter enter-delay-2">
          <SectionHead
            index="01"
            kicker="Tổng quan"
            title="Ba lần chạy và khoảng cách tới ngưỡng"
            aside={
              report.meta.cost_usd === null ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-3.5 w-3.5" />
                  cost_usd = null (gateway local không xuất hoá đơn)
                </span>
              ) : null
            }
          />
          <MetricCards report={report} />
          <div className="mt-4">
            <RunChart runs={report.runs} />
          </div>
        </section>

        <section className="mt-12">
          <SectionHead
            index="02"
            kicker="Phân rã"
            title="Mâu thuẫn nào bị che nhiều nhất"
            aside="Tỉ lệ gộp trên 3 lần chạy · màu đỏ từ 50% trở lên"
          />
          <Breakdowns report={report} />
        </section>

        <section className="mt-12">
          <SectionHead
            index="03"
            kicker="Bằng chứng"
            title="Đọc từng câu, từng nguồn, từng lần chạy"
            aside="Bấm một dòng để mở hai phía mâu thuẫn, câu trả lời và chunk truy xuất"
          />
          <QuestionExplorer questions={report.questions} corpus={report.corpus} />
        </section>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-5 text-xs text-zinc-500">
          <div>
            Đối Chứng · P0 Evidence Workbench · dữ liệu đóng băng tại{" "}
            <span className="mono text-zinc-400">{commits.join(", ")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://github.com/sonnguyen1812/doi-chung/blob/main/docs/p0-baseline-report.md"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-300"
            >
              Báo cáo baseline
            </a>
            <a
              href="https://github.com/sonnguyen1812/doi-chung/blob/main/docs/decision-p0.md"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-300"
            >
              Tài liệu quyết định
            </a>
            <a
              href="https://github.com/sonnguyen1812/doi-chung/blob/main/decisions.tsv"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-300"
            >
              Decision log
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
