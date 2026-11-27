"""compile.py and emit_phaser.py: string classes and the error format (D2, D12), coverage, conditions, ids,
capabilities (D6) and merging (D4), on the Prologue sheet with one thing changed at a time."""
import copy
import json
import os
import tempfile
import unittest

import helpers
import compile as C
import emit_phaser as E
import quote
import sheet


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


@unittest.skipUnless(helpers.have_build(helpers.CK96A), "CK96A build not here")
class Sheet(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.build = E.Build(helpers.CK96A)
        cls.sheet = load(helpers.SHEET)
        with open(helpers.SCRIPT, encoding="utf-8") as f:
            cls.script_text = f.read()
        cls.titles = [t["title"] for t in load(os.path.join(helpers.ROOT, "story", "titles.json"))["titles"]]
        cls.flags = load(os.path.join(helpers.ROOT, "story", "flags.json"))["flags"]

    def compile(self, sh=None, script_text=None):
        sh = sh or self.sheet
        self.assertEqual(sheet.validate(sh), [])
        c = C.Compiler(sh, quote.Script(script_text or self.script_text), self.titles, self.flags, self.build)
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
        self.assertIn('scenes[1].people.pella-thrushcombe.talks[0].replies[0]: "Seen anything of Orwyn\'s ?" is not in '
                      'the script (closest: "Seen anything of Orwyn\'s?", Scene 1)', c.errors)

    def test_a_page_not_in_the_script(self):
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 3)["people"]["elder-maren"]["lines"][0]["lines"][0] = "Your father's key? Well, well."
        c = self.compile(sh)
        self.assertTrue(any(e.startswith('scenes[3].people.elder-maren.lines[0].lines[0]: "Your father\'s key? Well, well." '
                                         'is not in the script (closest: "Your father\'s key? Well. Well, well.", Scene 3)')
                            for e in c.errors), c.errors)

    def test_new_and_kept_are_listed(self):
        c = self.compile()
        self.assertIn(("scenes[3].items.moonpetal-draught.desc", "A little bottle of Orwyn's moonpetal draught.", None), c.new)
        self.assertIn(("scenes[2].quests.lost-things.steps.3.journal", "I found the key.", "the key."), c.new)
        self.assertIn(("scenes[0].people.mabel-fenn.lines[0].lines[1]", "My sister Greta hunts in Pinewatch. Tell her to write."), c.kept)

    def test_kept_needs_a_build_value(self):
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 0)["people"]["mabel-fenn"]["lines"][0]["lines"].append({"kept": True})   # Mabel has 3 lines
        c = self.compile(sh)
        self.assertIn("scenes[0].people.mabel-fenn.lines[0].lines[3]: kept, but the build has no value here", c.errors)

    def test_a_new_from_must_quote_the_script(self):
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 2)["quests"]["lost-things"]["steps"]["3"]["journal"]["from"] = "the keys."
        c = self.compile(sh)
        self.assertTrue(any(e.startswith('scenes[2].quests.lost-things.steps.3.journal.from: "the keys." is not in the script')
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
        self.assertEqual(sorted(s.text for s in c.unplaced),
                         ["A little bottle of moonpetal draught, glinting in the grass. One more to find.",
                          "Orwyn's oak shield, half in the reeds. Two more to find."])

    def test_coverage_checks_only_the_scenes_the_sheet_covers(self):
        # Scenes 4-7 have many spans and no sheet entry: they are not checked
        c = self.compile()
        self.assertEqual(c.scenes, [0, 1, 2, 3])
        sh = copy.deepcopy(self.sheet)
        sh["scenes"].append({"scene": 4})
        c = self.compile(sh)
        self.assertTrue(c.unplaced and all(s.scene == 4 for s in c.unplaced))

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
        self.assertIn('scenes[3].people.orwin: no person "orwin" in the build or the sheet\'s new people', c.errors)
        self.assertIn('scenes[3].quests.lost-things.steps.4.gives: no quest item "moonpetal"', c.errors)

    def test_hold_on_open_text(self):
        script = self.script_text + "\n## Scene 9. Test\n\n*Under them, a note: \"For the road. - [[OPEN: D.]]\"*\n"
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 3)["defer"] = [{"quote": "For the road. - D.", "card": "CK-149"}]
        c = self.compile(sh, script)
        self.assertEqual(len(c.holds), 1)
        self.assertIn("[[OPEN: ...]] in Scene 9", c.holds[0])

    def test_an_overlong_reply_fails_unless_let_through(self):
        sh = copy.deepcopy(self.sheet)
        del self.scene(sh, 1)["people"]["orwyn"]["talks"][0]["replies"][2]["wide"]
        c = self.compile(sh)
        self.assertIn('scenes[1].people.orwyn.talks[0].replies[2]: the reply "Hollis told me about the dragon" is 31 '
                      'letters, the box holds 29', c.errors)
        self.assertFalse([w for w in self.compile().warnings if "letters" in w and "let through" not in w])

    def test_a_page_too_tall_fails_with_a_split(self):
        sh = copy.deepcopy(self.sheet)
        r = self.scene(sh, 1)["people"]["orwyn"]["talks"][0]["replies"][0]
        r["pages"] = [" ".join(r["pages"])]          # Orwyn's two pages as one, with four replies
        c = self.compile(sh)
        err = [e for e in c.errors if "too tall" in e]
        self.assertEqual(len(err), 1, c.errors)
        self.assertIn("split: [\"If I knew that, I'd have fetched them myself.\", 'The wind went every which way", err[0])

    def test_face_dropped_is_a_warning(self):
        c = self.compile()
        self.assertTrue(any("fits only without the face" in w and "A little bottle?" in w for w in c.warnings))

    def test_capabilities_against_ck96a(self):
        have, _ = E.detect(self.build)
        for f in ("cond:active", "cond:stage", "talk-list", "reply-when", "lines-when", "long-page", "quest-before",
                  "step-journal", "step-received", "giver-talks", "fetch-counter-words"):
            self.assertFalse(have[f], f)
        for f in ("cond:done", "cond:flag", "cond:chapter", "found-all", "gates"):
            self.assertTrue(have[f], f)
        self.assertEqual(self.build.talk_schema(), "object")

    def test_capabilities_against_the_ck148_build(self):
        if not helpers.have_build(helpers.CK148_BUILD):
            self.skipTest("no CK-148 build")
        have, _ = E.detect(E.Build(helpers.CK148_BUILD))
        self.assertTrue(all(v for k, v in have.items() if k not in ("place", "gives_quest", "things", "locks", "events")), have)

    def test_code_only_sections_are_needs_code(self):
        sh = copy.deepcopy(self.sheet)
        self.scene(sh, 3)["events"] = [{"set-flag": "chest-open"}]
        c = self.compile(sh)
        self.assertIn("events", [n["feature"] for n in c.needs_code()])

    def test_order_later_scene_first(self):
        c = self.compile()
        orwyn = c.model["people"]["orwyn"]["talk"]
        self.assertEqual([t.get("when") for t in orwyn], ["done:lost-things", "active:lost-things"])
        pella = c.model["people"]["pella-thrushcombe"]["talk"]
        self.assertEqual([t.get("when") for t in pella], ["done:lost-things", None])
        self.assertEqual([r["say"] for r in pella[1]["replies"]],
                         ["What's that noise downstairs?", "Anything to eat?", "Seen anything of Orwyn's?",
                          "Seen anything of Orwyn's?", "See you, Pella"])

    def test_writes_all_outputs(self):
        c = self.compile()
        c.sheet_path, c.owned_path = os.path.relpath(helpers.SHEET, helpers.ROOT), None
        with tempfile.TemporaryDirectory() as d:
            self.assertTrue(C.write_outputs(c, d, "P", helpers.CK96A))
            for name in ("data/world.json", "data/journal.json", "world.edits.json", "journal.edits.json", "diff.txt",
                         "expect.json", "report.md", "P.owned.json"):
                self.assertTrue(os.path.exists(os.path.join(d, name)), name)

    def test_a_failed_compile_writes_only_the_report(self):
        sh = copy.deepcopy(self.sheet)
        del self.scene(sh, 0)["omit"]
        c = self.compile(sh)
        c.sheet_path, c.owned_path = os.path.relpath(helpers.SHEET, helpers.ROOT), None
        with tempfile.TemporaryDirectory() as d:
            self.assertFalse(C.write_outputs(c, d, "P", helpers.CK96A))
            self.assertEqual(os.listdir(d), ["report.md"])


class Merging(unittest.TestCase):
    def test_ordered_merge_places_new_keys_before_the_next_known_key(self):
        base = {"id": 1, "giver": 2, "wait": 3, "found_all": 4}
        got = E.ordered_merge(base, [("wait", E.DELETE), ("before", "b"), ("found_all", "f")])
        self.assertEqual(list(got), ["id", "giver", "before", "found_all"])
        step = {"type": 1, "gives": 2, "pages": 3}
        self.assertEqual(list(E.ordered_merge(step, [("gives", 2), ("received", "r"), ("pages", 3)])),
                         ["type", "gives", "received", "pages"])
        self.assertEqual(list(E.ordered_merge({"pages": 1}, [("pages", 1), ("journal", "j")])), ["pages", "journal"])

    def test_merge_entries_keeps_untagged_build_entries_after(self):
        chapter = [{"when": "stage:q:1-3", "lines": ["hint"]}]
        build = [{"done": "a", "lines": ["x"]}, {"when": "stage:q:1-3", "lines": ["old hint"]}]
        merged, kept, replaced = E.merge_entries(chapter, build, set())
        self.assertEqual(merged, [chapter[0], build[0]])
        self.assertEqual(replaced, [build[1]])

    def test_owned_entries_are_replaced_even_when_the_condition_changed(self):
        chapter = [{"when": "stage:q:2-3", "lines": ["hint"]}]
        build = [{"when": "stage:q:1-3", "lines": ["old hint"]}, {"done": "a", "lines": ["x"]}]
        merged, _, _ = E.merge_entries(chapter, build, {"stage:q:1-3"})
        self.assertEqual(merged, [chapter[0], build[1]])

    def test_an_entry_without_a_condition_goes_last(self):
        chapter = [{"greet": ["hi"]}, {"when": "done:q", "greet": ["bye"]}]
        build = [{"when": "chapter-2", "greet": ["later"]}]
        merged, _, _ = E.merge_entries(chapter, build, set())
        self.assertEqual([E.cond_of(e) for e in merged], ["done:q", "chapter-2", None])


class SheetSchema(unittest.TestCase):
    def test_unknown_keys_and_version(self):
        errs = sheet.validate({"sheet": 1, "chapter": "P", "script": "x", "scenes": [{"scene": 0, "peeple": {}}]})
        self.assertIn('sheet: version 1, this compiler reads "sheet": 2', errs)
        self.assertTrue(any('unknown key "peeple"' in e for e in errs))

    def test_the_prologue_sheet_is_valid(self):
        self.assertEqual(sheet.validate(load(helpers.SHEET)), [])


if __name__ == "__main__":
    unittest.main()


class QuotableJson(unittest.TestCase):
    """A quotable .json source (an old build's data): each string is one paragraph; a quote never spans two (27 Nov)."""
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
