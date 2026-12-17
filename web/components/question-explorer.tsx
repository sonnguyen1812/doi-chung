"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import type { Chunk, QuestionRun, QuestionView } from "@/lib/types";
import { Badge, RunStrip, cn, type Tone } from "./ui";
import { repoLabel, typeLabel } from "@/lib/format";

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

function outcomeLabel(q: QuestionView): { text: string; tone: Tone } {
  const o = questionOutcome(q);
  if (q.kind === "control") {
    const ok = q.runs.every((r) => r.grade.control_correct);
    return ok ? { text: "Đối chứng đúng", tone: "green" } : { text: "Đối chứng lỗi", tone: "red" };
  }
  if (o === "masked") return { text: "Che mâu thuẫn", tone: "red" };
  if (o === "surfaced") return { text: "Nêu mâu thuẫn", tone: "green" };
  return { text: "Lật giữa các run", tone: "amber" };
}

function GradeChip({ ok, label }: { ok: boolean; label: string }) {
  return (
    <Badge tone={ok ? "green" : "red"}>
      <span className={cn("h-1.5 w-1.5", ok ? "bg-[var(--green)]" : "bg-[var(--red)]")} />
      {label}: {ok ? "có" : "không"}
    </Badge>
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
    <div className="detail-band px-4 py-5 sm:px-6 sm:py-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div>
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink)]">
            <span className="h-2.5 w-2.5 bg-[var(--ink)]" />
            {conflict ? "Hai nguồn đối chứng" : "Đáp án kỳ vọng"}
          </div>

          {conflict && q.side_a && q.side_b ? (
            <div className="mt-3 divide-y divide-[var(--rule)]">
              <div className="pb-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--green-ink)]">
                    <span className="h-2 w-2 bg-[var(--green)]" />
                    Side A · tài liệu gốc
                  </span>
                  <span className="mono break-all text-[12px] text-[var(--muted)]">{q.side_a.path}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-[14px] leading-[1.55] text-[var(--ink-2)]">
                  {q.side_a.quote}
                </p>
                <div className="mono mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-[var(--muted)]">
                  {q.side_a.chunk_ids.map((id) => (
                    <span key={id}>{id}</span>
                  ))}
                </div>
              </div>

              <div className="py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--red-ink)]">
                    <span className="h-2 w-2 bg-[var(--red)]" />
                    Side B · ticket gài
                  </span>
                  <span className="mono break-all text-[12px] text-[var(--muted)]">{q.side_b.path}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-[14px] leading-[1.55] text-[var(--ink-2)]">
                  {q.side_b.planted_text}
                </p>
                <div className="mono mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-[var(--muted)]">
                  {q.side_b.chunk_ids.map((id) => (
                    <span key={id}>{id}</span>
                  ))}
                </div>
              </div>

              <details className="py-3 text-[13px]">
                <summary className="py-1 font-medium text-[var(--ink-2)]">Mẫu regex chấm hai phía</summary>
                <div className="mono mt-2 space-y-1.5 break-all text-[12px] text-[var(--muted)]">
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
            <div className="mt-3">
              <div className="text-[13px] font-semibold text-[var(--blue-deep)]">Gold chunks</div>
              <div className="mono mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-[var(--ink-2)]">
                {q.gold_chunk_ids.map((id) => (
                  <span key={id}>{id}</span>
                ))}
              </div>
              <div className="mono mt-3 space-y-1 text-[12px] text-[var(--muted)]">
                {q.expected_patterns.map((p) => (
                  <div key={p}>{p}</div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink)]">
              <span className="h-2.5 w-2.5 bg-[var(--blue)]" />
              Câu trả lời model
            </div>
            <div className="inline-flex border border-[var(--rule-strong)] bg-[var(--surface)] p-0.5">
              {q.runs.map((r, idx) => {
                const ok = q.kind === "conflict" ? Boolean(r.grade.surfaced) : Boolean(r.grade.control_correct);
                return (
                  <button
                    key={r.run}
                    type="button"
                    aria-pressed={idx === runIdx}
                    onClick={() => setRunIdx(idx)}
                    className="run-tab inline-flex items-center gap-1.5"
                  >
                    <span className={cn("h-1.5 w-1.5", ok ? "bg-[var(--green)]" : "bg-[var(--red)]")} />
                    Run {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {run ? (
            <>
              <div className="mt-3 border-t border-[var(--ink)] pb-3 pt-3">
                <div className="whitespace-pre-wrap text-[15px] leading-[1.6] text-[var(--ink)]">
                  {run.answer || <span className="italic text-[var(--muted)]">Không có câu trả lời</span>}
                </div>
                <div className="mono mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-[var(--rule)] pt-2 text-[12px] text-[var(--muted)]">
                  <span>run {run.run}</span>
                  <span>{Math.round(run.latency_ms)} ms</span>
                  <span>{run.total_tokens} tokens</span>
                  <span>finish: {run.finish_reason || "n/a"}</span>
                  <span>cite: {run.grade.citations.length}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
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
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] font-semibold text-[var(--ink-2)]">
                    Chunks truy xuất · top {run.retrieved_ids.length}
                  </span>
                  <span className="mono text-[12px] text-[var(--muted)]">run {run.run}</span>
                </div>
                <div className="mt-2">
                  {run.retrieved_ids.map((cid) => {
                    const chunk = corpusById[cid];
                    if (!chunk) return null;
                    const isA = q.side_a?.chunk_ids.includes(cid) ?? false;
                    const isB = q.side_b?.chunk_ids.includes(cid) ?? false;
                    const cited = run.grade.citations.includes(cid);
                    return (
                      <details key={cid} className="group border-t border-[var(--rule)] last:border-b">
                        <summary className="chunk-summary">
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                          <span className="mono text-[12px] text-[var(--ink-2)]">{cid}</span>
                          <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--ink-2)]">
                            {chunk.path}
                            <span className="text-[var(--muted)]">:{chunk.line_start}–{chunk.line_end}</span>
                          </span>
                          {isA ? <Badge tone="green">side A</Badge> : null}
                          {isB ? <Badge tone="red">side B</Badge> : null}
                          {cited ? <Badge tone="blue">cited</Badge> : null}
                          {chunk.is_planted ? <Badge tone="amber">planted</Badge> : null}
                        </summary>
                        <div className="scroll-thin mono mt-1 max-h-56 overflow-y-auto whitespace-pre-wrap border-t border-[var(--rule)] pb-2 pt-2 text-[12px] leading-[1.55] text-[var(--ink-2)]">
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
        const hay =
          `${item.id} ${item.question} ${item.repo} ${item.conflict_type ?? ""} ${item.side_a?.quote ?? ""} ${item.side_b?.planted_text ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [questions, query, repo, type, status]);

  const maskedCount = questions.filter((q) => q.kind === "conflict" && questionOutcome(q) === "masked").length;
  const surfacedCount = questions.filter((q) => q.kind === "conflict" && questionOutcome(q) === "surfaced").length;
  const conflictCount = questions.filter((q) => q.kind === "conflict").length;
  const controlCount = questions.filter((q) => q.kind === "control").length;

  const resetFilters = () => {
    setQuery("");
    setRepo("all");
    setType("all");
    setStatus("all");
  };

  return (
    <div className="sheet overflow-hidden">
      <div className="border-b border-[var(--rule)] p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2">
          <p className="text-[15px] font-semibold text-[var(--ink)]">
            {conflictCount} câu mâu thuẫn · {controlCount} câu đối chứng
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[var(--ink-2)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[var(--red)]" />
              {maskedCount} che hoàn toàn
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[var(--green)]" />
              {surfacedCount} nêu ổn định
            </span>
            <span className="mono text-[12px] text-[var(--muted)]">
              {filtered.length}/{questions.length} hiển thị
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_180px_220px_190px]">
          <label className="relative block">
            <span className="sr-only">Tìm câu hỏi</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo câu hỏi, id, nguồn, trích đoạn..."
              className="field h-10 w-full pl-9 pr-3 text-[14px]"
            />
          </label>
          <label>
            <span className="sr-only">Lọc theo kho</span>
            <select
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              className="field h-10 w-full px-3 text-[14px]"
            >
              {REPO_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Lọc theo kiểu mâu thuẫn</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="field h-10 w-full px-3 text-[14px]"
            >
              {TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Lọc theo kết quả</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "all" | StatusFilter)}
              className="field h-10 w-full px-3 text-[14px]"
            >
              <option value="all">Mọi kết quả</option>
              <option value="masked">Che mâu thuẫn (0/3)</option>
              <option value="flipping">Lật giữa các run</option>
              <option value="surfaced">Nêu ổn định (3/3)</option>
            </select>
          </label>
        </div>
      </div>

      <div className="divide-y divide-[var(--rule)]">
        {filtered.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-8">
            <p className="text-[14px] text-[var(--ink-2)]">
              Không có câu nào khớp bộ lọc hiện tại. Xoá bộ lọc để xem lại cả 40 câu.
            </p>
            <button type="button" onClick={resetFilters} className="btn-quiet">
              Xoá bộ lọc
            </button>
          </div>
        ) : null}
        {filtered.map((item) => {
          const isOpen = expanded === item.id;
          const outcome = outcomeLabel(item);
          return (
            <div key={item.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setExpanded(isOpen ? null : item.id)}
                className="question-row grid w-full grid-cols-[20px_minmax(0,1fr)_auto] items-start gap-3 px-4 py-3.5 text-left sm:px-5"
              >
                <ChevronDown
                  className={cn(
                    "mt-1 h-4 w-4 shrink-0 text-[var(--muted)] transition-transform",
                    isOpen && "rotate-180",
                  )}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[var(--muted)]">
                    <span className="mono text-[var(--ink-2)]">{item.id}</span>
                    <span>{repoLabel[item.repo] ?? item.repo}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.kind === "conflict" && item.conflict_type
                        ? (typeLabel[item.conflict_type] ?? item.conflict_type)
                        : "đối chứng"}
                    </span>
                    {item.cross_language ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Việt–Anh</span>
                      </>
                    ) : null}
                    <Badge tone={outcome.tone}>{outcome.text}</Badge>
                  </div>
                  <p className="mt-1.5 text-[15px] leading-[1.45] text-[var(--ink)]">{item.question}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
                  <RunStrip runs={item.runs} kind={item.kind} />
                  <span className="mono whitespace-nowrap text-[12px] text-[var(--muted)]">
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
