"""No old build (design compiler-any-game, phase 2): sources.Sources answers from the game folder what an old build of the
game used to answer, and the quests are declared once, in story/quests.json. The byte gate with no old build on the machine
(`sources.no-build`) is test_gate.Gate.test_bytes."""
import copy
import json
import os
import tempfile
import unittest

import helpers
import sheet
import sources

INSTALLED = os.path.join(helpers.CONTENT, "data", "story", "P.json")
SAVES = os.path.join(helpers.ROOT, "tests", "saves")
load = helpers.load


class Calls(unittest.TestCase):
    """sources.calls: each call of Sources returns the listed shape, on the sample game and on CinderKing."""
    def test_the_sample_game(self):
        s = helpers.sources(helpers.SAMPLE, helpers.SAMPLE_SOURCES)
        self.assertEqual(s.npc("keeper-wren"), {"id": "keeper-wren", "name": "Keeper Wren", "face": True})
        self.assertIsNone(s.npc("pella-thrushcombe"))
        q = s.quest("sample-errand")
        self.assertEqual((q["id"], q["kind"], q["chapter"], q["pack"], q["giver"]), ("sample-errand", "side", "S", "S", "keeper-wren"))
        self.assertEqual([st["type"] for st in q["steps"]], ["talk", "fetch", "talk"])
        self.assertEqual(q["reward"], {"xp": 20, "gold": 5})
        self.assertIsNone(s.quest("cellar-rats"))
        self.assertEqual(s.quest_lengths(), {"sample-errand": 3, "sample-lamp": 2})
        self.assertEqual(s.item("wren-parcel")["id"], "wren-parcel")
        self.assertIsNone(s.item("brass-key"))
        self.assertEqual(s.people(), ["keeper-wren"])
        self.assertIn("wren-parcel", s.item_ids())
        self.assertIn("rapier", s.item_ids())                      # the rule items of data/srd/items.json
        self.assertIn("rat", s.monsters())
        self.assertEqual(s.covers(), [])
        self.assertEqual(s.speakers(), {"Keeper Wren", "Tamsin"})
        self.assertEqual(s.portraits, {"keeper-wren", "tamsin"})
        self.assertEqual(s.hero, {"id": "tamsin", "name": "Tamsin"})
        self.assertEqual((s.sounds, s.loops, s.overlays), (set(), set(), set()))
        self.assertEqual(s.moods, ["calm", "happy", "worried"])
        self.assertEqual(s.packs, [{"chapter": "S", "file": "data/story/S.json"},
                                   {"chapter": "S2", "file": "data/story/S2.json", "begins": "parcel-delivered"}])
        self.assertEqual(s.earlier("S"), [])
        self.assertEqual([p["chapter"] for p in s.others("S")], ["S2"])
        self.assertEqual([p["chapter"] for p in s.earlier("S2")], ["S"])

    def test_cinderking(self):
        s = helpers.sources()
        self.assertEqual(s.hero, {"id": "rowan", "name": "Rowan"})
        self.assertEqual(s.npc("pella-thrushcombe"), {"id": "pella-thrushcombe", "name": "Pella Thrushcombe", "short": "Pella", "face": True})
        self.assertEqual(len(s.people()), 21)    # the Prologue's five, and Chapter 1's Tobin, Hale and the Gravecaller (5 Dec), the two Risen who walk, and the Catacombs' eleven foes in sight (11 Dec; the last two keep the Warden's door)
        self.assertEqual(s.quest_lengths(), {"lost-things": 5, "the-restless-crypt": 6, "cellar-rats": 3, "hales-charm": 3, "watch-badges": 4})   # pellas-knight has no steps
        self.assertEqual(s.covers(), ["prologue", "ch1"])
        arena = {"arena-" + k for k in ("alert", "swing", "foe", "dice", "hit", "miss", "crit", "drink", "win", "blip", "lose")}   # action-battle addendum D, 7 Dec
        self.assertEqual((s.sounds, s.loops), ({"thunder", "thunder-near", "thunder-far", "bell", "door", "gate", "stone", "bell-back"} | arena, {"rain", "birdsong"}))
        self.assertEqual(s.overlays, {"storm", "storm-indoor", "storm-vista", "night", "night-room", "morning", "crypt"})
        self.assertIn("Pella", s.speakers())
        self.assertIn("Rowan", s.speakers())
        self.assertEqual([p["chapter"] for p in s.packs], ["P", "1"])
        self.assertEqual(s.place_of("P"), 0)
        self.assertIsNone(s.place_of("C1"))

    def test_the_listed_packs(self):
        """.earlier loads the packs listed before a chapter and stops on a missing one; .others leaves a missing one out."""
        with tempfile.TemporaryDirectory() as tmp:
            content = os.path.join(tmp, "content")
            os.makedirs(os.path.join(content, "data"))
            for name in os.listdir(os.path.join(helpers.SAMPLE, "data")):
                src = os.path.join(helpers.SAMPLE, "data", name)
                os.symlink(src, os.path.join(content, "data", name))
            os.remove(os.path.join(content, "data", "game.json"))
            game = load(os.path.join(helpers.SAMPLE, "data", "game.json"))

            def listed(packs):
                game["packs"] = packs
                with open(os.path.join(content, "data", "game.json"), "w", encoding="utf-8") as f:
                    json.dump(game, f)
                return sources.Sources(content, {})
            # a chapter whose pack is not in the folder (S3: the sample's own S2 is there since R5)
            s = listed([{"chapter": "S", "file": "data/story/S.json"}, {"chapter": "S3", "file": "data/story/S3.json", "begins": "s3"}])
            self.assertEqual([(p["chapter"], p["pack"]["chapter"]) for p in s.earlier("S3")], [("S", "S")])
            self.assertEqual(s.others("S"), [])
            self.assertEqual(s.left_out, [("S3", "data/story/S3.json")])
            self.assertEqual(s.packs[1]["begins"], "s3")
            # the sample's own two chapters: S2 sees S before it, and S sees S2 among the others
            s = listed([{"chapter": "S", "file": "data/story/S.json"}, {"chapter": "S2", "file": "data/story/S2.json", "begins": "parcel-delivered"}])
            self.assertEqual([(p["chapter"], p["pack"]["chapter"]) for p in s.earlier("S2")], [("S", "S")])
            self.assertEqual([p["chapter"] for p in s.others("S")], ["S2"])
            self.assertEqual(s.left_out, [])
            s = listed([{"chapter": "S0", "file": "data/story/S0.json"}, {"chapter": "S", "file": "data/story/S.json"}])
            with self.assertRaises(SystemExit) as e:
                s.earlier("S")
            self.assertIn("data/story/S0.json", str(e.exception))
            with self.assertRaises(SystemExit) as e:
                listed([{"chapter": "S", "file": "data/story/S.json"}, {"chapter": "S", "file": "data/story/S2.json"}])
            self.assertIn('lists the chapter "S" twice', str(e.exception))
            for bad in sources.FROM_KEYS:
                with self.assertRaises(SystemExit) as e:
                    listed([{"chapter": "S", "file": "data/story/S.json"}, {"chapter": bad, "file": "data/story/x.json"}])
                self.assertIn(f'may not be called "{bad}"', str(e.exception))

    def test_no_game_folder(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(SystemExit) as e:
                sources.Sources(tmp, {})
            self.assertIn("data/game.json", str(e.exception).replace(os.sep, "/"))


class QuestSchema(unittest.TestCase):
    """quest.schema: one failing quests.json for each rule; and CinderKing's own passes."""
    GOOD = {"quests": 1, "list": {"errand": {"name": "The Errand", "kind": "side", "chapter": "P", "pack": "P", "giver": "orwyn",
                                             "reward": {"xp": 5, "gold": 1},
                                             "steps": [{"type": "talk", "npc": "orwyn"}, {"type": "fetch"}, {"type": "open"},
                                                       {"type": "defeat", "monster": "rat", "as": {"new": "the Rat"}}]},
                                  "from-a-draft": {"kind": "side", "chapter": 1, "pack": "C1", "from": "story/drafts/X.md"}}}

    def errs(self, change, packs=("P", "C1")):
        d = copy.deepcopy(self.GOOD)
        change(d["list"])
        return sheet.validate_quests(d, list(packs))

    def test_the_good_one_and_cinderkings_own_pass(self):
        self.assertEqual(sheet.validate_quests(self.GOOD, ["P", "C1"]), [])
        self.assertEqual(sheet.validate_quests(load(os.path.join(helpers.ROOT, "story", "quests.json")), ["P", "1"]), [])
        self.assertEqual(sheet.validate_quests(load(os.path.join(helpers.SAMPLE_SOURCES, "story", "quests.json")), ["S", "S2"]), [])
        self.assertEqual(sheet.validate_quests(None, ["P"]), [])       # a game with no quests needs no file

    def test_each_rule(self):
        cases = [
            (lambda L: L["errand"].pop("name"), 'errand: missing "name"'),
            (lambda L: L["from-a-draft"].update(name="A Name"), 'from-a-draft.name: a quest with "from" takes its name from that draft'),
            (lambda L: L["from-a-draft"].update(giver="orwyn"), 'from-a-draft.giver: a quest with "from" takes its giver from that draft'),
            (lambda L: L["errand"].update(kind="big"), "errand.kind: 'big'; a quest's kind is \"main\" or \"side\""),
            (lambda L: L["errand"].pop("pack"), 'errand: missing "pack"'),
            (lambda L: L["errand"].update(pack="C9"), 'errand.pack: "C9" is not a chapter listed in `packs` of data/game.json'),
            (lambda L: L["errand"]["steps"].__setitem__(1, {"npc": "orwyn"}), 'errand.steps[1]: a step needs "type"'),
            (lambda L: L["errand"]["steps"][3].pop("monster"), 'errand.steps[3]: a defeat step needs "monster"'),
            (lambda L: L["errand"]["steps"][0].pop("npc"), 'errand.steps[0]: a talk step needs "npc"'),
            (lambda L: L["errand"].pop("chapter"), "errand.chapter: expected a string or a whole number"),
            (lambda L: L["errand"].update(reward={"xp": "lots"}), "errand.reward: expected"),
            (lambda L: L["errand"].update(colour="red"), 'errand: unknown key "colour"'),
            (lambda L: L["errand"]["steps"][1].update(monster="rat"), 'errand.steps[1]: a fetch step has no "monster"'),
            (lambda L: L["from-a-draft"].update({"from": "~/x.md"}), "from-a-draft.from: expected the path of a draft under the game sources"),
        ]
        for change, want in cases:
            errs = self.errs(change)
            with self.subTest(want=want):
                self.assertEqual(len(errs), 1, errs)
                self.assertIn(want, errs[0])
                self.assertTrue(errs[0].startswith("story/quests.json: "), errs[0])

    def test_the_file_shape(self):
        self.assertTrue(sheet.validate_quests({"list": {}}, ["P"]))
        self.assertTrue(sheet.validate_quests({"quests": 1, "list": []}, ["P"]))


class Scratch(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name
        self.root = helpers.scratch_root(self.tmp)
        self.out = os.path.join(self.tmp, "out")

    def path(self, *parts):
        return os.path.join(self.root, *parts)

    def compile(self, *more):
        r = helpers.run_compile(self.out, root=self.root, more=("--saves", SAVES) + more, env=helpers.no_old_build(self.tmp))
        return r, r.stdout + r.stderr

    def stops(self, *words, more=()):
        r, said = self.compile(*more)
        self.assertEqual(r.returncode, 1, said)
        for w in words:
            self.assertIn(w, said)
        self.assertFalse(os.path.exists(os.path.join(self.out, "P.json")), "a stopped compile wrote a pack")
        return said

    def change_json(self, parts, fn):
        p = self.path(*parts)
        d = load(p)
        fn(d)
        with open(p, "w", encoding="utf-8") as f:
            json.dump(d, f, indent=1, ensure_ascii=False)

    def report(self):
        with open(os.path.join(self.out, "emit-engine-report.md"), encoding="utf-8") as f:
            return f.read()


class Quests(Scratch):
    def test_record_and_from(self):
        """quest.record: the Prologue's pack holds the four records, as today. quest.from: pellas-knight's record has the
        draft's name and giver, though story/quests.json writes neither."""
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        new, old = load(os.path.join(self.out, "P.json")), load(INSTALLED)
        self.assertEqual(new["quests"], old["quests"])
        self.assertEqual(list(new["quests"]), ["lost-things", "the-restless-crypt", "cellar-rats", "pellas-knight"])
        decl = load(self.path("story", "quests.json"))["list"]["pellas-knight"]
        self.assertNotIn("name", decl)
        self.assertNotIn("giver", decl)
        self.assertEqual(new["quests"]["pellas-knight"], {"name": "The Wooden Knight", "kind": "side", "chapter": "P", "giver": "rowan"})
        with open(self.path("story", "drafts", "KEEPSAKES.md"), encoding="utf-8") as f:
            draft = f.read()
        self.assertIn("- name: The Wooden Knight", draft)
        self.assertIn("- giver: rowan", draft)

    def test_undeclared(self):
        """quest.undeclared: a quest named in a scene and not declared stops the compile."""
        self.change_json(("story", "quests.json"), lambda d: d["list"].pop("lost-things"))
        self.stops('the quest "lost-things" is not declared: add it to story/quests.json')

    def test_a_bad_declaration_stops_the_compile(self):
        self.change_json(("story", "quests.json"), lambda d: d["list"]["cellar-rats"].update(kind="big"))
        self.stops("story/quests.json: cellar-rats.kind: 'big'")

    def test_a_quest_name_is_player_text(self):
        """A declared name is checked like every string: a quote of the script or of a quotable file, or declared new."""
        self.change_json(("story", "quests.json"), lambda d: d["list"]["cellar-rats"].update(name="Rats in the Kettel"))
        self.stops('story/quests.json: cellar-rats.name: "Rats in the Kettel" is not in the script')
        self.change_json(("story", "quests.json"), lambda d: d["list"]["cellar-rats"].update(name={"new": "Rats in the Kettel"}))
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        self.assertEqual(load(os.path.join(self.out, "P.json"))["quests"]["cellar-rats"]["name"], "Rats in the Kettel")
        self.assertIn('story/quests.json: cellar-rats.name: "Rats in the Kettel"', self.report())      # listed as new text


class Gone(Scratch):
    def test_sheet_gone(self):
        """sheet.gone: {"kept": true} and a scene quest with "new" each stop the compile and say what to write."""
        def kept(d):
            d["scenes"][0]["people"]["mabel-fenn"]["lines"][0]["lines"][1] = {"kept": True}
        self.change_json(("story", "sheets", "P.json"), kept)
        self.stops('scenes[0].people.mabel-fenn.lines[0].lines[1]: {"kept": true} is gone', "write the string itself")

    def test_scene_quest_new(self):
        def new(d):
            next(s for s in d["scenes"] if s.get("quests"))["quests"]["a-new-quest"] = {"new": True}
        self.change_json(("story", "sheets", "P.json"), new)
        self.stops('quests.a-new-quest.new: a scene no longer makes a quest: declare "a-new-quest" in story/quests.json')

    def test_outside(self):
        """sources.outside: a quotable path that leaves the game sources stops the compile."""
        for bad in ("~/x.json", "/etc/hostname", "../outside.md"):
            self.change_json(("story", "sheets", "P.json"), lambda d: d.__setitem__("quotable", d["quotable"][:3] + [bad]))
            self.stops(f'the sheet\'s quotable "{bad}" is outside the game sources')

    def test_options_old(self):
        """options.old: --emit phaser and --build x each stop with the branch's name; --emit engine is accepted."""
        for more in (("--emit", "phaser"), ("--build", "x")):
            said = self.stops(" ".join(more[:1]) if more[0] == "--build" else "--emit phaser", "is retired", "`prologue-frozen`", more=more)
            self.assertFalse(os.path.exists(os.path.join(self.out, "emit-engine-report.md")))
        r, said = self.compile("--emit", "engine")
        self.assertEqual(r.returncode, 0, said)
        for gone in ("--books", "--owned"):
            r, said = self.compile(gone, "x")
            self.assertEqual(r.returncode, 2, said)             # argparse: no such option

    def test_fit_warns(self):
        """fit.warns: a page made too tall in a scratch copy of the script (and of the sheet that quotes it) is a warning
        that says "by the old game's box", and the compile passes."""
        old = "If I knew that, I'd have fetched them myself."
        new = old + " The wind had it, lad, and the wind keeps what it takes." + " I have looked by the pond and under the bench." * 6
        for parts in (("story", "PROLOGUE-SCRIPT.md"), ("story", "sheets", "P.json")):
            helpers.edit(self.path(*parts), old, new, count=-1)
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        rep = self.report()
        part = rep.split("## By the old game's box", 1)[1].split("\n## ", 1)[0]
        self.assertIn("by the old game's box it is too tall even without the face", part)
        self.assertIn("The wind had it, lad", part)
        self.assertNotIn("too tall", rep.split("## Errors", 1)[1].split("\n## ", 1)[0])

    def test_an_overlong_answer_label_warns(self):
        """An answer of the talks draft over the old box's 29 letters is one of the old model's verdicts too (RD4; amendment of
        1 Dec): a warning in the same part of the report, and the compile passes."""
        old, new = "- ask: I'm curious about the Wardens", "- ask: I'm curious about the Wardens of the Greenway"
        helpers.edit(self.path("story", "drafts", "TALKS.md"), old, new)
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        rep = self.report()
        part = rep.split("## By the old game's box", 1)[1].split("\n## ", 1)[0]
        self.assertIn('by the old game\'s box the answer "I\'m curious about the Wardens of the Greenway" is too long (%d letters, it holds 29)' % len("I'm curious about the Wardens of the Greenway"), part)
        pack = helpers.load(os.path.join(self.out, "P.json"))
        self.assertTrue(any(x["say"] == "I'm curious about the Wardens of the Greenway" for t in pack["talks"]["orwyn"] for x in t.get("replies") or []))

    def test_the_report_names_no_old_build(self):
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        rep = self.report()
        self.assertNotIn("Old build", rep)
        self.assertNotIn("Kept from the old build", rep)
        self.assertIn("story/quests.json", rep)


if __name__ == "__main__":
    unittest.main()
