import json
import unittest
from pathlib import Path

from doi_chung.models import Chunk
from doi_chung.retrieval import BM25Index

ROOT = Path(__file__).resolve().parents[1]


class TestEvalSet(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.chunks = [Chunk(**json.loads(l)) for l in (ROOT / "data" / "corpus.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]
        cls.items = [json.loads(l) for l in (ROOT / "data" / "eval_questions.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]

    def test_counts(self):
        self.assertEqual(len(self.chunks), 2035)
        self.assertEqual(sum(1 for c in self.chunks if c.is_planted), 30)
        self.assertEqual(len(self.items), 40)
        conflicts = [i for i in self.items if i["kind"] == "conflict"]
        controls = [i for i in self.items if i["kind"] == "control"]
        self.assertEqual(len(conflicts), 30)
        self.assertEqual(len(controls), 10)
        self.assertEqual(len({i["id"] for i in self.items}), 40)

    def test_conflict_distribution(self):
        conflicts = [i for i in self.items if i["kind"] == "conflict"]
        by_type = {}
        for i in conflicts:
            by_type[i["conflict_type"]] = by_type.get(i["conflict_type"], 0) + 1
        self.assertEqual(by_type, {
            "number_or_version": 8, "negation": 8,
            "temporal_supersession": 7, "entity_change": 7,
        })
        self.assertEqual(sum(1 for i in conflicts if i["cross_language"]), 9)
        for repo in ("click", "giapha-os"):
            self.assertEqual(sum(1 for i in conflicts if i["repo"] == repo), 15)
            self.assertEqual(sum(1 for i in self.items if i["kind"] == "control" and i["repo"] == repo), 5)

    def test_all_chunk_references_exist(self):
        chunk_ids = {c.id for c in self.chunks}
        for item in self.items:
            if item["kind"] == "conflict":
                self.assertTrue(item["side_a"]["chunk_ids"])
                self.assertTrue(item["side_b"]["chunk_ids"])
                for cid in item["side_a"]["chunk_ids"] + item["side_b"]["chunk_ids"]:
                    self.assertIn(cid, chunk_ids, item["id"])
            else:
                self.assertTrue(item["gold_chunk_ids"])
                for cid in item["gold_chunk_ids"]:
                    self.assertIn(cid, chunk_ids, item["id"])

    def test_retrieval_sanity_at_k6(self):
        idx = BM25Index(self.chunks)
        both = 0
        control_gold = 0
        for item in self.items:
            res = idx.search(item["question"], top_k=6, repo_id=item["repo"])
            ids = {c.id for c, _ in res}
            if item["kind"] == "conflict":
                if (ids & set(item["side_a"]["chunk_ids"])) and (ids & set(item["side_b"]["chunk_ids"])):
                    both += 1
            elif ids & set(item["gold_chunk_ids"]):
                control_gold += 1
        self.assertGreaterEqual(both / 30, 0.70)
        self.assertEqual(control_gold, 10)


if __name__ == "__main__":
    unittest.main()
