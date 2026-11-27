"""fit.py, the box measure (D5): known pages, and the golden table measured in the game's own js/talkbox.js."""
import json
import os
import tempfile
import unittest

import helpers
import fit

IF_I_KNEW = ("If I knew that, I'd have fetched them myself. The wind went every which way last night. "
             "Try the edges of the village, where things fetch up.")
RATS = "Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with it."


class KnownPages(unittest.TestCase):
    def test_orwyn_if_i_knew_is_too_tall_as_one_page_with_three_replies_and_a_face(self):
        m = fit.measure(IF_I_KNEW, "Orwyn", face=True, replies=3)
        self.assertLess(m["y0"], fit.MIN_TOP)                    # off the top with the face
        verdict, drawn = fit.fit(IF_I_KNEW, "Orwyn", face=True, replies=3)
        self.assertEqual(verdict, "face-dropped")                 # the game drops the face: a warning
        self.assertFalse(drawn["face"])

    def test_orwyn_if_i_knew_with_four_replies_fails_and_the_split_is_the_scripts_two_pages(self):
        self.assertEqual(fit.fit(IF_I_KNEW, "Orwyn", face=True, replies=4)[0], "fail")
        split = fit.suggest_split(IF_I_KNEW, "Orwyn", face=True, replies=4)
        self.assertEqual(split, ["If I knew that, I'd have fetched them myself.",
                                 "The wind went every which way last night. Try the edges of the village, where things fetch up."])
        self.assertEqual(' '.join(split), IF_I_KNEW)               # a split keeps the words

    def test_orwyn_if_i_knew_fits_as_two_pages(self):
        a, b = "If I knew that, I'd have fetched them myself.", IF_I_KNEW[len("If I knew that, I'd have fetched them myself. "):]
        self.assertEqual(fit.fit(a, "Orwyn", face=True, replies=0)[0], "ok")
        for n in (3, 4):
            verdict, m = fit.fit(b, "Orwyn", face=True, replies=n)
            self.assertEqual(verdict, "ok", n)
            self.assertTrue(m["face"])
        self.assertEqual(fit.measure(b, "Orwyn", face=True, replies=4)["h"], 138)   # top at y = 2: just fits

    def test_pella_rats_with_four_replies_fits_with_the_face(self):
        verdict, m = fit.fit(RATS, "Pella", face=True, replies=4)
        self.assertEqual(verdict, "ok")
        self.assertTrue(m["face"])
        self.assertEqual(m["rows"], ["Pella", "Rats.", "Big ones, by the sound", "of it.", "Don't you go down",
                                     "there; I'll deal with it."])

    def test_pella_rats_with_five_replies_fits_neither_way(self):
        self.assertEqual(fit.fit(RATS, "Pella", face=True, replies=5)[0], "fail")

    def test_the_old_box_without_the_long_page_block_cannot_show_pellas_rats_with_four_replies(self):
        self.assertEqual(fit.fit(RATS, "Pella", face=True, replies=4, model="v1")[0], "fail")

    def test_lowercase_sentence_joins_back(self):
        self.assertEqual(fit.sentences("Bread and a heel of cheese. On the house... this once."),
                         ["Bread and a heel of cheese.", "On the house... this once."])

    def test_rows_beside_the_face_are_four_after_the_name(self):
        m = fit.measure("aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj kkkk llll mmmm", "X", face=True)
        # rows 1-4 of the words use 22 letters (beside the face), the rest 29 (28 indented)
        self.assertEqual(m["rows"][1:], ["aaaa bbbb cccc dddd", "eeee ffff gggg hhhh", "iiii jjjj kkkk llll", "mmmm"])

    def test_no_replies_box_is_at_least_44(self):
        self.assertEqual(fit.measure("Hi.", None, face=False, replies=0)["h"], 44)

    def test_reply_width(self):
        self.assertTrue(fit.reply_fits("x" * 29))
        self.assertFalse(fit.reply_fits("Hollis told me about the dragon"))     # 31 letters

    def test_constants_come_from_the_build(self):
        if not helpers.have_build(helpers.CK96A):
            self.skipTest("no CK96A build")
        with open(os.path.join(helpers.CK96A, "js", "talkbox.js")) as f:
            k = fit.read_constants(f.read())
        self.assertEqual(k, fit.DEFAULTS)


class Golden(unittest.TestCase):
    """Heights measured headless in the real js/talkbox.js (tests/golden_pages.json, from helpers.make_golden)."""

    def setUp(self):
        with open(helpers.GOLDEN, encoding="utf-8") as f:
            self.g = json.load(f)
        self.npcs = {n["name"]: n for n in self.g["npcs"]}

    def split(self, page):
        name, sep, said = page.partition(": ")
        npc = self.npcs.get(name) if sep else None
        if not npc:
            return None, False, page
        return npc.get("short") or npc["name"], npc["id"] in self.g["faces"], said

    def test_fit_matches_the_game(self):
        for p in self.g["pages"]:
            name, face, said = self.split(p["page"])
            for model in ("v2", "v1"):
                want = p[model]
                verdict, m = fit.fit(said, name, face, p["replies"], model)
                with self.subTest(page=p["page"][:50], replies=p["replies"], model=model):
                    self.assertEqual(m["h"], want["h"])
                    self.assertEqual(m["face"], want["face"])
                    self.assertEqual(len(m["rows"]), want["rows"])

    def test_live_against_the_builds_talkbox(self):
        """When node and the builds are here, measure again with the code itself (catches a changed talkbox.js)."""
        cases, npcs, faces = helpers.golden_cases()
        with tempfile.TemporaryDirectory() as d:
            for model, build in (("v2", helpers.CK148_BUILD), ("v1", helpers.CK96A)):
                got = helpers.node_measure(os.path.join(build, "js", "talkbox.js"), cases, npcs, faces, d)
                if got is None:
                    self.skipTest("node or the build is not here")
                for c, g in zip(cases, got):
                    name, face, said = self.split(c["page"])
                    m = fit.fit(said, name, face, c["replies"], model)[1]
                    with self.subTest(page=c["page"][:50], model=model):
                        self.assertEqual((m["h"], m["face"]), (g["h"], g["face"]))


if __name__ == "__main__":
    unittest.main()
