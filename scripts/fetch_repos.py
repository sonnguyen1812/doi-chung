"""Pinned repository fetch script for Đối Chứng snapshots."""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".cache" / "repos"


def main() -> None:
    repos = json.loads((ROOT / "data" / "repos.json").read_text(encoding="utf-8"))["repos"]
    CACHE.mkdir(parents=True, exist_ok=True)
    for repo in repos:
        target = CACHE / repo["id"]
        if not target.exists():
            subprocess.run(["git", "clone", repo["url"], str(target)], check=True)
        subprocess.run(["git", "-C", str(target), "fetch", "origin", repo["commit_sha"]], check=True)
        subprocess.run(["git", "-C", str(target), "checkout", "--detach", repo["commit_sha"]], check=True)
        head = subprocess.check_output(["git", "-C", str(target), "rev-parse", "HEAD"], text=True).strip()
        if head != repo["commit_sha"]:
            raise RuntimeError(f"{repo['id']}: expected {repo['commit_sha']}, got {head}")
        print(f"{repo['id']}: {head}")


if __name__ == "__main__":
    main()
