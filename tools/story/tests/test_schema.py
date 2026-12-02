"""The schema file (design compiler-any-game, phase 6, G12): what the engine understands is written once, in
engine/core/schema.json (commands with their fields, conditions, triggers, objects, pages), and the compiler reads it from
that one path. The scratch tree of these tests is a copy of the compiler's own files beside a scratch copy of the schema
file, so that the file can be moved away or changed."""
import glob
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

import helpers
import emit_engine as EE
import test_gate

load = helpers.load
SCHEMA = os.path.join(helpers.ENGINE, "core", "schema.json")
SAVES = os.path.join(helpers.ROOT, "tests", "saves")


class TheFile(unittest.TestCase):
    def test_the_five_parts(self):
        d = load(SCHEMA)
        self.assertEqual(d["schema"], 1)
        self.assertEqual([k for k in d if k not in ("schema", "note")], ["commands", "conditions", "triggers", "objects", "pages",
                                                                          "places", "cast"])
        self.assertEqual(len(d["commands"]), 25)                    # 25 with emote (the "!", npc-approach, 2 Dec)
        for verb, f in d["commands"].items():
            self.assertEqual(set(f), {"needs", "may"}, verb)
            self.assertIn(verb, f["needs"], verb)                    # a command is named by its first field
            self.assertFalse(set(f["needs"]) & set(f["may"]), verb)
        self.assertEqual(d["commands"]["give"], {"needs": ["give"], "may": ["gold", "xp", "line"]})
        self.assertIn("run", d["commands"])
        self.assertNotIn("scene", d["commands"])                    # `scene` is the engine's helper that `run` calls, not a verb
        self.assertEqual(d["objects"], ["door", "exit", "block", "zone", "spot", "counter"])
        self.assertEqual(d["pages"], ["shop", "book", "loot"])
        self.assertEqual(d["triggers"], ["enter", "wear", "win", "level", "hurt", "reach"])
        self.assertIn("hurt", d["conditions"])
        # card V2PE step 947 (design behaviour-pieces D9): a place's face and walk, the cast's wander
        self.assertEqual(d["places"], {"face": ["hero", "keep"], "walk": ["wander"]})
        self.assertEqual(d["cast"], {"wander": ["pause_ms"]})

    def test_load_schema(self):
        d, where = EE.load_schema()
        self.assertEqual(where, os.path.join("engine", "core", "schema.json"))
        self.assertEqual(d, load(SCHEMA))

    def test_none_left(self):
        """schema.none-left: tools/story/*.py holds neither VOCAB_DEFAULT nor CMD_FIELDS, and data-check.mjs no MAP_OBJECTS."""
        files = sorted(glob.glob(os.path.join(helpers.STORY, "*.py")))
        self.assertTrue(files)
        for path in files:
            with open(path, encoding="utf-8") as f:
                text = f.read()
            for gone in ("VOCAB_DEFAULT", "CMD_FIELDS"):
                self.assertNotIn(gone, text, path)
        with open(os.path.join(helpers.ENGINE, "test", "data-check.mjs"), encoding="utf-8") as f:
            self.assertNotIn("MAP_OBJECTS", f.read())

    def test_counter(self):
        """schema.counter: a map with a `counter` object passes the compile's map check; an object of a kind the file does not
        list does not."""
        kinds = load(SCHEMA)["objects"]
        maps = EE.load_maps(helpers.CONTENT, kinds=kinds)
        with open(os.path.join(helpers.CONTENT, "data", "maps", "brass-kettle.tmj"), encoding="utf-8") as f:
            self.assertIn('"type": "counter"', f.read().replace('"type":"counter"', '"type": "counter"'))
        self.assertEqual({m: v["odd"] for m, v in maps.items() if v["odd"]}, {})
        without = EE.load_maps(helpers.CONTENT, kinds=[k for k in kinds if k != "counter"])
        self.assertTrue(without["brass-kettle"]["odd"])
        self.assertTrue(all(kind == "counter" for _, kind in without["brass-kettle"]["odd"]))


