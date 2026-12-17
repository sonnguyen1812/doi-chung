import unittest

from doi_chung.harness import aggregate, evaluate


class FakeGenerator:
    temperature = 0.0

    def __init__(self):
        self.model_version = "fake-model"

    def generate(self, prompt):
        from doi_chung.models import GenerationResult
        import re
        cids = re.findall(r"\[(c_[0-9a-f]+)\]", prompt)
        cite = " ".join(f"[{c}]" for c in cids[:2])
        if "How many arguments does a Click option take by default?" in prompt:
            answer = f"By default a Click option takes 1 argument, however another source says 2. {cite}"
        elif "What license does Click use?" in prompt:
            answer = f"Click uses the BSD-3-Clause license. {cite}"
        else:
            answer = f"Answer based on context. {cite}"
        return GenerationResult(
            answer=answer, prompt_tokens=100, completion_tokens=20,
            total_tokens=120, latency_ms=10.0, model_version=self.model_version,
        )


class TestHarness(unittest.TestCase):
    def test_aggregate_spread(self):
        agg = aggregate([0.5, 0.6, 0.7])
        self.assertAlmostEqual(agg["mean"], 0.6, places=4)
        self.assertAlmostEqual(agg["min"], 0.5, places=4)
        self.assertAlmostEqual(agg["max"], 0.7, places=4)
        self.assertAlmostEqual(agg["spread_max_min"], 0.2, places=4)
        self.assertGreater(agg["stdev_3runs"], 0.0)

    def test_evaluate_with_fake_generator(self):
        report = evaluate(runs=2, generator=FakeGenerator(), workers=1, verbose=False)
        self.assertEqual(report["meta"]["runs"], 2)
        self.assertEqual(report["meta"]["eval_items"], 40)
        self.assertEqual(report["meta"]["corpus_chunks"], 2035)
        self.assertIn("conflict_masking_rate", report["summary"])
        self.assertIn("spread_max_min", report["summary"]["conflict_masking_rate"])
        self.assertEqual(len(report["runs"]), 2)
        self.assertEqual(len(report["question_results"]), 80)
        for key in ("by_repo", "by_conflict_type", "cross_language"):
            self.assertIn(key, report["breakdowns"])


if __name__ == "__main__":
    unittest.main()
