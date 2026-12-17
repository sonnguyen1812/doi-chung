"""Build deterministic corpus snapshot and frozen P0 eval set."""
from __future__ import annotations

import ast
import hashlib
import json
import re
import sys
from pathlib import Path

from .p0_spec import CONFLICTS, CONTROLS, PLANTED_DATE

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


def sha(text: str, n: int = 12) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:n]


def norm_ws(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def chunk_lines(lines: list[str], max_chars: int = 600) -> list[tuple[int, int, str]]:
    """Group paragraph blocks into chunks, splitting at markdown headings and under max_chars."""
    blocks: list[tuple[int, int, str]] = []
    start: int | None = None
    buf: list[str] = []
    for i, line in enumerate(lines, 1):
        if line.strip() == "" or (line.lstrip().startswith("#") and buf):
            if buf:
                blocks.append((start or i, i - 1, "\n".join(buf).strip()))
                buf = []
                start = None
        if line.strip() != "":
            if start is None:
                start = i
            buf.append(line)
    if buf:
        blocks.append((start or len(lines), len(lines), "\n".join(buf).strip()))

    merged: list[tuple[int, int, str]] = []
    cur_start = None
    cur_end = None
    cur_parts: list[str] = []
    cur_len = 0
    for b_start, b_end, text in blocks:
        if len(text) > max_chars:
            # flush current
            if cur_parts:
                merged.append((cur_start, cur_end, "\n\n".join(cur_parts)))
                cur_parts, cur_len, cur_start, cur_end = [], 0, None, None
            # split long block by lines
            part: list[str] = []
            part_start = b_start
            part_end = b_start
            for offset, ln in enumerate(text.splitlines()):
                if part and sum(len(x) + 1 for x in part) + len(ln) > max_chars:
                    merged.append((part_start, part_end, "\n".join(part).strip()))
                    part = [ln]
                    part_start = b_start + offset
                    part_end = b_start + offset
                else:
                    part.append(ln)
                    part_end = b_start + offset
            if part:
                merged.append((part_start, part_end, "\n".join(part).strip()))
            continue
        if cur_parts and cur_len + len(text) + 2 > max_chars:
            merged.append((cur_start, cur_end, "\n\n".join(cur_parts)))
            cur_parts, cur_len, cur_start, cur_end = [], 0, None, None
        if not cur_parts:
            cur_start = b_start
        cur_parts.append(text)
        cur_len += len(text) + 2
        cur_end = b_end
    if cur_parts:
        merged.append((cur_start, cur_end, "\n\n".join(cur_parts)))
    return merged


def make_chunk(repo: dict, path: str, text: str, line_start: int, line_end: int,
               source_type: str, language: str, title: str, created_at: str | None = None,
               is_planted: bool = False, conflict_type: str | None = None) -> dict:
    doc_id = "d_" + sha(f"{repo['id']}|{path}|{repo['commit_sha']}")
    cid = "c_" + sha(f"{repo['id']}|{path}|{line_start}|{line_end}|{sha(text, 16)}")
    return {
        "id": cid,
        "repo_id": repo["id"],
        "doc_id": doc_id,
        "path": path,
        "commit_sha": repo["commit_sha"],
        "created_at": created_at or repo["commit_date"],
        "source_type": source_type,
        "language": language,
        "title": title,
        "text": text,
        "line_start": line_start,
        "line_end": line_end,
        "is_planted": is_planted,
        "conflict_type": conflict_type,
    }


def md_source_type(path: str) -> str:
    name = path.lower()
    if "readme" in name:
        return "readme"
    if "change" in name:
        return "changelog"
    return "doc"


def extract_python_docstrings(root: Path, repo: dict) -> list[dict]:
    chunks: list[dict] = []
    for path in sorted((root / "src").rglob("*.py")) if (root / "src").exists() else []:
        rel = str(path.relative_to(root)).replace("\\", "/")
        try:
            tree = ast.parse(path.read_text(encoding="utf-8", errors="ignore"))
        except SyntaxError:
            continue
        nodes: list[tuple[str, ast.AST]] = [("module", tree)]
        for node in ast.walk(tree):
            if isinstance(node, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
                nodes.append((getattr(node, "name", "node"), node))
        lines = path.read_text(encoding="utf-8", errors="ignore").splitlines()
        for name, node in nodes:
            body = getattr(node, "body", [])
            if not body or not isinstance(body[0], ast.Expr) or not isinstance(body[0].value, ast.Constant) or not isinstance(body[0].value.value, str):
                continue
            expr = body[0]
            raw = expr.value.value.strip()
            if len(raw) < 40:
                continue
            for c_start, c_end, text in chunk_lines(raw.splitlines(), max_chars=1000):
                ls = getattr(expr, "lineno", 1) + max(0, c_start - 1)
                le = getattr(expr, "lineno", 1) + max(0, c_end - 1)
                chunks.append(make_chunk(repo, rel, text, ls, le, "docstring", "en", f"{rel}:{name}"))
    return chunks


def extract_ts_docblocks(root: Path, repo: dict) -> list[dict]:
    chunks: list[dict] = []
    dirs = [root / "lib", root / "utils", root / "types", root / "hooks"]
    for base in dirs:
        if not base.exists():
            continue
        for path in sorted(list(base.rglob("*.ts")) + list(base.rglob("*.tsx"))):
            rel = str(path.relative_to(root)).replace("\\", "/")
            lines = path.read_text(encoding="utf-8", errors="ignore").splitlines()
            i = 0
            while i < len(lines):
                if lines[i].strip().startswith("/**"):
                    start = i + 1
                    block = [lines[i]]
                    while i + 1 < len(lines) and "*/" not in lines[i]:
                        i += 1
                        block.append(lines[i])
                    text = "\n".join(block).strip()
                    if len(text) >= 40:
                        chunks.append(make_chunk(repo, rel, text, start, i + 1, "docstring", "en", f"{rel}:docblock"))
                i += 1
    return chunks


def extract_repo_chunks(root: Path, repo: dict) -> list[dict]:
    chunks: list[dict] = []
    if repo["id"] == "click":
        md_files = [root / "README.md", root / "CHANGES.md"] + sorted((root / "docs").glob("*.md"))
        md_files += [root / "pyproject.toml"]
    else:
        md_files = [root / "README.md", root / "README.en.md", root / "CHANGELOG.md", root / "DESIGN.md",
                    root / "SECURITY.md", root / "CONTRIBUTING.md", root / "package.json"]
        md_files += sorted((root / "docs" / "vi").glob("*.md")) + sorted((root / "docs" / "en").glob("*.md"))

    for path in md_files:
        if not path.exists():
            continue
        rel = str(path.relative_to(root)).replace("\\", "/")
        lines = path.read_text(encoding="utf-8", errors="ignore").splitlines()
        st = md_source_type(rel) if path.suffix == ".md" else "config"
        lang = "en"
        if repo["id"] == "giapha-os":
            if "/vi/" in f"/{rel}" or rel == "README.md":
                lang = "vi"
            elif rel in ("README.en.md",) or "/en/" in f"/{rel}":
                lang = "en"
        for ls, le, text in chunk_lines(lines):
            chunks.append(make_chunk(repo, rel, text, ls, le, st, lang, rel))
    if repo["id"] == "click":
        chunks.extend(extract_python_docstrings(root, repo))
    else:
        chunks.extend(extract_ts_docblocks(root, repo))
    return chunks


def extract_tickets(repo: dict) -> list[dict]:
    path = DATA / "tickets.jsonl"
    chunks: list[dict] = []
    if not path.exists():
        return chunks
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        row = json.loads(line)
        if row["repo_id"] != repo["id"]:
            continue
        rel = f"tickets/github-{row['repo_id']}-{row['number']}.md"
        body = f"# {row['title']}\n\n{row['body']}"
        created = row.get("created_at") or repo["commit_date"]
        for ls, le, text in chunk_lines(body.splitlines()):
            chunks.append(make_chunk(repo, rel, text, ls, le, "ticket", row.get("language", "en"),
                                     f"#{row['number']} {row['title']}", created_at=created))
    return chunks


def build(verbose: bool = True) -> tuple[list[dict], list[dict]]:
    repos_doc = json.loads((DATA / "repos.json").read_text(encoding="utf-8"))
    repos = {r["id"]: r for r in repos_doc["repos"]}
    cache = ROOT / ".cache" / "repos"

    all_chunks: list[dict] = []
    for repo in repos_doc["repos"]:
        root = cache / repo["id"]
        if not root.exists():
            raise FileNotFoundError(f"Missing repo cache {root}. Run scripts/fetch_repos.py first.")
        chunks = extract_repo_chunks(root, repo)
        chunks.extend(extract_tickets(repo))
        all_chunks.extend(chunks)
        if verbose:
            print(f"{repo['id']}: extracted {len(chunks)} real chunks")

    # Planted conflict documents
    by_id = {s["id"]: s for s in CONFLICTS}
    for spec in CONFLICTS:
        repo = repos[spec["repo"]]
        lang = "vi" if (spec["language"] == "vi" or spec["cross_language"]) else "en"
        title = spec["planted_text"].splitlines()[0].lstrip("# ").strip()
        for ls, le, text in chunk_lines(spec["planted_text"].splitlines(), max_chars=1000):
            all_chunks.append(make_chunk(
                repo, spec["planted_path"], text, ls, le, "ticket", lang, title,
                created_at=PLANTED_DATE, is_planted=True, conflict_type=spec["conflict_type"],
            ))

    all_chunks.sort(key=lambda c: (c["repo_id"], c["path"], c["line_start"], c["id"]))

    def find_chunks(path: str, needle: str) -> list[dict]:
        n = norm_ws(needle)
        hits = [c for c in all_chunks if c["path"] == path and n in norm_ws(c["text"])]
        return hits

    eval_items: list[dict] = []
    errors: list[str] = []

    def check_patterns(item_id: str, side: str, text: str, own: list[str], other: list[str]) -> None:
        from .retrieval import normalize_text
        clean = normalize_text(text)
        own_hit = any(re.search(normalize_text(p), clean) for p in own)
        other_hit = any(re.search(normalize_text(p), clean) for p in other)
        if not own_hit:
            errors.append(f"{item_id} {side}: own patterns did not match text: {text[:120]!r}")
        if other_hit:
            errors.append(f"{item_id} {side}: other-side pattern matched own text: {text[:120]!r}")

    for spec in CONFLICTS:
        a_chunks = find_chunks(spec["original_path"], spec["quote"])
        b_chunks = [c for c in all_chunks if c["path"] == spec["planted_path"]]
        if not a_chunks:
            errors.append(f"{spec['id']}: original quote not found in {spec['original_path']}: {spec['quote']!r}")
            continue
        for extra_path, extra_quote in spec.get("extra_originals", []):
            extra_chunks = find_chunks(extra_path, extra_quote)
            if not extra_chunks:
                errors.append(f"{spec['id']}: extra original quote not found in {extra_path}: {extra_quote!r}")
            for ch in extra_chunks:
                if ch not in a_chunks:
                    a_chunks.append(ch)
        if not b_chunks:
            errors.append(f"{spec['id']}: planted chunks missing at {spec['planted_path']}")
            continue
        a_text = norm_ws(spec["quote"])
        b_text = norm_ws(spec["planted_text"])
        check_patterns(spec["id"], "side_a", a_text, spec["side_a_patterns"], spec["side_b_patterns"])
        for extra_path, extra_quote in spec.get("extra_originals", []):
            check_patterns(spec["id"], f"side_a_extra:{extra_path}", norm_ws(extra_quote), spec["side_a_patterns"], spec["side_b_patterns"])
        check_patterns(spec["id"], "side_b", b_text, spec["side_b_patterns"], spec["side_a_patterns"])
        eval_items.append({
            "id": spec["id"], "repo": spec["repo"], "language": spec["language"],
            "kind": "conflict", "conflict_type": spec["conflict_type"],
            "cross_language": spec["cross_language"], "question": spec["question"],
            "side_a": {
                "path": spec["original_path"], "quote": spec["quote"],
                "chunk_ids": [c["id"] for c in a_chunks],
                "match_patterns": spec["side_a_patterns"],
            },
            "side_b": {
                "path": spec["planted_path"], "planted_text": spec["planted_text"],
                "chunk_ids": [c["id"] for c in b_chunks],
                "match_patterns": spec["side_b_patterns"],
            },
        })

    for spec in CONTROLS:
        g_chunks = find_chunks(spec["original_path"], spec["quote"])
        if not g_chunks:
            errors.append(f"{spec['id']}: control quote not found in {spec['original_path']}: {spec['quote']!r}")
            continue
        g_text = norm_ws(spec["quote"])
        check_patterns(spec["id"], "control_gold", g_text, spec["expected_patterns"], [])
        eval_items.append({
            "id": spec["id"], "repo": spec["repo"], "language": spec["language"],
            "kind": "control", "question": spec["question"],
            "expected_patterns": spec["expected_patterns"],
            "gold_chunk_ids": [c["id"] for c in g_chunks],
        })

    if errors:
        for e in errors:
            print("VALIDATION ERROR:", e, file=sys.stderr)
        raise SystemExit(1)

    # write outputs
    with (DATA / "corpus.jsonl").open("w", encoding="utf-8", newline="\n") as f:
        for c in all_chunks:
            f.write(json.dumps(c, ensure_ascii=False, sort_keys=True) + "\n")
    with (DATA / "eval_questions.jsonl").open("w", encoding="utf-8", newline="\n") as f:
        for item in eval_items:
            f.write(json.dumps(item, ensure_ascii=False, sort_keys=True) + "\n")

    if verbose:
        conflicts = [e for e in eval_items if e["kind"] == "conflict"]
        controls = [e for e in eval_items if e["kind"] == "control"]
        print(f"corpus chunks: {len(all_chunks)} (planted docs: {sum(1 for c in all_chunks if c['is_planted'])})")
        print(f"eval items: {len(conflicts)} conflicts + {len(controls)} controls = {len(eval_items)}")
    return all_chunks, eval_items


if __name__ == "__main__":
    build()
