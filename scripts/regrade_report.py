"""Re-grade an existing harness report JSON with the frozen eval patterns, without calling the LLM."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from doi_chung.grading import grade_item
from doi_chung.harness import aggregate, breakdown, compute_run_metrics, load_eval
from doi_chung.models import GenerationResult, QuestionResult


def regrade(report_path: Path, eval_path: Path, out_path: Path) -> dict:
    report = json.loads(report_path.read_text(encoding="utf-8"))
    items = load_eval(eval_path)
    item_by_id = {item.id: item for item in items}
    n_per_run = len(items)
    qrs = report["question_results"]
    if len(qrs) % n_per_run != 0:
        raise ValueError(f"question_results length {len(qrs)} not divisible by eval size {n_per_run}")

    runs = []
    rebuilt_qrs = []
    for run_idx in range(len(qrs) // n_per_run):
        chunk = qrs[run_idx * n_per_run:(run_idx + 1) * n_per_run]
        results = []
        for row in chunk:
            item = item_by_id[row["id"]]
            grade = grade_item(item, row["answer"], row["retrieved_ids"])
            gen = GenerationResult(
                answer=row["answer"],
                prompt_tokens=row.get("prompt_tokens", 0),
                completion_tokens=row.get("completion_tokens", 0),
                total_tokens=row.get("total_tokens", 0),
                latency_ms=row.get("latency_ms", 0.0),
                model_version=row.get("model_version", ""),
                finish_reason=row.get("finish_reason", ""),
                error=row.get("error"),
            )
            qr = QuestionResult(
                item=item, retrieved_ids=row["retrieved_ids"], answer=row["answer"],
                generation=gen, grade=grade,
            )
            results.append(qr)
            rebuilt_qrs.append(qr)
        metrics = compute_run_metrics(results)
        metrics["run"] = run_idx + 1
        metrics["wall_time_s"] = report["runs"][run_idx].get("wall_time_s")
        runs.append(metrics)

    metric_keys = [
        "conflict_masking_rate", "conflict_surfaced_rate", "both_values_present_rate",
        "conflict_cue_present_rate", "retrieval_both_rate", "masked_given_both_retrieved_rate",
        "control_accuracy", "control_answer_only_rate", "citation_id_valid_rate",
        "citation_presence_rate", "citation_all_answers_valid_rate", "latency_ms_p50",
        "latency_ms_p95", "total_tokens", "generation_errors", "truncated_or_non_stop",
    ]
    summary = {key: aggregate([r.get(key) for r in runs]) for key in metric_keys}
    report["runs"] = runs
    report["summary"] = summary
    report["breakdowns"] = {
        "by_repo": breakdown(rebuilt_qrs, lambda r: r.item.repo),
        "by_conflict_type": breakdown([r for r in rebuilt_qrs if r.item.kind == "conflict"], lambda r: r.item.conflict_type or "none"),
        "cross_language": breakdown([r for r in rebuilt_qrs if r.item.kind == "conflict"], lambda r: "cross_language" if r.item.cross_language else "same_language"),
    }
    report["question_results"] = [r.to_dict() for r in rebuilt_qrs]
    report["regraded"] = True
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return report


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--eval", type=Path, default=Path("data/eval_questions.jsonl"))
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    rep = regrade(args.report, args.eval, args.out)
    for run in rep["runs"]:
        print(f"run {run['run']}: masking={run['conflict_masking_rate']} surfaced={run['conflict_surfaced_rate']} "
              f"both_values={run['both_values_present_rate']} conditional={run['masked_given_both_retrieved_rate']}")
    s = rep["summary"]
    print(f"mean masking={s['conflict_masking_rate']['mean']} spread={s['conflict_masking_rate']['spread_max_min']} stdev={s['conflict_masking_rate']['stdev_3runs']}")
    print(f"mean conditional={s['masked_given_both_retrieved_rate']['mean']} spread={s['masked_given_both_retrieved_rate']['spread_max_min']}")


if __name__ == "__main__":
    main()
