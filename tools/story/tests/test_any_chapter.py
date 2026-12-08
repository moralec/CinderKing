"""Any chapter (design compiler-any-game, phase 3, G6): the setup is in the sheet (`staging`), a sheet without one compiles
on the defaults, the lists come from the game folder, and a chapter that is not the game's first pack is written with its
`from` under its chapter id and an empty `start`. The stub Chapter 1 (data/stub-c1/, stub.py) is compiled in a scratch tree
beside the Prologue's committed pack and both go through the engine's own loader (load_packs.mjs)."""
import copy
import json
import os
import shutil
import subprocess
import tempfile
import unittest

import helpers
import emit_engine as EE
import sheet
import stub

load = helpers.load
LOAD_PACKS = os.path.join(helpers.TESTS, "load_packs.mjs")
INSTALLED = os.path.join(helpers.CONTENT, "data", "story", "P.json")


def dump(path, obj):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=1, ensure_ascii=False)


def change(path, fn):
    d = load(path)
    fn(d)
    dump(path, d)


class Tmp(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name

    def report(self, out):
        with open(os.path.join(out, "emit-engine-report.md"), encoding="utf-8") as f:
            return f.read()


# --- the setup ---------------------------------------------------------------------------------------------------------

class Setup(unittest.TestCase):
    def test_the_defaults(self):
        """A sheet with no `staging`, or with `{}`, gets the default of every key: [] for the lists, {} for the objects; a
        draft key stays away; the title is left to the emitter."""
        for sh in ({}, {"staging": {}}):
            st = EE.setup_of(sh)
            self.assertEqual({k: st[k] for k in EE.SETUP_LISTS}, {k: [] for k in EE.SETUP_LISTS})
            self.assertEqual({k: st[k] for k in EE.SETUP_OBJECTS}, {k: {} for k in EE.SETUP_OBJECTS})
            self.assertEqual(set(st), set(EE.SETUP_LISTS) | set(EE.SETUP_OBJECTS))
        self.assertEqual(set(EE.SETUP_LISTS) | set(EE.SETUP_OBJECTS) | {"title"},
                         {k for k, v in sheet.STAGING_KEYS.items() if v in ("text", list, dict)})

    def test_ref_quest_of_and_notes_are_read(self):
        st = EE.setup_of({"staging": {"//": "a note", "scenes": {"s": [{"//": "why", "say": {"ref": {"scene": 6, "event": "night", "lo": 1, "hi": 4}}},
                                                                     {"quest": {"quest-of": 7}, "to": "on"}]},
                                      "spans": {"//": "a note", "a": "b"}}})
        say = st["scenes"]["s"][0]["say"]
        self.assertIsInstance(say, EE.Ref)
        self.assertEqual((say.scene, say.event, say.field, say.lo, say.hi, say.who), (6, "night", "pages", 1, 4, None))
        self.assertEqual(list(st["scenes"]["s"][0]), ["say"])
        self.assertIsInstance(st["scenes"]["s"][1]["quest"], EE.QuestOn)
        self.assertEqual(st["scenes"]["s"][1]["quest"].scene, 7)
        self.assertEqual(st["spans"], {"a": "b"})
        self.assertNotIn("//", st)

    def test_the_prologues_setup_is_valid_and_whole(self):
        sh = load(os.path.join(helpers.ROOT, "story", "sheets", "P.json"))
        self.assertEqual(sheet.validate(sh), [])
        self.assertEqual(set(sh["staging"]) - set(sheet.STAGING_KEYS), set())
        for gone in ("quests", "pays_gold", "finds", "defeats", "known_gaps"):
            self.assertNotIn(gone, sh["staging"])
        self.assertTrue(sh["notes"] and all(isinstance(n, str) for n in sh["notes"]))

    def test_staging_key(self):
        """staging.key: an unknown key in `staging` is an error that names it; so are a wrong type, a draft key with no file,
        a `ref` or `quest-of` without its fields, and a `staging` or `notes` in a sheet 2."""
        base = {"sheet": 3, "chapter": "X", "script": "x.md", "scenes": []}
        cases = [
            ({"quests": {}}, 'staging: unknown key "quests"'),
            ({"chapell": {"file": "a.md"}}, 'staging: unknown key "chapell"'),
            ({"places": {}}, "staging.places: expected a list"),
            ({"gates": []}, "staging.gates: expected an object"),
            ({"signs": {"at": {}}}, 'staging.signs: a draft key needs "file"'),
            ({"signs": {"file": "a.md", "where": {}}}, 'staging.signs: unknown key "where"'),
            ({"voice": {"file": "~/a.md"}}, 'staging.voice.file: "~/a.md" is outside the game sources'),
            ({"thoughts": {"who": "x", "colour": "red"}}, "staging.thoughts: expected"),
            ({"scenes": {"s": [{"say": {"ref": {"scene": 1}}}]}}, "staging.scenes.s[0].say.ref: expected"),
            ({"scenes": {"s": [{"say": {"ref": {"scene": 1, "event": "e", "page": 2}}}]}}, "staging.scenes.s[0].say.ref: expected"),
            ({"scenes": {"s": [{"quest": {"quest-of": "seven"}, "to": "on"}]}}, "staging.scenes.s[0].quest.quest-of: expected a scene number"),
            ({"scenes": {"s": [{"say": {"ref": {"scene": 1, "event": "e"}, "who": "x"}}]}}, "a `ref` or a `quest-of` stands alone"),
            ({"title": 7}, "staging.title: expected a quote"),
        ]
        for st, want in cases:
            errs = sheet.validate(dict(base, staging=st))
            with self.subTest(want=want):
                self.assertEqual(len(errs), 1, errs)
                self.assertIn(want, errs[0])
        self.assertEqual(sheet.validate(dict(base, staging={"//": "a note", "spans": {"//": "why", "a": "b"}}, notes=["x"])), [])
        self.assertIn("sheet.notes: expected a list of strings", sheet.validate(dict(base, notes="x")))
        two = sheet.validate(dict(base, sheet=2, staging={}, notes=[]))
        self.assertEqual(sorted(two), ['sheet: "notes" is a key of sheet 3; this sheet says "sheet": 2',
                                       'sheet: "staging" is a key of sheet 3; this sheet says "sheet": 2'])

    def test_the_folded_quest_fields(self):
        """A fetch step's `find`, a defeat step's `fight` and `pays_gold` are checked with the declarations."""
        good = {"quests": 1, "list": {"q": {"name": "Q", "kind": "side", "chapter": "P", "pack": "P", "pays_gold": True, "steps": [
            {"type": "fetch", "find": {"id": "a", "at": "m#s", "sprite": "ui:key"}},
            {"type": "defeat", "monster": "rat", "fight": {"id": "b", "at": "m#t", "search": "crates"}}]}}}
        self.assertEqual(sheet.validate_quests(good, ["P"]), [])
        for fn, want in ((lambda q: q.update(pays_gold="yes"), "q.pays_gold: true or false"),
                         (lambda q: q["steps"][0]["find"].pop("sprite"), "q.steps[0].find: expected {at, id, sprite}"),
                         (lambda q: q["steps"][1]["fight"].update(colour="red"), "q.steps[1].fight: expected {at, id}"),
                         (lambda q: q["steps"][1]["fight"].update(at="the crates"), 'q.steps[1].fight.at: "the crates" is not a place'),
                         (lambda q: q["steps"][0].update(fight={"id": "b", "at": "m#t"}), 'q.steps[0]: a fetch step has no "fight"')):
            d = copy.deepcopy(good)
            fn(d["list"]["q"])
            errs = sheet.validate_quests(d, ["P"])
            with self.subTest(want=want):
                self.assertEqual(len(errs), 1, errs)
                self.assertIn(want, errs[0])


class PrologueSetup(Tmp):
    """The Prologue in a scratch copy of its sources, one thing of the setup or of the declarations changed."""
    def setUp(self):
        super().setUp()
        self.root = helpers.scratch_root(self.tmp)
        self.out = os.path.join(self.tmp, "out")

    def compile(self, *more):
        r = helpers.run_compile(self.out, root=self.root, more=more, env=helpers.no_old_build(self.tmp))
        return r, r.stdout + r.stderr

    def sheet(self, fn):
        change(os.path.join(self.root, "story", "sheets", "P.json"), fn)

    def quests(self, fn):
        change(os.path.join(self.root, "story", "quests.json"), lambda d: fn(d["list"]))

    def test_an_unknown_key_stops_the_compile(self):
        self.sheet(lambda d: d["staging"].update(chapell={"file": "story/drafts/CHAPEL.md"}))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1)
        self.assertIn('staging: unknown key "chapell"', said)

    def test_a_fetch_step_with_no_find(self):
        self.quests(lambda L: L["lost-things"]["steps"][2].pop("find"))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1)
        self.assertIn("quests.lost-things.steps.2: story/quests.json gives this fetch step no `find`", said)

    def test_pays_gold_is_read_from_the_declaration(self):
        self.quests(lambda L: L["cellar-rats"].pop("pays_gold"))
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        gives = lambda p: [d for t in p["talks"]["pella-thrushcombe"] if t.get("when") == "stage:cellar-rats:2" for d in t["do"] if "give" in d]
        self.assertEqual(gives(load(INSTALLED))[0].get("gold"), 10)
        self.assertNotIn("gold", gives(load(os.path.join(self.out, "P.json")))[0])

    def test_a_missing_event_of_the_setup_is_an_error_not_a_crash(self):
        self.sheet(lambda d: d["staging"]["events"].pop("storm"))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1)
        self.assertIn('the setup has no `events.storm` (with `trigger`) for the sheet\'s event "storm"', said)
        self.assertNotIn("Traceback", said)

    def test_the_notes_are_in_the_report(self):
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        rep = self.report(self.out)
        part = rep.split("## Notes (the sheet's `notes`", 1)[1].split("\n## ", 1)[0]
        sh = load(os.path.join(self.root, "story", "sheets", "P.json"))
        self.assertEqual(part.count("\n- "), len(sh["notes"]))

    def test_chapter_sound(self):
        """chapter.sound: a sound added to a scratch audio.json is accepted; one not there is refused."""
        def gong(d):
            cmd = next(c for c in d["staging"]["scenes"]["p5-storm"] if "sound" in c)
            cmd["sound"] = "gong"
        self.sheet(gong)
        r, said = self.compile()
        self.assertEqual(r.returncode, 1)
        self.assertIn('no sound "gong" (the game\'s data/audio.json)', said)
        content = helpers.scratch_content(self.tmp)
        change(os.path.join(content, "data", "audio.json"), lambda d: d["sounds"].update(gong="assets/sfx/gong.ogg"))
        r, said = self.compile("--content", content)
        self.assertEqual(r.returncode, 0, said)
        self.assertIn({"sound": "gong"}, load(os.path.join(self.out, "P.json"))["scenes"]["p5-storm"])

    def test_an_overlay_and_a_mood_come_from_the_game_folder(self):
        content = helpers.scratch_content(self.tmp)
        change(os.path.join(content, "data", "overlays.json"), lambda d: d.pop("morning"))
        r, said = self.compile("--content", content)
        self.assertEqual(r.returncode, 1)
        self.assertIn('no overlay "morning" (the game\'s data/overlays.json)', said)

    def test_the_maps_come_from_the_game_folder(self):
        """D18: maps are read from <content>/data/maps (and --maps) only; with a map taken out of a scratch game folder, the
        places on it are no longer checked, and the report says so."""
        content = helpers.scratch_content(self.tmp)
        os.remove(os.path.join(content, "data", "maps", "chapel.tmj"))
        r, said = self.compile("--content", content)
        rep = self.report(self.out)
        exports = rep.split("- Map exports: ", 1)[1].split("\n", 1)[0]
        self.assertNotIn("chapel: ", exports)
        self.assertIn("brindlemere: data/maps/brindlemere.tmj", exports)
        self.assertNotIn("tools/maps/places", exports)