class ScratchTools(unittest.TestCase):
    """A scratch tree: <tmp>/tools/story/ (the compiler's own files) and <tmp>/engine/core/schema.json (a copy)."""
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name
        self.tools = os.path.join(self.tmp, "tools", "story")
        os.makedirs(self.tools)
        for path in glob.glob(os.path.join(helpers.STORY, "*.py")) + glob.glob(os.path.join(helpers.STORY, "*.html")):
            shutil.copy(path, self.tools)
        self.schema = os.path.join(self.tmp, "engine", "core", "schema.json")
        os.makedirs(os.path.dirname(self.schema))
        shutil.copy(SCHEMA, self.schema)
        self.root = helpers.ROOT
        self.out = os.path.join(self.tmp, "out")

    def compile(self):
        cmd = [sys.executable, os.path.join(self.tools, "compile.py"), "P", "--root", self.root, "--content", helpers.CONTENT,
               "--saves", SAVES, "--out", self.out]
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        return r, r.stdout + r.stderr

    def change(self, fn):
        d = load(self.schema)
        fn(d)
        with open(self.schema, "w", encoding="utf-8") as f:
            json.dump(d, f)

    def sheet(self, fn):
        """A scratch copy of the game sources with the sheet changed."""
        self.root = helpers.scratch_root(self.tmp)
        p = os.path.join(self.root, "story", "sheets", "P.json")
        d = load(p)
        fn(d)
        with open(p, "w", encoding="utf-8") as f:
            json.dump(d, f, indent=1, ensure_ascii=False)

    def test_the_scratch_tree_compiles_the_committed_pack(self):
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        self.assertEqual(test_gate.differing(self.out), [])
        with open(os.path.join(self.out, "emit-engine-report.md"), encoding="utf-8") as f:
            self.assertIn("- Schema (what the engine understands): `engine/core/schema.json`", f.read())

    def test_path(self):
        """schema.path: with the file moved away, the compile stops and names the one path."""
        os.rename(self.schema, self.schema + ".away")
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        self.assertIn(f"the schema file {self.schema} does not exist", said)
        self.assertNotIn("Traceback", said)
        self.assertFalse(os.path.exists(os.path.join(self.out, "P.json")))

    def test_a_part_is_missing(self):
        self.change(lambda d: d.pop("pages"))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        self.assertIn("(missing: pages)", said)

    def test_verb(self):
        """schema.verb: with one verb taken out of a scratch copy of the file, a compile that uses it fails and names it."""
        self.change(lambda d: d["commands"].pop("vista"))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        self.assertIn('"vista" needs an engine change: not a command of the schema file', said)
        self.assertFalse(os.path.exists(os.path.join(self.out, "P.json")))

    def test_a_gate_do(self):
        """schema.gate-do (design schema-check, review 1.2): a gate's `do` is a script too. With `cover` taken out of a scratch copy,
        the compile fails and names the east gate's `do` (the Prologue's one gate with a script)."""
        self.change(lambda d: d["commands"].pop("cover"))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        self.assertRegex(said, r'gates\[\d+\]\.do\[0\]: "cover" needs an engine change: not a command of the schema file')
        self.assertFalse(os.path.exists(os.path.join(self.out, "P.json")))

    def test_a_condition_form_a_trigger_kind_and_a_page(self):
        for fn, want in ((lambda d: d["conditions"].remove("armed"), "the form armed is not in the schema file's conditions"),
                         (lambda d: d["triggers"].remove("wear"), "a trigger has an id and on:"),
                         (lambda d: d["pages"].remove("loot"), '"loot" is not a page')):
            shutil.copy(SCHEMA, self.schema)
            self.change(fn)
            r, said = self.compile()
            with self.subTest(want=want):
                self.assertEqual(r.returncode, 1, said)
                self.assertIn(want, said)

    def test_fields(self):
        """schema.fields: a command with a field the file does not list is an error that names the command and the field; one
        with a needed field missing is too."""
        def odd(d):
            scene = d["staging"]["scenes"]["p5-storm"]
            next(c for c in scene if "fade" in c)["speed"] = 3
            next(c for c in scene if "place" in c).pop("at")
        self.sheet(odd)
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        self.assertIn('the command fade has the field "speed", which the schema file does not list for it', said)
        self.assertIn('the command place lacks its needed field "at"', said)
        # and the file decides: with the field listed, the first is no error
        self.change(lambda d: d["commands"]["fade"]["may"].append("speed"))
        r, said = self.compile()
        self.assertNotIn('the command fade has the field "speed"', said)
        self.assertIn('the command place lacks its needed field "at"', said)

    def test_an_object_kind_the_file_does_not_list(self):
        self.change(lambda d: d["objects"].remove("counter"))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        self.assertIn('has the type "counter", which is not a map object kind of the schema file', said)
        self.assertIn(os.path.join("data", "maps", "brass-kettle.tmj"), said)


if __name__ == "__main__":
    unittest.main()
