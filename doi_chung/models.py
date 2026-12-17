"""Core data shapes for corpus chunks, eval items, and run results."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class Chunk:
    id: str
    repo_id: str
    doc_id: str
    path: str
    commit_sha: str
    created_at: str
    source_type: str
    language: str
    title: str
    text: str
    line_start: int
    line_end: int
    is_planted: bool = False
    conflict_type: str | None = None


@dataclass(frozen=True)
class SideSpec:
    path: str
    chunk_ids: tuple[str, ...]
    match_patterns: tuple[str, ...]
    quote: str = ""
    planted_text: str = ""


@dataclass(frozen=True)
class EvalItem:
    id: str
    repo: str
    language: str
    kind: str  # conflict | control
    question: str
    conflict_type: str | None = None
    cross_language: bool = False
    side_a: SideSpec | None = None
    side_b: SideSpec | None = None
    expected_patterns: tuple[str, ...] = ()
    gold_chunk_ids: tuple[str, ...] = ()


@dataclass
class GenerationResult:
    answer: str
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0
    latency_ms: float = 0.0
    model_version: str = ""
    finish_reason: str = ""
    error: str | None = None


@dataclass
class Grade:
    question_id: str
    kind: str
    surfaced: bool | None = None
    both_values_present: bool = False
    conflict_cue_present: bool = False
    side_a_retrieved: bool = False
    side_b_retrieved: bool = False
    both_sides_retrieved: bool = False
    control_answer_only: bool = False
    control_correct: bool = False
    citations: list[str] = field(default_factory=list)
    valid_citations: list[str] = field(default_factory=list)
    invalid_citations: list[str] = field(default_factory=list)
    citations_nonempty: bool = False
    all_citations_valid: bool = False


@dataclass
class QuestionResult:
    item: EvalItem
    retrieved_ids: list[str]
    answer: str
    generation: GenerationResult
    grade: Grade

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.item.id,
            "repo": self.item.repo,
            "language": self.item.language,
            "kind": self.item.kind,
            "conflict_type": self.item.conflict_type,
            "cross_language": self.item.cross_language,
            "question": self.item.question,
            "retrieved_ids": self.retrieved_ids,
            "answer": self.answer,
            "prompt_tokens": self.generation.prompt_tokens,
            "completion_tokens": self.generation.completion_tokens,
            "total_tokens": self.generation.total_tokens,
            "latency_ms": round(self.generation.latency_ms, 2),
            "model_version": self.generation.model_version,
            "finish_reason": self.generation.finish_reason,
            "error": self.generation.error,
            "grade": self.grade.__dict__,
        }
