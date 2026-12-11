"""Names out (design compiler-any-game, phase 5, G7): the hero comes from the game folder (sources.Sources.hero), the hero's
line in the talks draft is `- hero:`, and the place names that were written in the emitter are in the setup (`cellar.id_prefix`,
the key `shrine` with `candles.id`). The boundary check on the compiler's own files is in the suite (lift.boundary.compiler)."""
import json
import os
import shutil
import tempfile
import unittest

import helpers
import conds
import test_gate

load = helpers.load
SAVES = os.path.join(helpers.ROOT, "tests", "saves")


class Tmp(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name
        self.out = os.path.join(self.tmp, "out")

    def change(self, path, fn):
        d = load(path)
        fn(d)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(d, f, indent=1, ensure_ascii=False)


class Hero(Tmp):
    def test_hero(self):
        """names.hero: the sample's sheet compiles, and its `start` line is said by tamsin, the sample game's hero id."""
        r = helpers.run_compile(self.out, chapter="S", root=helpers.SAMPLE_SOURCES, more=("--content", helpers.SAMPLE))
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        pack = load(os.path.join(self.out, "S.json"))
        self.assertEqual(helpers.sources(helpers.SAMPLE, helpers.SAMPLE_SOURCES).hero["id"], "tamsin")
        says = [c for c in pack["start"] if "say" in c]
        self.assertTrue(says)
        self.assertEqual({c["who"] for c in says}, {"tamsin"})

    def test_another_games_hero_is_nobody_here(self):
        """The hero of one game is not a person of another: the sample's start line said by CinderKing's hero is refused."""
        root = os.path.join(self.tmp, "root")
        shutil.copytree(helpers.SAMPLE_SOURCES, root)
        self.change(os.path.join(root, "story", "sheets", "S.json"), lambda d: next(c for c in d["staging"]["start"] if "say" in c).update(who="rowan"))
        r = helpers.run_compile(self.out, chapter="S", root=root, more=("--content", helpers.SAMPLE))
        self.assertEqual(r.returncode, 1)
        self.assertIn('.who: "rowan" is not in the cast', r.stdout + r.stderr)

    def test_the_story_tree_names_the_games_hero(self):
        r = helpers.run_compile(self.out, chapter="S", root=helpers.SAMPLE_SOURCES, more=("--content", helpers.SAMPLE))
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        with open(os.path.join(self.out, "story-tree-S.html"), encoding="utf-8") as f:
            page = f.read()
        self.assertIn("Tamsin", page)
        self.assertNotIn("Rowan", page)

    def test_the_words_of_a_condition_take_the_heros_name(self):
        self.assertEqual(conds.words("armed", hero="Tamsin"), "While Tamsin wears a weapon (armed)")
        self.assertEqual(conds.words(["has:wren-parcel", "hurt"], hero="Tamsin"),
                         "While Tamsin has wren-parcel (has:wren-parcel); and While Tamsin is below full HP (hurt)")
        self.assertEqual(conds.words("gold:5"), "While the hero has at least 5 gold (gold:5)")


class Prologue(Tmp):
    def setUp(self):
        super().setUp()
        self.root = helpers.scratch_root(self.tmp)

    def compile(self):
        r = helpers.run_compile(self.out, root=self.root, more=("--saves", SAVES), env=helpers.no_old_build(self.tmp))
        return r, r.stdout + r.stderr

    def sheet(self, fn):
        self.change(os.path.join(self.root, "story", "sheets", "P.json"), fn)

    def test_field(self):
        """names.field: `- hero:` is read; `- rowan:` stops the compile and names the line."""
        talks = os.path.join(self.root, "story", "drafts", "TALKS.md")
        with open(talks, encoding="utf-8") as f:
            lines = f.read().split("\n")
        heroes = [i for i, ln in enumerate(lines) if ln.startswith("- hero:")]
        self.assertEqual(len(heroes), 8)          # 8 since 11 Dec: Pella's knight (with its `- hero-if:`)
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        self.assertEqual(test_gate.differing(self.out), [])                 # the seven lines are read: the pack is the committed one
        said_by_hero = [c for t in load(os.path.join(self.out, "P.json"))["talks"]["orwyn"] for x in t.get("replies") or []
                        for c in x.get("do") or [] if c.get("say") == ["Stopped. Not ended. Stopped."]]
        self.assertTrue(said_by_hero and all(c["who"] == "rowan" for c in said_by_hero))
        n = heroes[0]
        lines[n] = lines[n].replace("- hero:", "- rowan:", 1)
        with open(talks, "w", encoding="utf-8") as f:
            f.write("\n".join(lines))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        self.assertIn(f"TALKS.md, line {n + 1}", said)
        self.assertIn("the field `- rowan:` is not one this file has", said)
        self.assertIn("`- hero: <mood> | <words>`", said)

    def test_setup(self):
        """names.setup: with id_prefix x- in a scratch copy of the sheet, the cellar's thing ids and its trigger id start with
        x-, and its flags are searched-x-... and beaten-x-..."""
        self.sheet(lambda d: d["staging"]["cellar"].update(id_prefix="x-"))
        flags = os.path.join(self.root, "story", "flags.json")
        with open(flags, encoding="utf-8") as f:
            text = f.read()
        with open(flags, "w", encoding="utf-8") as f:
            f.write(text.replace('"searched-cellar-', '"searched-x-').replace('"beaten-cellar-', '"beaten-x-'))
        # the sheet's own conditions name those flags too (Pella's talks once the cellar is cleared)
        sp = os.path.join(self.root, "story", "sheets", "P.json")
        with open(sp, encoding="utf-8") as f:
            text = f.read()
        with open(sp, "w", encoding="utf-8") as f:
            f.write(text.replace("beaten-cellar-", "beaten-x-").replace("searched-cellar-", "searched-x-"))
        r, said = helpers.run_compile(self.out, root=self.root, more=("--saves", os.path.join(self.tmp, "none")), env=helpers.no_old_build(self.tmp)), None
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        new, old = load(os.path.join(self.out, "P.json")), load(os.path.join(helpers.CONTENT, "data", "story", "P.json"))
        was = [t["id"] for t in old["things"] if t["id"].startswith("cellar-")]
        self.assertTrue(was)
        ids = {t["id"] for t in new["things"]}
        self.assertEqual([i for i in ids if i.startswith("cellar-")], [])
        self.assertTrue(all("x-" + i[len("cellar-"):] in ids for i in was))
        self.assertIn("x-enter", [t["id"] for t in new["triggers"]])
        self.assertNotIn("cellar-enter", [t["id"] for t in new["triggers"]])
        self.assertTrue(any(f.startswith("searched-x-") for f in new["flags"]))
        self.assertTrue(any(f.startswith("beaten-x-") for f in new["flags"]))
        self.assertFalse(any(f.startswith(("searched-cellar-", "beaten-cellar-")) for f in new["flags"]))

    def test_shrine(self):
        """names.shrine: with the key `shrine` the byte gate passes; the old key `chapel` is an unknown key; a
        shrine.candles.id of x-rack gives the thing x-rack."""
        sh = load(os.path.join(self.root, "story", "sheets", "P.json"))
        self.assertIn("shrine", sh["staging"])
        self.assertEqual(sh["staging"]["shrine"]["candles"]["id"], "chapel-candles")
        self.assertNotIn("who", sh["staging"]["thoughts"])
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        self.assertEqual(test_gate.differing(self.out), [])
        # the candle rack's id, and the three headings it reads, come from the setup
        draft = os.path.join(self.root, sh["staging"]["shrine"]["file"])
        with open(draft, encoding="utf-8") as f:
            text = f.read()
        self.assertEqual(text.count("## chapel-candles-"), 3)
        with open(draft, "w", encoding="utf-8") as f:
            f.write(text.replace("## chapel-candles-", "## x-rack-"))
        self.sheet(lambda d: d["staging"]["shrine"]["candles"].update(id="x-rack"))
        r = helpers.run_compile(self.out, root=self.root, more=("--saves", os.path.join(self.tmp, "none")), env=helpers.no_old_build(self.tmp))
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        ids = [t["id"] for t in load(os.path.join(self.out, "P.json"))["things"]]
        self.assertIn("x-rack", ids)
        self.assertNotIn("chapel-candles", ids)
        # the old key
        self.sheet(lambda d: d["staging"].update(chapel=d["staging"].pop("shrine")))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1)
        self.assertIn('staging: unknown key "chapel"', said)

    def test_thoughts_who_is_gone(self):
        self.sheet(lambda d: d["staging"]["thoughts"].update(who="rowan"))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1)
        self.assertIn("staging.thoughts: expected {lines, mood, roads}", said)


if __name__ == "__main__":
    unittest.main()