# --- the sample game: a sheet with no setup ------------------------------------------------------------------------------

class Sample(Tmp):
    def compile(self, root=None, more=()):
        out = os.path.join(self.tmp, "out")
        r = helpers.run_compile(out, chapter="S", root=root or helpers.SAMPLE_SOURCES, more=("--content", helpers.SAMPLE) + tuple(more),
                                env=helpers.no_old_build(self.tmp))
        return r, r.stdout + r.stderr, out

    def scratch(self):
        root = os.path.join(self.tmp, "root")
        shutil.copytree(helpers.SAMPLE_SOURCES, root)
        return root

    def bare(self):
        """A scratch copy of the sample's sources whose sheet has no `staging` at all, and nothing that asks for one: the
        sample's own sheet has a filled-out setup (phase 7), so the scene's encounters event, its journal pages and the words
        of its fetch step are taken out with it."""
        root = self.scratch()

        def strip(d):
            d.pop("staging", None)
            d.pop("notes", None)
            sc = d["scenes"][0]
            sc.pop("events", None)
            gone = [t for t in sc.pop("journal", {}).get("sample-errand", {}).values() if t]
            gone += sc["quests"]["sample-errand"]["steps"].pop("1", {}).get("pages", [])
            sc["omit"] = [{"quote": t, "why": "not in the bare sheet"} for t in gone]      # the script's lines are still accounted for
        change(os.path.join(root, "story", "sheets", "S.json"), strip)
        return root

    def test_chapter_none(self):
        """chapter.none: the sample's sheet with no `staging` compiles with no KeyError to a pack with empty lists,
        "start": [] and its chapter id as the title, and the report warns that the setup has no title."""
        root = self.bare()
        self.assertNotIn("staging", load(os.path.join(root, "story", "sheets", "S.json")))
        r, said, out = self.compile(root)
        self.assertEqual(r.returncode, 0, said)
        self.assertNotIn("KeyError", said)
        pack = load(os.path.join(out, "S.json"))
        self.assertEqual(list(pack), EE.PACK_KEYS)
        for k in ("start", "places", "things", "triggers", "journal", "gates", "locks", "lights", "patches", "encounters"):
            self.assertEqual(pack[k], [], k)
        for k in ("scenes", "doors", "texts"):
            self.assertEqual(pack[k], {}, k)
        self.assertEqual(pack["title"], "S")
        self.assertEqual(pack["from"], {"sheet": "story/sheets/S.json", "script": "story/SAMPLE-SCRIPT.md", "vocab": 1})
        self.assertEqual(pack["quests"], {"sample-errand": {"name": "The Keeper's Errand", "kind": "side", "chapter": "S", "giver": "keeper-wren"}})
        self.assertEqual([t.get("when") for t in pack["talks"]["keeper-wren"]],
                         ["stage:sample-errand:2", "stage:sample-errand:0", "stage:sample-errand:1", "done:sample-errand"])
        rep = self.report(out)
        self.assertIn("the setup has no title", rep)
        self.assertIn("no save was checked", rep)          # the sample game has no kept saves
        self.assertEqual(load(os.path.join(out, "items.S.json")), {"items": 1, "list": []})

    def test_chapter_empty(self):
        """chapter.empty: a sheet whose `staging` is {} compiles to the same pack."""
        root = self.bare()
        r, said, out = self.compile(root)
        self.assertEqual(r.returncode, 0, said)
        with open(os.path.join(out, "S.json"), "rb") as f:
            none = f.read()
        change(os.path.join(root, "story", "sheets", "S.json"), lambda d: d.update(staging={}))
        r, said, out = self.compile(root)
        self.assertEqual(r.returncode, 0, said)
        with open(os.path.join(out, "S.json"), "rb") as f:
            self.assertEqual(f.read(), none)

    def test_chapter_content(self):
        """chapter.content: the sample's sheet naming pella-thrushcombe is refused, though she is in cinderking/data/cast.json:
        the lists come from --content."""
        self.assertIn("pella-thrushcombe", load(os.path.join(helpers.CONTENT, "data", "cast.json"))["people"])
        root = self.scratch()

        def pella(d):
            d["scenes"][0]["people"]["pella-thrushcombe"] = d["scenes"][0]["people"].pop("keeper-wren")
        change(os.path.join(root, "story", "sheets", "S.json"), pella)
        r, said, out = self.compile(root)
        self.assertEqual(r.returncode, 1)
        self.assertIn('scenes[0].people.pella-thrushcombe: no person "pella-thrushcombe" in the cast', said)

    def test_the_sample_is_not_compiled_against_cinderking(self):
        """With the game's own folder as --content the sample's chapter is not listed: the compile stops and says so."""
        r = helpers.run_compile(os.path.join(self.tmp, "out"), chapter="S", root=helpers.SAMPLE_SOURCES)
        self.assertEqual(r.returncode, 1)
        self.assertIn('the chapter "S" is not listed in', r.stderr)


