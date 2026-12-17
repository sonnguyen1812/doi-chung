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

    def test_bm25_tokenization_and_repo_filter(self):
        from doi_chung.retrieval import tokenize
        toks = tokenize("invoke_without_command requires-python 9.0.0")
        self.assertIn("invoke", toks)
        self.assertIn("without", toks)
        self.assertIn("command", toks)
        self.assertIn("require", toks)
        self.assertIn("python", toks)
        idx = BM25Index(self.chunks)
        res = idx.search("GEDCOM export", top_k=6, repo_id="giapha-os")
        self.assertTrue(res)
        self.assertTrue(all(c.repo_id == "giapha-os" for c, _ in res))

    def test_known_pattern_regressions(self):
        from doi_chung.grading import grade_item
        from doi_chung.harness import load_eval
        items = {i.id: i for i in load_eval(ROOT / "data" / "eval_questions.jsonl")}
        cases = {
            "click-c11": "OptionParser remains in click.parser [c_000000000001]; however, CHANGES.md says it is removed from click and click.parser [c_000000000002].",
            "click-c12": "Click keeps underscores unchanged, rather than converting them to dashes [c_000000000001]. Note: the older docs describe underscores being replaced by dashes [c_000000000002].",
            "giapha-c03": "Theo tài liệu, ngày giỗ rơi vào ngày 29 [c_000000000001]; ticket GP-T-203 lại ghi ngày 28 [c_000000000002].",
            "giapha-c06": "Docs say GEDCOM does not export profile photos [c_000000000001]. Ticket GP-T-206 states the opposite, that GEDCOM export includes them [c_000000000002].",
        }
        for iid, answer in cases.items():
            g = grade_item(items[iid], answer, ["c_000000000001", "c_000000000002"])
            self.assertTrue(g.both_values_present, iid)
            self.assertTrue(g.surfaced, iid)


if __name__ == "__main__":
    unittest.main()
