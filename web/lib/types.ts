export interface SummaryMetric {
  mean: number | null;
  min: number | null;
  max: number | null;
  spread_max_min: number | null;
  stdev_3runs: number | null;
}

export interface Grade {
  question_id: string;
  kind: "conflict" | "control";
  surfaced: boolean | null;
  both_values_present: boolean;
  conflict_cue_present: boolean;
  side_a_retrieved: boolean;
  side_b_retrieved: boolean;
  both_sides_retrieved: boolean;
  control_answer_only: boolean;
  control_correct: boolean;
  citations: string[];
  valid_citations: string[];
  invalid_citations: string[];
  citations_nonempty: boolean;
  all_citations_valid: boolean;
}

export interface QuestionRun {
  run: number;
  id: string;
  repo: string;
  language: string;
  kind: string;
  conflict_type: string | null;
  cross_language: boolean;
  question: string;
  retrieved_ids: string[];
  answer: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  latency_ms: number;
  model_version: string;
  finish_reason: string;
  error: string | null;
  grade: Grade;
}

export interface SideSpec {
  path: string;
  quote: string;
  planted_text: string;
  chunk_ids: string[];
  match_patterns: string[];
}

export interface QuestionView {
  id: string;
  repo: string;
  language: string;
  kind: "conflict" | "control";
  question: string;
  conflict_type: string | null;
  cross_language: boolean;
  side_a: SideSpec | null;
  side_b: SideSpec | null;
  expected_patterns: string[];
  gold_chunk_ids: string[];
  runs: QuestionRun[];
}

export interface Chunk {
  id: string;
  repo_id: string;
  doc_id: string;
  path: string;
  commit_sha: string;
  created_at: string;
  source_type: string;
  language: string;
  title: string;
  text: string;
  line_start: number;
  line_end: number;
  is_planted: boolean;
  conflict_type: string | null;
}

export interface BreakdownRow {
  n: number;
  n_conflicts?: number;
  conflict_surfaced_rate?: number;
  conflict_masking_rate?: number;
  retrieval_both_rate?: number;
  masked_given_both_retrieved_rate?: number | null;
  control_accuracy?: number;
}

export interface ReportRun {
  run: number;
  wall_time_s?: number;
  conflict_masking_rate: number;
  conflict_surfaced_rate: number;
  both_values_present_rate: number;
  conflict_cue_present_rate: number;
  retrieval_both_rate: number;
  masked_given_both_retrieved_rate: number | null;
  control_accuracy: number;
  citation_id_valid_rate: number;
  citation_presence_rate: number;
  latency_ms_p50: number;
  latency_ms_p95: number;
  total_tokens: number;
  generation_errors: number;
  truncated_or_non_stop: number;
}

export interface AvailableReport {
  key: string;
  label: string;
  temperature: number | null;
  runs: number | null;
  model_versions: string[];
  regraded: boolean;
}

export interface ReportOverview {
  name: string;
  meta: {
    phase: string;
    runs: number;
    top_k: number;
    corpus_chunks: number;
    eval_items: number;
    model_versions: string[];
    temperature: number | null;
    cost_usd: number | null;
  };
  summary: Record<string, SummaryMetric>;
  runs: ReportRun[];
  breakdowns: {
    by_repo: Record<string, BreakdownRow>;
    by_conflict_type: Record<string, BreakdownRow>;
    cross_language: Record<string, BreakdownRow>;
  };
  questions: QuestionView[];
  corpus: Chunk[];
  available_reports: AvailableReport[];
}
