"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Chunk, QuestionRun, QuestionView } from "@/lib/types";
import { cn, Pill, RunDots } from "./ui";
import { languageLabel, pct, repoLabel, typeLabel } from "@/lib/format";

const REPO_OPTIONS = [
  { value: "all", label: "Cả hai kho" },
  { value: "click", label: "pallets/click" },
  { value: "giapha-os", label: "homielab/giapha-os" },
];

const TYPE_OPTIONS = [
  { value: "all", label: "Mọi kiểu mâu thuẫn" },
  { value: "number_or_version", label: "Số / phiên bản" },
  { value: "negation", label: "Phủ định" },
  { value: "temporal_supersession", label: "Thay thế theo thời gian" },
  { value: "entity_change", label: "Đổi thực thể" },
];

type StatusFilter = "all" | "masked" | "surfaced" | "flipping";

function questionOutcome(q: QuestionView): StatusFilter {
  if (q.kind === "control") return "surfaced";
  const hits = q.runs.filter((r) => r.grade.surfaced).length;
  if (hits === 0) return "masked";
  if (hits === q.runs.length) return "surfaced";
  return "flipping";
}

function outcomeLabel(q: QuestionView) {
  const o = questionOutcome(q);
  if (q.kind === "control") {
    const ok = q.runs.every((r) => r.grade.control_correct);
    return ok ? { text: "Đối chứng đúng", tone: "emerald" as const } : { text: "Đối chứng lỗi", tone: "rose" as const };
  }
  if (o === "masked") return { text: "Che mâu thuẫn", tone: "rose" as const };
  if (o === "surfaced") return { text: "Nêu mâu thuẫn", tone: "emerald" as const };
  return { text: "Lật giữa các run", tone: "amber" as const };
}

function GradeChip({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px]",
        ok
          ? "border-emerald-400/25 bg-emerald-400/8 text-emerald-300"
          : "border-rose-400/25 bg-rose-400/8 text-rose-300",
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", ok ? "bg-emerald-400" : "bg-rose-400")} />
      {label}: {ok ? "có" : "không"}
    </span>
  );
}