# --- the stub Chapter 1 ----------------------------------------------------------------------------------------------------

class Stub(Tmp):
    def setUp(self):
        super().setUp()
        self.tree = stub.stub_tree(self.tmp)
        self.sheet_path = os.path.join(self.tree["root"], "story", "sheets", "C1.json")
        self.game_json = os.path.join(self.tree["content"], "data", "game.json")

    def compiled(self):
        return load(stub.compile_stub(self.tree))

    def loads(self):
        if not shutil.which("node"):
            self.skipTest("node is not here")
        return subprocess.run(["node", LOAD_PACKS, helpers.ENGINE, self.tree["content"]], capture_output=True, text=True, timeout=60)

    def stops(self, *words):
        r = stub.compile_in(self.tree)
        said = r.stdout + r.stderr
        self.assertEqual(r.returncode, 1, said)
        for w in words:
            self.assertIn(w, said)
        self.assertFalse(os.path.exists(os.path.join(self.tree["out"], "C1.json")))
        return said

    def test_the_tree(self):
        """The tree is scratch: the game's own game.json is not changed, and the tree lists C1 second with its `begins`."""
        self.assertEqual([p["chapter"] for p in load(os.path.join(helpers.CONTENT, "data", "game.json"))["packs"]], ["P", "1"])
        self.assertEqual(load(self.game_json)["packs"][1], {"chapter": "C1", "file": "data/story/C1.json", "begins": "left-for-thornwood"})
        with open(os.path.join(self.tree["content"], "data", "story", "P.json"), "rb") as a, open(INSTALLED, "rb") as b:
            self.assertEqual(a.read(), b.read())
        self.assertFalse(os.path.exists(os.path.join(self.tree["root"], "story", "art")))
        self.assertIn("stub-word", load(os.path.join(self.tree["root"], "story", "quests.json"))["list"])
        self.assertEqual(len(os.listdir(os.path.join(self.tree["root"], "tests", "saves"))), 8)

    def test_chapter_stub(self):
        """chapter.stub: the stub compiles in its tree, lost-id check and all; its pack has the new quest's record, Pella's
        talk at stage:<quest>:0 and the trigger."""
        pack = self.compiled()
        self.assertEqual(list(pack), EE.PACK_KEYS)
        self.assertEqual(pack["chapter"], "C1")
        self.assertEqual(pack["quests"], {"stub-word": {"name": "A Word at the Kettle", "kind": "side", "chapter": 1, "giver": "pella-thrushcombe"}})
        talk = [t for t in pack["talks"]["pella-thrushcombe"] if "stage:stub-word:0" in t.get("when", [])]
        self.assertEqual(len(talk), 1)
        self.assertEqual(talk[0]["do"], [{"quest": "stub-word", "to": "advance"}])
        self.assertEqual([t["id"] for t in pack["triggers"]], ["c1-word"])
        self.assertEqual(pack["triggers"][0]["do"], [{"quest": "stub-word", "to": "on"}])
        self.assertNotIn("//", pack["triggers"][0])
        rep = self.report(self.tree["out"])
        self.assertIn("8 kept save(s)", rep)
        self.assertIn("C1 (this compile), P (data/story/P.json): 204 ids, 0 lost", rep)

    def test_chapter_from(self):
        """chapter.from: the stub's `from` has one key, C1, holding sheet, script and vocab; its `start` is []; the Prologue,
        compiled in the same tree, has `from` as today."""
        pack = self.compiled()
        self.assertEqual(pack["from"], {"C1": {"sheet": "story/sheets/C1.json", "script": "story/STUB-C1-SCRIPT.md", "vocab": 1}})
        self.assertEqual(pack["start"], [])
        out = os.path.join(self.tmp, "out-p")
        r = stub.compile_in(self.tree, "P", out=out)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        p = load(os.path.join(out, "P.json"))
        self.assertEqual(p["from"], load(INSTALLED)["from"])
        self.assertEqual(p["from"], {"sheet": "story/sheets/P.json", "script": "story/PROLOGUE-SCRIPT.md", "vocab": 1})
        self.assertEqual(p["start"], load(INSTALLED)["start"])

    def test_chapter_loads(self):
        """chapter.loads: the tree's P.json and the installed C1.json go through the engine's loadContent with no error; with
        the stub's `from` rewritten by hand to the first pack's form, the same run fails and names `from`."""
        path = stub.compile_stub(self.tree)
        r = self.loads()
        self.assertEqual(r.returncode, 0, r.stderr)
        got = json.loads(r.stdout)
        self.assertEqual(got["chapters"], ["P", "C1"])
        first = load(INSTALLED)
        self.assertEqual(got["from"], dict(first["from"], C1={"sheet": "story/sheets/C1.json", "script": "story/STUB-C1-SCRIPT.md", "vocab": 1}))
        self.assertEqual(got["quests"], list(first["quests"]) + ["stub-word"])
        self.assertEqual(got["start"], first["start"])                # the first pack's start only
        change(path, lambda d: d.update({"from": d["from"]["C1"]}))
        r = self.loads()
        self.assertEqual(r.returncode, 1)
        self.assertIn("from", r.stderr)
        self.assertIn("C1.json", r.stderr)

    def test_chapter_cross(self):
        """chapter.cross: the stub's journal line for the-restless-crypt is in C1.json; the quest's record is not; no key of
        C1.json's `quests` is in P.json's."""
        pack = self.compiled()
        self.assertIn({"when": ["left-for-thornwood", "stage:the-restless-crypt:1"], "quest": "the-restless-crypt",
                       "text": "Brother Tobin keeps the cemetery east of the gate. Pella says he never sleeps."}, pack["journal"])
        self.assertNotIn("the-restless-crypt", pack["quests"])
        first = load(INSTALLED)
        self.assertIn("the-restless-crypt", first["quests"])
        self.assertEqual(set(pack["quests"]) & set(first["quests"]), set())
        self.assertEqual(load(os.path.join(self.tree["root"], "story", "quests.json"))["list"]["the-restless-crypt"]["pack"], "P")

    def test_begins_unlisted(self):
        """begins.unlisted: a chapter not in `packs` stops the compile and prints the line to add."""
        change(self.game_json, lambda d: d["packs"].pop())
        said = self.stops('the chapter "C1" is not listed in', "game.json",
                          '{ "chapter": "C1", "file": "data/story/C1.json", "begins": "<the flag that starts this chapter>" }')
        # the declared quest still names the pack C1: the listing stop comes first and is the one line to act on
        self.assertNotIn("Traceback", said)

    def test_begins_start(self):
        """begins.start: a `start` in the stub's setup stops it and says to use a trigger instead; so does an `intro` in a
        stub `voice` draft."""
        change(self.sheet_path, lambda d: d["staging"].update(start=[{"cover": "ch1"}]))
        self.stops("staging.start: 1 command(s)", "the engine runs only the first pack's `start`", "Use a trigger instead")
        change(self.sheet_path, lambda d: d["staging"].pop("start"))
        with open(os.path.join(self.tree["root"], "story", "drafts", "STUB-VOICE.md"), "w", encoding="utf-8") as f:
            f.write("# The stub's voice\n\n## intro\n\n> The east road, then.\n")
        change(self.sheet_path, lambda d: d["staging"].update(voice={"file": "story/drafts/STUB-VOICE.md"}))
        self.stops("voice: story/drafts/STUB-VOICE.md has `## intro`", "Use a trigger instead")
        with open(os.path.join(self.tree["root"], "story", "drafts", "STUB-VOICE.md"), "w", encoding="utf-8") as f:
            f.write("# The stub's voice\n\n## tutorial\n\n> Press [A].\n")
        self.stops("has `## tutorial`", "Use a trigger instead")

    def test_own_map(self):
        """stub_tree(tmp, own_map=True) adds the map stub-road, which no earlier pack uses, to the tree only."""
        with tempfile.TemporaryDirectory() as tmp:
            tree = stub.stub_tree(tmp, own_map=True)
            self.assertIn("stub-road", load(os.path.join(tree["content"], "data", "game.json"))["maps"])
            self.assertIn("stub-road", EE.load_maps(tree["content"]))
        self.assertNotIn("stub-road", EE.load_maps(self.tree["content"]))

    def test_the_command_line(self):
        """`python3 tools/story/tests/stub.py <tmp>` builds, compiles, installs and prints the folders as JSON."""
        with tempfile.TemporaryDirectory() as tmp:
            r = subprocess.run(["python3", os.path.join(helpers.TESTS, "stub.py"), tmp], capture_output=True, text=True, timeout=120)
            self.assertEqual(r.returncode, 0, r.stderr)
            got = json.loads(r.stdout)
            self.assertEqual(set(got), {"root", "content", "out", "pack"})
            self.assertTrue(os.path.exists(got["pack"]))


if __name__ == "__main__":
    unittest.main()
