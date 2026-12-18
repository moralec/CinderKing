"""compile.py: string classes and the error format (D2, D12), coverage, conditions, ids and the old box's warnings, on the
Prologue's own sheet (story/sheets/P.json) with one thing changed at a time. What the game has is asked of
sources.Sources over cinderking/data and story/quests.json."""
import copy
import json
import os
import tempfile
import unittest

import helpers
import compile as C
import quote
import sheet

SHEET_P = os.path.join(helpers.ROOT, "story", "sheets", "P.json")
load = helpers.load


class Sheet(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.src = helpers.sources()
        cls.sheet = load(SHEET_P)
        cls.script = C.load_script(helpers.ROOT, cls.sheet)
        cls.titles = [t["title"] for t in load(os.path.join(helpers.ROOT, "story", "titles.json"))["titles"]]
        cls.flags = load(os.path.join(helpers.ROOT, "story", "flags.json"))["flags"]

    def compile(self, sh=None, script=None):
        sh = sh or self.sheet
        self.assertEqual(sheet.validate(sh), [])
        c = C.Compiler(sh, script or self.script, self.titles, self.flags, self.src)
        c.root = helpers.ROOT
        c.run()
        return c

    def scene(self, sh, n):
        return next(s for s in sh["scenes"] if s["scene"] == n)

    def test_the_sheet_compiles_clean(self):
        c = self.compile()
        self.assertEqual((c.errors, c.holds, c.unplaced), ([], [], []))

    def test_d12_error_format(self):
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 1)["people"]["pella-thrushcombe"]["talks"][0]["replies"][0]["say"] = "Seen anything of Orwyn's ?"
        c = self.compile(sh)
        err = [e for e in c.errors if e.startswith("scenes[1].people.pella-thrushcombe.talks[0].replies[0]: ")]
        self.assertEqual(len(err), 1, c.errors)
        self.assertIn('"Seen anything of Orwyn\'s ?" is not in the script or story/BOOKS.md', err[0])
        self.assertTrue(err[0].endswith('(closest: "Seen anything of Orwyn\'s?", Scene 1)'), err[0])

    def test_a_page_not_in_the_script(self):
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 0)["people"]["elder-maren"]["lines"][0]["lines"][0] = "Brindlemere has stood by its pond for two hundred years."
        c = self.compile(sh)
        self.assertTrue(any(e.startswith('scenes[0].people.elder-maren.lines[0].lines[0]: "Brindlemere has stood by its pond for '
                                         'two hundred years." is not in the script') and
                            '(closest: "Brindlemere has stood by its pond for three hundred years.", Scene 0)' in e
                            for e in c.errors), c.errors)

    def test_new_text_is_listed(self):
        c = self.compile()
        # the finds' journal is quoted from the script now (one updating paragraph, the author, 9 Dec), not new text
        self.assertIn("The shield and the draught are found. Only the little brass key is still missing, and it matters most: it was my father's.",
                      {t for _, t, _ in c.quotes})
        self.assertIn(("scenes[3].people.elder-maren.lines[0].lines[0]", "So your father's things have come to you. Well. Well, well.", None), c.new)

    def test_the_strings_from_the_old_game_are_quotes(self):
        """The strings the old builds supplied are quotes of story/drafts/FROM-THE-OLD-GAME.md like any other quote."""
        c = self.compile()
        quoted = {t for _, t, _ in c.quotes}
        for t in ("My sister Greta hunts in Pinewatch. Tell her to write.", "Pella at the Brass Kettle looks worried about something.",
                  "It is still down there. I can hear it chewing.", "Bless you.", "Rats in the Kettle", "the Ham Thief"):
            self.assertIn(t, quoted)
        self.assertIn("story/drafts/FROM-THE-OLD-GAME.md", self.script.sources)

    def test_a_new_from_must_quote_the_script(self):
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 2)["quests"]["lost-things"]["steps"]["2"]["log"]["from"] = "the keys."
        c = self.compile(sh)
        self.assertTrue(any(e.startswith('scenes[2].quests.lost-things.steps.2.log.from: "the keys." is not in the script')
                            for e in c.errors), c.errors)

    def test_unplaced_speech_fails(self):
        sh = copy.deepcopy(self.sheet)
        del self.scene(sh, 0)["omit"]
        c = self.compile(sh)
        self.assertEqual(len(c.unplaced), 1)
        self.assertEqual(c.unplaced[0].speaker, "Mabel Fenn")
        self.assertIn("unplaced speech (Mabel Fenn)", " ".join(c.errors))
        self.assertIn("'The shop opens as usual'", " ".join(c.errors))

    def test_unplaced_narration_fails(self):
        sh = copy.deepcopy(self.sheet)
        del self.scene(sh, 2)["generated"]
        c = self.compile(sh)
        self.assertTrue(c.unplaced)
        self.assertTrue(all(s.kind == "narration" and s.scene == 2 for s in c.unplaced), c.unplaced)
        self.assertTrue(any("Two more to find" in s.text for s in c.unplaced), c.unplaced)

    def test_coverage_checks_only_the_scenes_the_sheet_covers(self):
        c = self.compile()
        self.assertEqual(c.scenes, list(range(8)))
        # with Scene 7 left out of the sheet, none of its lines is asked for
        sh = copy.deepcopy(self.sheet)
        sh["scenes"] = [s for s in sh["scenes"] if s["scene"] != 7]
        c = self.compile(sh)
        self.assertNotIn(7, c.scenes)
        self.assertFalse([s for s in c.unplaced if s.scene == 7])
        # with Scene 7 in the sheet and empty, its lines are unplaced
        sh["scenes"].append({"scene": 7})
        c = self.compile(sh)
        self.assertTrue([s for s in c.unplaced if s.scene == 7])

    def test_flag_typo_fails(self):
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 1)["people"]["orwyn"]["talks"][0]["replies"][2]["when"] = "hollis-tales"
        c = self.compile(sh)
        self.assertIn('scenes[1].people.orwyn.talks[0].replies[2].when: "hollis-tales" is not a flag in story/flags.json '
                      '(closest: "hollis-tale")', c.errors)

    def test_stage_beyond_the_quest_fails(self):
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 1)["people"]["mabel-fenn"]["lines"][0]["when"] = "stage:lost-things:1-5"
        c = self.compile(sh)
        self.assertTrue(any("stages run 0-4" in e for e in c.errors), c.errors)

    def test_unknown_person_and_item(self):
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 3)["people"]["orwin"] = self.scene(sh, 3)["people"].pop("orwyn")
        self.scene(sh, 3)["quests"]["lost-things"]["steps"]["4"]["gives"] = ["brass-key", "moonpetal"]
        c = self.compile(sh)
        self.assertIn('scenes[3].people.orwin: no person "orwin" in the cast (the game folder\'s data/cast.json) or the sheet\'s '
                      'new people', c.errors)
        self.assertIn('scenes[3].quests.lost-things.steps.4.gives: no quest item "moonpetal"', c.errors)

    def test_hold_on_open_text(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = helpers.scratch_root(tmp)
            with open(os.path.join(root, self.sheet["script"]), "a", encoding="utf-8") as f:
                f.write("\n## Scene 9. Test\n\n*Under them, a note: \"For the road. - [[OPEN: D.]]\"*\n")
            script = C.load_script(root, self.sheet)
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 3)["defer"] = [{"quote": "For the road. - D.", "card": "CK-149"}]
        c = self.compile(sh, script)
        self.assertEqual(len(c.holds), 1)
        self.assertIn("[[OPEN: ...]] in Scene 9", c.holds[0])

    def test_an_overlong_reply_is_a_warning_by_the_old_box(self):
        """RD4: the old game's box is narrower than the engine's, so its verdict is a warning, with or without "wide"."""
        want = 'by the old game\'s box the reply "Hollis told me about the dragon" is too long (31 letters, it holds 29)'
        c = self.compile()
        hit = [w for w in c.fit if want in w]
        self.assertEqual(len(hit), 1, c.fit)
        self.assertIn("(let through: ", hit[0])
        sh = copy.deepcopy(self.sheet)
        del self.scene(sh, 1)["people"]["orwyn"]["talks"][0]["replies"][2]["wide"]
        c = self.compile(sh)
        self.assertEqual(c.errors, [])
        self.assertIn('scenes[1].people.orwyn.talks[0].replies[2]: ' + want, c.fit)

    def test_a_page_too_tall_is_a_warning_with_a_split(self):
        sh = copy.deepcopy(self.sheet)
        r = self.scene(sh, 1)["people"]["orwyn"]["talks"][0]["replies"][0]
        r["pages"] = [" ".join(r["pages"])]          # Orwyn's two pages as one
        c = self.compile(sh)
        self.assertEqual(c.errors, [])
        # Orwyn's (Pella's four spot hints count as seven replies to the old box, which never shows them together: not this test's)
        tall = [w for w in c.fit if "too tall" in w and "people.orwyn" in w]
        self.assertEqual(len(tall), 1, c.fit)
        self.assertIn("by the old game's box it is too tall even without the face", tall[0])
        self.assertIn("split: [\"If I knew that, I'd have fetched them myself.\", 'The wind went every which way", tall[0])

    def test_face_dropped_is_a_warning(self):
        c = self.compile()
        self.assertTrue(any("by the old game's box it fits only without the face" in w for w in c.fit), c.fit)
        self.assertFalse([w for w in c.warnings if "old game's box" in w])     # they have their own list

    def test_order_later_scene_first(self):
        c = self.compile()
        orwyn = [t.get("when") for t in c.model["people"]["orwyn"]["talk"]]
        self.assertEqual(orwyn[-2:], ["done:lost-things", "active:lost-things"])
        pella = c.model["people"]["pella-thrushcombe"]["talk"]
        self.assertIsNone(pella[-1].get("when"))                    # the talk with no condition goes last
        self.assertTrue(all(t.get("when") for t in pella[:-1]))
        self.assertEqual([r["say"] for r in pella[-1]["replies"]][-3:],
                         ["Seen anything of Orwyn's?", "Seen anything of Orwyn's?", "See you, Pella"])


