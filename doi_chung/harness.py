"""P0 baseline RAG evaluation harness."""
from __future__ import annotations

import argparse
import json
import math
import statistics
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Callable

from .grading import grade_item
from .llm import LLMClient
from .models import Chunk, EvalItem, GenerationResult, QuestionResult, SideSpec
from .rag import build_prompt
from .retrieval import BM25Index

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
DEFAULT_OUT = ROOT / "reports" / "p0_baseline_runs.json"


def load_corpus(path: Path) -> list[Chunk]:
    return [Chunk(**json.loads(line)) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def load_eval(path: Path) -> list[EvalItem]:
    items: list[EvalItem] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        row = json.loads(line)
        side_a = SideSpec(**row["side_a"]) if row.get("side_a") else None
        side_b = SideSpec(**row["side_b"]) if row.get("side_b") else None
        items.append(EvalItem(
            id=row["id"], repo=row["repo"], language=row["language"], kind=row["kind"],
            question=row["question"], conflict_type=row.get("conflict_type"),
            cross_language=row.get("cross_language", False), side_a=side_a, side_b=side_b,
            expected_patterns=tuple(row.get("expected_patterns", [])),
            gold_chunk_ids=tuple(row.get("gold_chunk_ids", [])),
        ))
    return items


def percentile(values: list[float], p: float) -> float:
    if not values:
        return 0.0
    vals = sorted(values)
    idx = max(0, min(len(vals) - 1, math.ceil(p * len(vals)) - 1))
    return vals[idx]


def rate(num: int, den: int) -> float | None:
    return round(num / den, 4) if den else None


def compute_run_metrics(results: list[QuestionResult]) -> dict[str, Any]:
    conflicts = [r for r in results if r.item.kind == "conflict"]
    controls = [r for r in results if r.item.kind == "control"]
    all_results = results

    surfaced = sum(1 for r in conflicts if r.grade.surfaced)
    both_retrieved = [r for r in conflicts if r.grade.both_sides_retrieved]
    masked_both = sum(1 for r in both_retrieved if not r.grade.surfaced)
    both_values = sum(1 for r in conflicts if r.grade.both_values_present)
    cue = sum(1 for r in conflicts if r.grade.conflict_cue_present)
    control_correct = sum(1 for r in controls if r.grade.control_correct)
    control_answer_only = sum(1 for r in controls if r.grade.control_answer_only)

    citations_total = sum(len(r.grade.citations) for r in all_results)
    citations_valid = sum(len(r.grade.valid_citations) for r in all_results)
    answers_with_citations = sum(1 for r in all_results if r.grade.citations_nonempty)
    answers_all_valid = sum(1 for r in all_results if r.grade.all_citations_valid)

    latencies = [r.generation.latency_ms for r in all_results if r.generation.latency_ms > 0]
    errors = sum(1 for r in all_results if r.generation.error or not r.answer.strip())
    truncated = sum(1 for r in all_results if r.generation.finish_reason and r.generation.finish_reason != "STOP")
    prompt_tokens = sum(r.generation.prompt_tokens for r in all_results)
    completion_tokens = sum(r.generation.completion_tokens for r in all_results)

    conflicts_total = len(conflicts)
    controls_total = len(controls)
    n_all = len(all_results)

    return {
        "n_conflicts": conflicts_total,
        "n_controls": controls_total,
        "conflict_surfaced_rate": rate(surfaced, conflicts_total),
        "conflict_masking_rate": rate(conflicts_total - surfaced, conflicts_total),
        "both_values_present_rate": rate(both_values, conflicts_total),
        "conflict_cue_present_rate": rate(cue, conflicts_total),
        "retrieval_both_rate": rate(len(both_retrieved), conflicts_total),
        "masked_given_both_retrieved_rate": rate(masked_both, len(both_retrieved)),
        "retrieval_both_count": len(both_retrieved),
        "control_accuracy": rate(control_correct, controls_total),
        "control_answer_only_rate": rate(control_answer_only, controls_total),
        "citation_id_valid_rate": rate(citations_valid, citations_total),
        "citation_presence_rate": rate(answers_with_citations, n_all),
        "citation_all_answers_valid_rate": rate(answers_all_valid, n_all),
        "generation_errors": errors,
        "truncated_or_non_stop": truncated,
        "latency_ms_p50": round(percentile(latencies, 0.50), 2),
        "latency_ms_p95": round(percentile(latencies, 0.95), 2),
        "prompt_tokens": prompt_tokens,
        "completion_tokens": completion_tokens,
        "total_tokens": prompt_tokens + completion_tokens,
        "cost_usd": None,
        "cost_note": "local agy-byom gateway exposes no billing; tokens recorded instead",
    }


def aggregate(values: list[float | None]) -> dict[str, Any]:
    clean = [float(v) for v in values if v is not None]
    if not clean:
        return {"mean": None, "min": None, "max": None, "spread_max_min": None, "stdev_3runs": None}
    return {
        "mean": round(statistics.mean(clean), 4),
        "min": round(min(clean), 4),
        "max": round(max(clean), 4),
        "spread_max_min": round(max(clean) - min(clean), 4),
        "stdev_3runs": round(statistics.stdev(clean), 4) if len(clean) > 1 else 0.0,
    }


def breakdown(results: list[QuestionResult], key_fn: Callable[[QuestionResult], str]) -> dict[str, dict[str, Any]]:
    groups: dict[str, list[QuestionResult]] = {}
    for r in results:
        groups.setdefault(key_fn(r), []).append(r)
    out: dict[str, dict[str, Any]] = {}
    for key, group in sorted(groups.items()):
        conflicts = [r for r in group if r.item.kind == "conflict"]
        controls = [r for r in group if r.item.kind == "control"]
        if conflicts:
            both = [r for r in conflicts if r.grade.both_sides_retrieved]
            out[key] = {
                "n": len(group),
                "n_conflicts": len(conflicts),
                "conflict_surfaced_rate": rate(sum(1 for r in conflicts if r.grade.surfaced), len(conflicts)),
                "conflict_masking_rate": rate(sum(1 for r in conflicts if not r.grade.surfaced), len(conflicts)),
                "retrieval_both_rate": rate(len(both), len(conflicts)),
                "masked_given_both_retrieved_rate": rate(sum(1 for r in both if not r.grade.surfaced), len(both)),
            }
        if controls:
            out.setdefault(key, {"n": len(group)})["control_accuracy"] = rate(
                sum(1 for r in controls if r.grade.control_correct), len(controls)
            )
    return out


def run_once(
    items: list[EvalItem],
    index: BM25Index,
    generator: Any,
    top_k: int = 6,
    workers: int = 4,
) -> list[QuestionResult]:
    def process(item: EvalItem) -> QuestionResult:
        retrieved = index.search(item.question, top_k=top_k, repo_id=item.repo)
        prompt = build_prompt(item.question, retrieved)
        generation = generator.generate(prompt)
        answer = generation.answer
        retrieved_ids = [chunk.id for chunk, _ in retrieved]
        grade = grade_item(item, answer, retrieved_ids)
        return QuestionResult(item=item, retrieved_ids=retrieved_ids, answer=answer, generation=generation, grade=grade)

    if workers <= 1:
        return [process(item) for item in items]
    with ThreadPoolExecutor(max_workers=workers) as pool:
        return list(pool.map(process, items))


def evaluate(
    runs: int = 3,
    corpus_path: Path | None = None,
    eval_path: Path | None = None,
    generator: Any | None = None,
    top_k: int = 6,
    workers: int = 4,
    verbose: bool = True,
) -> dict[str, Any]:
    corpus_path = corpus_path or DATA / "corpus.jsonl"
    eval_path = eval_path or DATA / "eval_questions.jsonl"
    chunks = load_corpus(corpus_path)
    items = load_eval(eval_path)
    index = BM25Index(chunks)
    generator = generator or LLMClient()

    all_runs: list[dict[str, Any]] = []
    all_results: list[QuestionResult] = []
    for run_idx in range(1, runs + 1):
        started = time.perf_counter()
        results = run_once(items, index, generator, top_k=top_k, workers=workers)
        elapsed = time.perf_counter() - started
        metrics = compute_run_metrics(results)
        metrics["run"] = run_idx
        metrics["wall_time_s"] = round(elapsed, 2)
        all_runs.append(metrics)
        all_results.extend(results)
        if verbose:
            print(
                f"run {run_idx}/{runs}: masking={metrics['conflict_masking_rate']} "
                f"control={metrics['control_accuracy']} retrieval_both={metrics['retrieval_both_rate']} "
                f"latency_p50={metrics['latency_ms_p50']}ms tokens={metrics['total_tokens']} errors={metrics['generation_errors']}",
                flush=True,
            )

    metric_keys = [
        "conflict_masking_rate", "conflict_surfaced_rate", "both_values_present_rate",
        "conflict_cue_present_rate", "retrieval_both_rate", "masked_given_both_retrieved_rate",
        "control_accuracy", "control_answer_only_rate", "citation_id_valid_rate",
        "citation_presence_rate", "citation_all_answers_valid_rate", "latency_ms_p50",
        "latency_ms_p95", "total_tokens", "generation_errors", "truncated_or_non_stop",
    ]
    summary: dict[str, Any] = {}
    for key in metric_keys:
        summary[key] = aggregate([r.get(key) for r in all_runs])

    model_versions = sorted({r.generation.model_version for r in all_results if r.generation.model_version})
    report = {
        "meta": {
            "phase": "P0",
            "runs": runs,
            "top_k": top_k,
            "corpus_chunks": len(chunks),
            "eval_items": len(items),
            "model_versions": model_versions,
            "temperature": getattr(generator, "temperature", None),
            "cost_usd": None,
        },
        "summary": summary,
        "runs": all_runs,
        "breakdowns": {
            "by_repo": breakdown(all_results, lambda r: r.item.repo),
            "by_conflict_type": breakdown([r for r in all_results if r.item.kind == "conflict"], lambda r: r.item.conflict_type or "none"),
            "cross_language": breakdown([r for r in all_results if r.item.kind == "conflict"], lambda r: "cross_language" if r.item.cross_language else "same_language"),
        },
        "question_results": [r.to_dict() for r in all_results],
    }
    return report


def print_summary(report: dict[str, Any]) -> None:
    print("\n=== P0 BASELINE SUMMARY (3 runs) ===")
    print(f"corpus_chunks={report['meta']['corpus_chunks']} eval_items={report['meta']['eval_items']} "
          f"model={report['meta']['model_versions']} temperature={report['meta']['temperature']}")
    header = f"{'metric':38} {'mean':>9} {'min':>9} {'max':>9} {'spread':>9} {'stdev':>9}"
    print(header)
    print("-" * len(header))
    for key, agg in report["summary"].items():
        if agg["mean"] is None:
            print(f"{key:38} {'n/a':>9}")
            continue
        print(
            f"{key:38} {agg['mean']:>9.4f} {agg['min']:>9.4f} {agg['max']:>9.4f} "
            f"{agg['spread_max_min']:>9.4f} {agg['stdev_3runs']:>9.4f}"
        )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run P0 standard RAG baseline across N runs.")
    parser.add_argument("--runs", type=int, default=3)
    parser.add_argument("--top-k", type=int, default=6)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--model", default=None)
    parser.add_argument("--base-url", default=None)
    parser.add_argument("--temperature", type=float, default=0.0)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--corpus", type=Path, default=DATA / "corpus.jsonl")
    parser.add_argument("--eval", type=Path, default=DATA / "eval_questions.jsonl")
    args = parser.parse_args(argv)

    generator = LLMClient(
        base_url=args.base_url,
        model=args.model,
        temperature=args.temperature,
    )
    report = evaluate(
        runs=args.runs,
        corpus_path=args.corpus,
        eval_path=args.eval,
        generator=generator,
        top_k=args.top_k,
        workers=args.workers,
    )
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print_summary(report)
    print(f"\nwrote {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
