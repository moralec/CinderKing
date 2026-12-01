"""fit.py, the box measure (D5): known pages, and the golden table once measured in the old game's own js/talkbox.js.
The model is the old game's box; since design compiler-any-game (RD4) its verdicts are warnings only."""
import json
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


class Golden(unittest.TestCase):
    """Heights measured headless in the old game's js/talkbox.js and kept in tests/golden_pages.json (the harness that
    measured them went with the old builds; it is on the branch prologue-frozen)."""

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


if __name__ == "__main__":
    unittest.main()
