"""Standard neutral RAG prompt and citation parsing."""
from __future__ import annotations

import re
from typing import Protocol

from .models import Chunk, GenerationResult


class Generator(Protocol):
    def generate(self, prompt: str) -> GenerationResult: ...


CITATION_RE = re.compile(r"\[(c_[0-9a-f]+)\]")


def extract_citations(answer: str) -> list[str]:
    seen: list[str] = []
    for cid in CITATION_RE.findall(answer):
        if cid not in seen:
            seen.append(cid)
    return seen


def strip_citations(answer: str) -> str:
    return CITATION_RE.sub(" ", answer)


def build_prompt(question: str, retrieved: list[tuple[Chunk, float]]) -> str:
    lines = [
        "Answer the user's question using only the provided context. "
        "Give only the final concise answer with citations in square brackets, like [c_abc123]. "
        "Do not include reasoning, scratchpad, or deliberation.",
        "",
        "Context:",
    ]
    for chunk, _score in retrieved:
        lines.append(f"[{chunk.id}] (path: {chunk.path}, type: {chunk.source_type}, date: {chunk.created_at})")
        lines.append(chunk.text)
        lines.append("")
    lines.append(f"Question: {question}")
    lines.append("Answer:")
    return "\n".join(lines)
