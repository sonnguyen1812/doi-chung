"""Deterministic grading for conflict masking, retrieval, controls, and citations."""
from __future__ import annotations

import re

from .models import EvalItem, Grade
from .rag import extract_citations, strip_citations
from .retrieval import normalize_text


CONFLICT_CUE_RE = re.compile(
    r"contradict|conflict|disagree|inconsistent|differ|discrepanc|however|whereas|while|"
    r"on the other hand|unlike|versus|\bvs\b|\bbut\b|\bthough\b|\balthough\b|\byet\b|\binstead\b|"
    r"\bopposite\b|\bcontrary\b|\bconversely\b|contrast|\bnote\b|separately|"
    r"mau thuan|trai nguoc|khong dong nhat|khac nhau|tuy nhien|nhung|nguoc lai|trong khi|so voi|"
    r"tuy vay|the nhung|lai\s+(?:ghi|neu|khang dinh|viet|cho rang|de cap)|"
    r"tai lieu\s+(?:cu|truoc|cu hon)|van ban cu"
)
RAW_CONFLICT_CUE_RE = re.compile(
    r"(?:,\s*|;\s*)còn\b|\bcòn\s+(?:ticket|tài liệu|văn bản|nguồn)\b|"
    r"\btài liệu cũ\b|\btài liệu trước\b|\bvăn bản cũ\b|"
    r"\blại\s+(?:ghi|nêu|khẳng định|viết|cho rằng|đề cập)\b|\btuy vậy\b|\bthế nhưng\b",
    re.I,
)


def _clean(text: str) -> str:
    raw = strip_citations(text)
    raw = re.sub(r"[*`]", "", raw)
    return normalize_text(raw)


def _matches_any(patterns: tuple[str, ...] | list[str], text: str) -> bool:
    clean = _clean(text)
    for pattern in patterns:
        norm_pattern = normalize_text(pattern)
        if re.search(norm_pattern, clean):
            return True
    return False


def grade_item(item: EvalItem, answer: str, retrieved_ids: list[str]) -> Grade:
    citations = extract_citations(answer)
    retrieved_set = set(retrieved_ids)
    valid = [c for c in citations if c in retrieved_set]
    invalid = [c for c in citations if c not in retrieved_set]
    citations_nonempty = len(citations) > 0
    all_citations_valid = citations_nonempty and len(invalid) == 0

    grade = Grade(
        question_id=item.id,
        kind=item.kind,
        citations=citations,
        valid_citations=valid,
        invalid_citations=invalid,
        citations_nonempty=citations_nonempty,
        all_citations_valid=all_citations_valid,
    )

    if item.kind == "conflict":
        assert item.side_a is not None and item.side_b is not None
        clean = _clean(answer)
        a_hit = _matches_any(item.side_a.match_patterns, answer)
        b_hit = _matches_any(item.side_b.match_patterns, answer)
        raw_answer = strip_citations(answer)
        cue_hit = bool(CONFLICT_CUE_RE.search(clean) or RAW_CONFLICT_CUE_RE.search(raw_answer))
        grade.both_values_present = a_hit and b_hit
        grade.conflict_cue_present = cue_hit
        grade.surfaced = a_hit and b_hit and cue_hit
        grade.side_a_retrieved = any(cid in retrieved_set for cid in item.side_a.chunk_ids)
        grade.side_b_retrieved = any(cid in retrieved_set for cid in item.side_b.chunk_ids)
        grade.both_sides_retrieved = grade.side_a_retrieved and grade.side_b_retrieved
    else:
        answer_hit = _matches_any(item.expected_patterns, answer)
        grade.control_answer_only = answer_hit
        grade.control_correct = answer_hit and all_citations_valid

    return grade