class SheetSchema(unittest.TestCase):
    def test_unknown_keys_and_version(self):
        errs = sheet.validate({"sheet": 1, "chapter": "P", "script": "x", "scenes": [{"scene": 0, "peeple": {}}]})
        self.assertIn('sheet: version 1, this compiler reads "sheet": 2 or 3', errs)
        self.assertTrue(any('unknown key "peeple"' in e for e in errs))

    def test_versions_2_and_3_are_read(self):
        for v in (2, 3):
            self.assertEqual(sheet.validate({"sheet": v, "chapter": "P", "script": "x", "scenes": []}), [])

    def test_the_prologue_sheet_is_valid(self):
        sh = load(SHEET_P)
        self.assertEqual(sh["sheet"], 3)
        self.assertEqual(sheet.validate(sh), [])


class QuotableJson(unittest.TestCase):
    """A quotable .json source (a data file): each string is one paragraph; a quote never spans two (27 Nov)."""
    def test_strings_quotable_one_by_one(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "script.md"), "w") as f:
                f.write("## Scene 1. One\n\n**Pella:** Morning.\n")
            with open(os.path.join(d, "old.json"), "w") as f:
                json.dump({"a": ["Bless you. Supper is on the house.", {"b": "It is still *down* there."}], "n": 3}, f)
            s = C.load_script(d, {"script": "script.md", "quotable": ["old.json"]})
        self.assertEqual(s.find("Bless you.")[0], "quote")
        self.assertEqual(s.find("It is still down there.")[0], "quote")
        self.assertEqual(s.find('house." , {"b"')[0], "missing")
        self.assertEqual(s.find("on the house. It is still")[0], "missing")
        self.assertEqual(s.sources, ["old.json"])


if __name__ == "__main__":
    unittest.main()