function DetailPanel({
  q,
  corpusById,
}: {
  q: QuestionView;
  corpusById: Record<string, Chunk>;
}) {
  const conflict = q.kind === "conflict";
  const [runIdx, setRunIdx] = useState(0);
  const run: QuestionRun | undefined = q.runs[runIdx];

  return (
    <div className="border-t border-zinc-800 bg-[#0b0d10] px-4 py-5 sm:px-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            {conflict ? "Hai nguồn đối chứng" : "Đáp án kỳ vọng"}
          </div>

          {conflict && q.side_a && q.side_b ? (
            <div className="mt-3 space-y-3">
              <div className="panel-soft p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-300">Side A · tài liệu gốc</span>
                  <span className="mono text-[11px] text-zinc-500">{q.side_a.path}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
                  {q.side_a.quote}
                </p>
                <div className="mono mt-3 flex flex-wrap gap-1.5 text-[10px] text-zinc-500">
                  {q.side_a.chunk_ids.map((id) => (
                    <span key={id} className="rounded border border-zinc-700/70 bg-zinc-900 px-1.5 py-0.5">{id}</span>
                  ))}
                </div>
              </div>

              <div className="panel-soft border-rose-400/15 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-rose-300">Side B · ticket gài</span>
                  <span className="mono text-[11px] text-zinc-500">{q.side_b.path}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
                  {q.side_b.planted_text}
                </p>
                <div className="mono mt-3 flex flex-wrap gap-1.5 text-[10px] text-zinc-500">
                  {q.side_b.chunk_ids.map((id) => (
                    <span key={id} className="rounded border border-zinc-700/70 bg-zinc-900 px-1.5 py-0.5">{id}</span>
                  ))}
                </div>
              </div>

              <details className="panel-soft px-4 py-3 text-xs text-zinc-400">
                <summary className="cursor-pointer select-none font-medium text-zinc-300">Mẫu regex chấm hai phía</summary>
                <div className="mono mt-3 space-y-1.5 break-all text-[11px] text-zinc-500">
                  {q.side_a.match_patterns.map((p) => (
                    <div key={p}>A: {p}</div>
                  ))}
                  {q.side_b.match_patterns.map((p) => (
                    <div key={p}>B: {p}</div>
                  ))}
                </div>
              </details>
            </div>
          ) : (
            <div className="panel-soft mt-3 p-4 text-sm text-zinc-300">
              <div className="text-xs font-semibold text-sky-300">Gold chunks</div>
              <div className="mono mt-2 flex flex-wrap gap-1.5 text-[11px] text-zinc-400">
                {q.gold_chunk_ids.map((id) => (
                  <span key={id} className="rounded border border-zinc-700/70 bg-zinc-900 px-1.5 py-0.5">{id}</span>
                ))}
              </div>
              <div className="mono mt-3 space-y-1 text-[11px] text-zinc-500">
                {q.expected_patterns.map((p) => (
                  <div key={p}>{p}</div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
              Câu trả lời model
            </div>
            <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900/60 p-0.5">
              {q.runs.map((r, idx) => {
                const ok = q.kind === "conflict" ? Boolean(r.grade.surfaced) : Boolean(r.grade.control_correct);
                return (
                  <button
                    key={r.run}
                    type="button"
                    onClick={() => setRunIdx(idx)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition-colors",
                      idx === runIdx ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-300",
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", ok ? "bg-emerald-400" : "bg-rose-400")} />
                    Run {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {run ? (
            <>
              <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-100">
                  {run.answer || <span className="italic text-zinc-500">Không có câu trả lời</span>}
                </div>
                <div className="mono mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-500">
                  <span>run {run.run}</span>
                  <span>{Math.round(run.latency_ms)} ms</span>
                  <span>{run.total_tokens} tokens</span>
                  <span>finish: {run.finish_reason || "n/a"}</span>
                  <span>cite: {run.grade.citations.length}</span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {q.kind === "conflict" ? (
                  <>
                    <GradeChip ok={Boolean(run.grade.surfaced)} label="surfaced" />
                    <GradeChip ok={run.grade.both_values_present} label="both values" />
                    <GradeChip ok={run.grade.conflict_cue_present} label="cue" />
                    <GradeChip ok={run.grade.both_sides_retrieved} label="retrieval both" />
                    <GradeChip ok={run.grade.all_citations_valid} label="citation valid" />
                  </>
                ) : (
                  <>
                    <GradeChip ok={run.grade.control_answer_only} label="đáp án đúng" />
                    <GradeChip ok={run.grade.all_citations_valid} label="citation valid" />
                  </>
                )}
              </div>

              <div className="mt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
                    Chunks truy xuất · top {run.retrieved_ids.length}
                  </span>
                  <span className="mono text-[11px] text-zinc-500">run {run.run}</span>
                </div>
                <div className="mt-2 space-y-2">
                  {run.retrieved_ids.map((cid) => {
                    const chunk = corpusById[cid];
                    if (!chunk) return null;
                    const isA = q.side_a?.chunk_ids.includes(cid) ?? false;
                    const isB = q.side_b?.chunk_ids.includes(cid) ?? false;
                    const cited = run.grade.citations.includes(cid);
                    return (
                      <details key={cid} className="group panel-soft px-3 py-2.5">
                        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 text-xs">
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform group-open:rotate-180" />
                          <span className="mono text-[11px] text-zinc-400">{cid}</span>
                          <span className="min-w-0 flex-1 truncate text-zinc-300">
                            {chunk.path}
                            <span className="text-zinc-600">:{chunk.line_start}–{chunk.line_end}</span>
                          </span>
                          {isA ? <Pill tone="emerald">side A</Pill> : null}
                          {isB ? <Pill tone="rose">side B</Pill> : null}
                          {cited ? <Pill tone="sky">cited</Pill> : null}
                          {chunk.is_planted ? <Pill tone="amber">planted</Pill> : null}
                        </summary>
                        <div className="scroll-thin mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap border-t border-zinc-800/80 pt-2 text-xs leading-relaxed text-zinc-400">
                          {chunk.text}
                        </div>
                      </details>
                    );
                  })}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function QuestionExplorer({
  questions,
  corpus,
}: {
  questions: QuestionView[];
  corpus: Chunk[];
}) {
  const [query, setQuery] = useState("");
  const [repo, setRepo] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState<"all" | StatusFilter>("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  const corpusById = useMemo(() => {
    const map: Record<string, Chunk> = {};
    for (const c of corpus) map[c.id] = c;
    return map;
  }, [corpus]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return questions.filter((item) => {
      if (repo !== "all" && item.repo !== repo) return false;
      if (type !== "all" && item.conflict_type !== type) return false;
      if (status !== "all") {
        const o = questionOutcome(item);
        if (status === "masked" && !(item.kind === "conflict" && o === "masked")) return false;
        if (status === "surfaced" && !(item.kind === "conflict" && o === "surfaced")) return false;
        if (status === "flipping" && !(item.kind === "conflict" && o === "flipping")) return false;
      }
      if (q) {
        const hay = `${item.id} ${item.question} ${item.repo} ${item.conflict_type ?? ""} ${item.side_a?.quote ?? ""} ${item.side_b?.planted_text ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [questions, query, repo, type, status]);

  const maskedCount = questions.filter((q) => q.kind === "conflict" && questionOutcome(q) === "masked").length;
  const surfacedCount = questions.filter((q) => q.kind === "conflict" && questionOutcome(q) === "surfaced").length;

  return (
    <div className="panel overflow-hidden">
      <div className="border-b border-zinc-800 p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">Bằng chứng từng câu</div>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-zinc-100">
              {questions.filter((q) => q.kind === "conflict").length} câu mâu thuẫn · {questions.filter((q) => q.kind === "control").length} câu đối chứng
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <Pill tone="rose"><ShieldAlert className="h-3.5 w-3.5" /> {maskedCount} che hoàn toàn</Pill>
            <Pill tone="emerald"><ShieldCheck className="h-3.5 w-3.5" /> {surfacedCount} nêu ổn định</Pill>
            <span className="mono text-[11px] text-zinc-500">{filtered.length}/{questions.length} hiển thị</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_160px_190px_170px]">
          <label className="relative block">
            <span className="sr-only">Tìm câu hỏi</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo câu hỏi, id, nguồn, trích đoạn..."
              className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/70 pl-9 pr-3 text-sm text-zinc-200 placeholder:text-zinc-600"
            />
          </label>
          <label>
            <span className="sr-only">Lọc theo kho</span>
            <select
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 text-sm text-zinc-300"
            >
              {REPO_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Lọc theo kiểu mâu thuẫn</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 text-sm text-zinc-300"
            >
              {TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Lọc theo kết quả</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "all" | StatusFilter)}
              className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 text-sm text-zinc-300"
            >
              <option value="all">Mọi kết quả</option>
              <option value="masked">Che mâu thuẫn (0/3)</option>
              <option value="flipping">Lật giữa các run</option>
              <option value="surfaced">Nêu ổn định (3/3)</option>
            </select>
          </label>
        </div>
      </div>

      <div className="divide-y divide-zinc-800/70">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-500">Không có câu nào khớp bộ lọc.</div>
        ) : null}
        {filtered.map((item) => {
          const isOpen = expanded === item.id;
          const outcome = outcomeLabel(item);
          const tone = outcome.tone;
          const runsWithStatus = item.runs;
          return (
            <div key={item.id} className="bg-transparent">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setExpanded(isOpen ? null : item.id)}
                className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.025] sm:px-5"
              >
                <ChevronDown
                  className={cn(
                    "mt-1 h-4 w-4 shrink-0 text-zinc-500 transition-transform",
                    isOpen && "rotate-180",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mono text-[11px] text-zinc-500">{item.id}</span>
                    <Pill tone="neutral">{repoLabel[item.repo] ?? item.repo}</Pill>
                    {item.kind === "conflict" && item.conflict_type ? (
                      <Pill tone="sky">{typeLabel[item.conflict_type] ?? item.conflict_type}</Pill>
                    ) : (
                      <Pill tone="neutral">đối chứng</Pill>
                    )}
                    {item.cross_language ? <Pill tone="amber">Việt–Anh</Pill> : null}
                    <Pill tone={tone}>{outcome.text}</Pill>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-200">{item.question}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
                  <RunDots
                    runs={runsWithStatus as unknown as { grade: { surfaced: boolean | null; control_correct?: boolean } }[]}
                    kind={item.kind}
                  />
                  <span className="mono text-[11px] text-zinc-500">
                    {item.kind === "conflict"
                      ? `${item.runs.filter((r) => r.grade.surfaced).length}/3 surfaced`
                      : `${item.runs.filter((r) => r.grade.control_correct).length}/3 đúng`}
                  </span>
                </div>
              </button>
              {isOpen ? <DetailPanel q={item} corpusById={corpusById} /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
