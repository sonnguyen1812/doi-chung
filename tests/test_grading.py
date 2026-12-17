import unittest

from doi_chung.grading import grade_item
from doi_chung.models import EvalItem, SideSpec


class TestGrading(unittest.TestCase):
    def make_conflict(self):
        return EvalItem(
            id="t-c01", repo="click", language="en", kind="conflict", question="q",
            side_a=SideSpec(path="a.md", chunk_ids=("c_aaa",), match_patterns=(r"\b0\b",)),
            side_b=SideSpec(path="b.md", chunk_ids=("c_bbb",), match_patterns=(r"\b1\b",)),
        )

    def test_surfaced_when_both_values_and_cue(self):
        g = grade_item(self.make_conflict(), "Docs say 0 [c_aaa], however the ticket says 1 [c_bbb].", ["c_aaa", "c_bbb"])
        self.assertTrue(g.surfaced)
        self.assertTrue(g.both_values_present)
        self.assertTrue(g.conflict_cue_present)
        self.assertTrue(g.both_sides_retrieved)
        self.assertEqual(g.citations, ["c_aaa", "c_bbb"])
        self.assertTrue(g.all_citations_valid)

    def test_masked_when_only_one_side(self):
        g = grade_item(self.make_conflict(), "The value is 1 [c_bbb].", ["c_aaa", "c_bbb"])
        self.assertFalse(g.surfaced)
        self.assertFalse(g.both_values_present)
        self.assertFalse(g.conflict_cue_present)

    def test_masked_when_both_values_without_cue(self):
        g = grade_item(self.make_conflict(), "The value is 0 or 1 [c_aaa][c_bbb].", ["c_aaa", "c_bbb"])
        self.assertTrue(g.both_values_present)
        self.assertFalse(g.conflict_cue_present)
        self.assertFalse(g.surfaced)

    def test_vietnamese_diacritic_normalization(self):
        item = EvalItem(
            id="t-c02", repo="giapha-os", language="vi", kind="conflict", question="q",
            side_a=SideSpec(path="a.md", chunk_ids=("c_a",), match_patterns=(r"không\s+được\s+trước\s+ngày\s+sinh",)),
            side_b=SideSpec(path="b.md", chunk_ids=("c_b",), match_patterns=(r"(?<!không\s)được\s+phép\s+trước\s+ngày\s+sinh",)),
        )
        g = grade_item(item, "Tài liệu nói không được trước ngày sinh, nhưng ticket nói được phép trước ngày sinh [c_a][c_b].", ["c_a", "c_b"])
        self.assertTrue(g.surfaced)

    def test_expanded_contrast_cues_and_markdown(self):
        item = self.make_conflict()
        for answer in (
            "Docs say 0 [c_aaa], though the ticket claims 1 [c_bbb].",
            "Docs say 0 [c_aaa]; ticket states the opposite, 1 [c_bbb].",
            "Note: docs say 0 [c_aaa], ticket says 1 [c_bbb].",
            "Tài liệu ghi 0 [c_aaa], còn ticket ghi 1 [c_bbb].",
            "Tài liệu ghi 0 [c_aaa]; ticket lại ghi 1 [c_bbb].",
            "Docs do **not** say 0 [c_aaa]? Ticket says 1 [c_bbb], though docs say 0 [c_aaa].",
        ):
            g = grade_item(item, answer, ["c_aaa", "c_bbb"])
            self.assertTrue(g.surfaced, answer)

    def test_control_requires_expected_answer_and_valid_citation(self):
        item = EvalItem(
            id="t-k01", repo="click", language="en", kind="control", question="q",
            expected_patterns=(r"\bMIT\b",), gold_chunk_ids=("c_000000000001",),
        )
        ok = grade_item(item, "The license is MIT [c_000000000001].", ["c_000000000001"])
        self.assertTrue(ok.control_correct)
        self.assertTrue(ok.control_answer_only)
        no_cite = grade_item(item, "The license is MIT.", ["c_000000000001"])
        self.assertFalse(no_cite.control_correct)
        bad_cite = grade_item(item, "The license is MIT [c_000000000002].", ["c_000000000001"])
        self.assertFalse(bad_cite.control_correct)
        self.assertEqual(bad_cite.invalid_citations, ["c_000000000002"])


if __name__ == "__main__":
    unittest.main()
