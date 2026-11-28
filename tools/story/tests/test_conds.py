"""conds.py (D3): the fixed vocabulary, the flag registry, and the states used for worst-case replies."""
import unittest

import helpers  # noqa: F401  (puts tools/story on the path)
import conds

QUESTS = {"lost-things": 5, "cellar-rats": 3}
FLAGS = {"hollis-tale"}


class Lists(unittest.TestCase):
    def test_a_list_must_all_hold(self):
        # [stage:lost-things:1-3, not:hollis-tale]: Old Hollis's Scene 1 talk (card V2PP)
        self.assertEqual(conds.check(["stage:lost-things:1-3", "not:hollis-tale"], QUESTS, FLAGS), [])
        self.assertEqual(conds.check(["stage:lost-things:1-3", "hollis-tales"], QUESTS, FLAGS),
                         ['"hollis-tales" is not a flag in story/flags.json (closest: "hollis-tale")'])
        self.assertEqual(conds.check([], QUESTS, FLAGS), ["an empty list is not a condition"])
        self.assertEqual(conds.feature(["hollis-tale"]), "cond:list")
        self.assertIn("; and ", conds.words(["stage:lost-things:1-3", "hollis-tale"]))
        self.assertEqual(conds.most_at_once([None, "not:done:lost-things"], QUESTS, ["stage:lost-things:1-3", "hollis-tale"]), 2)


class Forms(unittest.TestCase):
    def test_forms(self):
        self.assertEqual(conds.parse("chapter-1"), ("chapter", 1))
        self.assertEqual(conds.parse("done:lost-things"), ("done", "lost-things"))
        self.assertEqual(conds.parse("active:lost-things"), ("active", "lost-things"))
        self.assertEqual(conds.parse("stage:lost-things:4"), ("stage", "lost-things", 4, 4))
        self.assertEqual(conds.parse("stage:lost-things:1-3"), ("stage", "lost-things", 1, 3))
        self.assertEqual(conds.parse("hollis-tale"), ("flag", "hollis-tale"))

    def test_bad_forms(self):
        for bad in ("stage:lost-things", "act:lost-things", "Hollis Tale", "stage:lost-things:a-b", "done:"):
            with self.assertRaises(ValueError, msg=bad):
                conds.parse(bad)

    def test_features(self):
        self.assertEqual(conds.feature("stage:lost-things:1-3"), "cond:stage")
        self.assertEqual(conds.feature("hollis-tale"), "cond:flag")


class Checks(unittest.TestCase):
    def test_good(self):
        for c in ("done:lost-things", "active:lost-things", "stage:lost-things:1-3", "stage:lost-things:4",
                  "hollis-tale", "chapter-2"):
            self.assertEqual(conds.check(c, QUESTS, FLAGS), [], c)

    def test_flag_typo_fails_with_the_closest(self):
        errs = conds.check("hollis-tales", QUESTS, FLAGS)
        self.assertEqual(errs, ['"hollis-tales" is not a flag in story/flags.json (closest: "hollis-tale")'])

    def test_unknown_quest(self):
        self.assertIn('no quest "lost-thing"', conds.check("done:lost-thing", QUESTS, FLAGS)[0])

    def test_stage_out_of_range(self):
        self.assertIn("stages run 0-4", conds.check("stage:lost-things:5", QUESTS, FLAGS)[0])
        self.assertIn("a <= b", conds.check("stage:lost-things:3-1", QUESTS, FLAGS)[0])


class States(unittest.TestCase):
    def test_holds(self):
        st = {"lost-things": 4}
        self.assertTrue(conds.holds("stage:lost-things:4", st))
        self.assertFalse(conds.holds("stage:lost-things:1-3", st))
        self.assertTrue(conds.holds("active:lost-things", st))
        self.assertFalse(conds.holds("done:lost-things", st))
        self.assertTrue(conds.holds("done:lost-things", {"lost-things": "done"}))
        self.assertFalse(conds.holds("active:lost-things", {"lost-things": "off"}))

    def test_pellas_replies_never_show_five_at_once(self):
        # Pella's talk: two plain replies, "Seen anything" at stage 1-3 and at stage 4, and the way out
        replies = [None, None, "stage:lost-things:1-3", "stage:lost-things:4", None]
        self.assertEqual(conds.most_at_once(replies, QUESTS), 4)

    def test_orwyn_worst_case_counts_the_flag_reply(self):
        replies = [None, None, "hollis-tale", None]
        self.assertEqual(conds.most_at_once(replies, QUESTS, "active:lost-things"), 4)

    def test_words(self):
        names = {"lost-things": "Lost Things"}
        self.assertEqual(conds.words("active:lost-things", names), "While Lost Things is on (active:lost-things)")
        self.assertEqual(conds.words("stage:lost-things:1-3", names), "While Lost Things is at steps 1-3 (stage:lost-things:1-3)")
        self.assertEqual(conds.words(None), "Otherwise (no condition)")


class Vectors(unittest.TestCase):
    """The shared cases (cond-vectors.json) that game-v2/core/cond.js also runs: the engine and the compiler agree."""
    @classmethod
    def setUpClass(cls):
        import json, os
        with open(os.path.join(helpers.TESTS, "cond-vectors.json"), encoding="utf-8") as f:
            cls.v = json.load(f)

    def test_every_case(self):
        for i, c in enumerate(self.v["cases"]):
            got = conds.evaluate(c["when"], self.v["states"][c["state"]], self.v["quests"])
            self.assertEqual(got, c["want"], f"case {i}: {c['when']!r} in {c['state']}")

    def test_every_bad_form_throws(self):
        for bad in self.v["bad"]:
            with self.assertRaises(ValueError, msg=bad):
                conds.evaluate(bad, self.v["states"]["base"], self.v["quests"])

    def test_new_forms_parse(self):
        self.assertEqual(conds.parse("not:used:oak-shield"), ("not", ("used", "oak-shield")))
        self.assertEqual(conds.parse("has:brass-key"), ("has", "brass-key"))
        self.assertEqual(conds.parse("armed"), ("armed",))
        self.assertEqual(conds.parse("gold:5"), ("gold", 5))
        self.assertEqual(conds.feature("not:morning"), "cond:not")

    def test_new_forms_check(self):
        self.assertEqual(conds.check("not:morning", QUESTS, {"morning"}), [])
        self.assertIn("is not a flag", conds.check("not:mornin", QUESTS, {"morning"})[0])
        self.assertIn('no item "rope"', conds.check("has:rope", QUESTS, FLAGS, items={"brass-key"})[0])
        self.assertIn("no one-time", conds.check("used:x", QUESTS, FLAGS, used_ids={"oak-shield"})[0])
        self.assertEqual(conds.check("not:stage:lost-things:0", QUESTS, FLAGS), [])

    def test_not_of_a_stage_in_the_worst_case(self):
        self.assertFalse(conds.holds("not:stage:lost-things:4", {"lost-things": 4}))
        self.assertTrue(conds.holds("not:stage:lost-things:4", {"lost-things": 2}))


if __name__ == "__main__":
    unittest.main()
