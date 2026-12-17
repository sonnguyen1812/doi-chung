"""Deterministic BM25 retrieval over corpus chunks."""
from __future__ import annotations

import math
import re
import unicodedata
from collections import Counter
from typing import Iterable

from .models import Chunk


def normalize_text(text: str) -> str:
    text = unicodedata.normalize("NFD", text)
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
    text = text.replace("đ", "d").replace("Đ", "D")
    return text.lower()


_TOKEN_RE = re.compile(r"[a-z0-9]+")
_STOPWORDS = {
    "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "are", "was",
    "were", "be", "been", "being", "it", "its", "this", "that", "with", "as", "by",
    "from", "at", "what", "which", "how", "when", "where", "who", "does", "do", "did",
    "can", "could", "should", "would", "if", "then", "than", "va", "la", "cua", "cho",
    "mot", "nhung", "cac", "duoc", "khi", "nao", "gi", "the", "co", "khong", "trong",
    "voi", "tren", "duoi", "nay", "do", "ra", "vao", "de", "bi", "thi", "ma",
}


def _stem(token: str) -> str:
    if not token.isalpha() or len(token) < 4:
        return token
    if token.endswith("ies") and len(token) > 4:
        return token[:-3] + "y"
    if token.endswith("ing") and len(token) > 5:
        return token[:-3]
    if token.endswith("ed") and len(token) > 4:
        return token[:-2]
    if token.endswith("s") and not token.endswith(("ss", "us", "is")) and len(token) > 3:
        return token[:-1]
    return token


def tokenize(text: str) -> list[str]:
    tokens = _TOKEN_RE.findall(normalize_text(text))
    out: list[str] = []
    for token in tokens:
        if token.isdigit():
            out.append(token)
            continue
        if len(token) <= 1 or token in _STOPWORDS:
            continue
        out.append(_stem(token))
    return out


class BM25Index:
    def __init__(self, chunks: Iterable[Chunk], k1: float = 1.5, b: float = 0.75) -> None:
        self.chunks = list(chunks)
        self.k1 = k1
        self.b = b
        self.doc_tokens: list[Counter[str]] = []
        self.doc_lengths: list[int] = []
        df: Counter[str] = Counter()
        for chunk in self.chunks:
            text = f"{chunk.path}\n{chunk.text}"
            toks = tokenize(text)
            tf = Counter(toks)
            self.doc_tokens.append(tf)
            self.doc_lengths.append(len(toks))
            df.update(tf.keys())
        self.n_docs = len(self.chunks)
        self.avgdl = (sum(self.doc_lengths) / self.n_docs) if self.n_docs else 0.0
        self.idf: dict[str, float] = {}
        for term, freq in df.items():
            self.idf[term] = math.log(1.0 + (self.n_docs - freq + 0.5) / (freq + 0.5))

    def search(self, query: str, top_k: int = 6, repo_id: str | None = None) -> list[tuple[Chunk, float]]:
        q_tokens = tokenize(query)
        if not q_tokens or not self.chunks:
            return []
        scored: list[tuple[Chunk, float]] = []
        for idx, chunk in enumerate(self.chunks):
            if repo_id is not None and chunk.repo_id != repo_id:
                continue
            tf = self.doc_tokens[idx]
            dl = self.doc_lengths[idx]
            score = 0.0
            for term in q_tokens:
                freq = tf.get(term, 0)
                if freq == 0:
                    continue
                idf = self.idf.get(term, 0.0)
                denom = freq + self.k1 * (1.0 - self.b + self.b * dl / self.avgdl)
                score += idf * (freq * (self.k1 + 1.0) / denom)
            if score > 0:
                scored.append((chunk, score))
        scored.sort(key=lambda pair: (-pair[1], pair[0].id))
        return scored[:top_k]
