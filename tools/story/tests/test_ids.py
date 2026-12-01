"""Fixed ids (design compiler-any-game, phase 1, G10): a reply's id and a keepsake's id are written in the drafts and never
made from the words; a missing or repeated id stops the compile; and an id that a kept save holds and the listed packs no
longer have stops it too (the lost-id check). Each case compiles the Prologue as a person does, in a scratch copy."""
import json
import os
import re
import shutil
import tempfile
import unittest

import helpers
import conds

SAVES = os.path.join(helpers.ROOT, "tests", "saves")
INSTALLED = os.path.join(helpers.ROOT, "game-v2", "data", "story", "P.json")
FOLLOW_UPS = ("story", "drafts", "FOLLOW-UPS.md")
TALKS = ("story", "drafts", "TALKS.md")
KEEPSAKES = ("story", "drafts", "KEEPSAKES.md")


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def reply_ids(pack):
    """Every reply id of the pack, once for each reply that carries it."""
    return [r["id"] for lst in pack["talks"].values() for t in lst for r in t.get("replies") or [] if "id" in r]


class Scratch(unittest.TestCase):
    """A scratch copy of the game sources for each case, and the compile in it."""
    def setUp(self):
        if not helpers.have_build(helpers.CK96A):
            self.skipTest("the old build is not on this machine")
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name
        self.root = helpers.scratch_root(self.tmp)
        self.out = os.path.join(self.tmp, "out")

    def path(self, *parts):
        return os.path.join(self.root, *parts)

    def compile(self, *more):
        r = helpers.run_compile(self.out, root=self.root, more=more or ("--saves", SAVES))
        return r, r.stdout + r.stderr

    def report(self):
        with open(os.path.join(self.out, "emit-engine-report.md"), encoding="utf-8") as f:
            return f.read()

    def stops(self, *words):
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        for w in words:
            self.assertIn(w, said)
        self.assertFalse(os.path.exists(os.path.join(self.out, "P.json")), "a stopped compile wrote a pack")


class Kept(Scratch):
    def test_kept(self):
        """ids.kept: the 42 reply ids and the four ks- thing ids are the committed pack's; 17 of the 25 different ones come
        from the `## reply` headings of TALKS.md and 8 from the `- id:` lines of FOLLOW-UPS.md."""
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        new, old = load(os.path.join(self.out, "P.json")), load(INSTALLED)
        self.assertEqual(reply_ids(new), reply_ids(old))
        self.assertEqual(len(reply_ids(new)), 42)
        ks = lambda p: [t["id"] for t in p["things"] if t["id"].startswith("ks-")]
        self.assertEqual(ks(new), ks(old))
        self.assertEqual(len(ks(new)), 4)
        with open(self.path(*FOLLOW_UPS), encoding="utf-8") as f:
            written = re.findall(r"^- id: (\S+)$", f.read(), flags=re.M)
        with open(self.path(*TALKS), encoding="utf-8") as f:
            heads = re.findall(r"^## reply ([a-z0-9-]+) ([a-z0-9-]+)\s*$", f.read(), flags=re.M)
        different = set(reply_ids(new))
        self.assertEqual(len(different), 25)
        self.assertEqual(len(written), 8)
        self.assertEqual(len(set(written)), 8)
        self.assertTrue(set(written) <= different, set(written) - different)
        from_talks = different - set(written)
        self.assertEqual(len(from_talks), 17)
        # a heading names the person by the first word of their id (pella -> pella-thrushcombe)
        for rid in from_talks:
            who, _, name = rid.partition(".")
            self.assertTrue(any(name == n and (who == w or who.startswith(w + "-")) for w, n in heads), rid)

    def test_reword(self):
        """ids.reword: a reply reworded, heading and sheet together (and the script the sheet quotes), keeps its id."""
        old, new = "Any idea where they went?", "Any clue where they went?"
        for parts in (("story", "PROLOGUE-SCRIPT.md"), ("story", "sheets", "P.json"), FOLLOW_UPS):
            helpers.edit(self.path(*parts), old, new, count=-1)
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        pack = load(os.path.join(self.out, "P.json"))
        hit = [x for lst in pack["talks"].values() for t in lst for x in t.get("replies") or [] if x["say"] == new]
        self.assertTrue(hit)
        self.assertEqual({x["id"] for x in hit}, {"orwyn.any-idea-where-they-went"})
        self.assertEqual(reply_ids(pack), reply_ids(load(INSTALLED)))

    def test_missing(self):
        """ids.missing: a follow-up section with no `- id:` stops the compile and names the section."""
        helpers.edit(self.path(*FOLLOW_UPS), "- id: orwyn.hollis-told-me-about-the-dragon\n", "")
        self.stops("FOLLOW-UPS.md", 'section "orwyn: Hollis told me about the dragon"', "no `- id:` line")

    def test_twice(self):
        """ids.twice: the same id in two sections stops it, and names both."""
        helpers.edit(self.path(*FOLLOW_UPS), "- id: orwyn.hollis-told-me-about-the-dragon", "- id: orwyn.any-idea-where-they-went")
        self.stops("FOLLOW-UPS.md", 'section "orwyn: Hollis told me about the dragon"', 'the id "orwyn.any-idea-where-they-went" is also',
                   '"orwyn: Any idea where they went?"')

    def test_wrong_person(self):
        """An id must start with its section's person and a dot."""
        helpers.edit(self.path(*FOLLOW_UPS), "- id: orwyn.hollis-told-me-about-the-dragon", "- id: pella-thrushcombe.dragon")
        self.stops('must start with "orwyn."')

    def test_attach(self):
        """ids.attach: an `- attach:` id that no reply has stops it."""
        helpers.edit(self.path(*TALKS), "- attach: orwyn.tell-me-about-my-father.done-lost-things",
                     "- attach: orwyn.tell-me-about-his-father")
        self.stops("TALKS.md", 'section "mark orwyn father"', 'no answer has the id "orwyn.tell-me-about-his-father"')

    def test_ask_is_gone(self):
        """A `## mark` section still written with `- ask:` stops it and says what to write."""
        helpers.edit(self.path(*TALKS), "- attach: orwyn.tell-me-about-my-father.done-lost-things orwyn.tell-me-about-my-father.active-lost-things",
                     "- ask: Tell me about my father")
        self.stops('section "mark orwyn father"', "`- attach: <reply id>")

    def test_keepsake_ids(self):
        """A keepsake row with no id, and an id two rows share, each stop it and name the file and the row."""
        helpers.edit(self.path(*KEEPSAKES), " | candle-stub |", " | |")
        self.stops("KEEPSAKES.md", "row 4 (Candle Stub)", "no id")
        helpers.edit(self.path(*KEEPSAKES), " | |", " | old-horseshoe |")
        self.stops("KEEPSAKES.md", "row 4 (Candle Stub)", 'the id "old-horseshoe" is also')

    def test_lost(self):
        """ids.lost: with one follow-up section taken out, the compile stops and names a kept save, `asked` and the id."""
        p = self.path(*FOLLOW_UPS)
        with open(p, encoding="utf-8") as f:
            text = f.read()
        cut = re.sub(r"^## orwyn: Any idea where they went\?\n.*?(?=^## )", "", text, flags=re.M | re.S)
        self.assertNotEqual(cut, text)
        with open(p, "w", encoding="utf-8") as f:
            f.write(cut)
        self.stops("lost id: the kept save P-8-end.json", "`asked`", '"orwyn.any-idea-where-they-went"')

    def test_no_saves(self):
        """ids.no-saves: with --saves on an empty folder the compile passes and the report says no save was checked."""
        empty = os.path.join(self.tmp, "no-saves")
        os.makedirs(empty)
        r, said = self.compile("--saves", empty)
        self.assertEqual(r.returncode, 0, said)
        self.assertIn("no save was checked", self.report())
        # and a game with no kept-saves folder at all (the scratch root has none): the same
        r, said = self.compile("--saves", os.path.join(self.tmp, "not-there"))
        self.assertEqual(r.returncode, 0, said)
        self.assertIn("no save was checked", self.report())

    def test_listed(self):
        """ids.listed: an id that a save holds and only a second listed pack file has is found; with the entry taken out of
        `packs` the compile stops on it. A listed pack whose file is not there yet is left out, and the report says so."""
        content = os.path.join(self.tmp, "content")
        shutil.copytree(os.path.join(helpers.ROOT, "game-v2", "data"), os.path.join(content, "data"))
        saves = os.path.join(self.tmp, "saves")
        os.makedirs(saves)
        with open(os.path.join(saves, "X-1.json"), "w", encoding="utf-8") as f:
            json.dump({"save": 2, "asked": ["someone.else"], "used": ["x-notice"], "flags": ["x-begun"]}, f)
        with open(os.path.join(content, "data", "story", "X.json"), "w", encoding="utf-8") as f:
            json.dump({"pack": 1, "chapter": "X", "flags": ["x-begun"], "things": [{"id": "x-notice", "at": "a#b", "says": []}],
                       "talks": {"someone": [{"greet": ["Hm."], "replies": [{"say": "Else?", "id": "someone.else", "once": True}]}]}}, f)
        gj = os.path.join(content, "data", "game.json")
        game = load(gj)
        first = list(game["packs"])

        def packs(extra):
            game["packs"] = first + extra
            with open(gj, "w", encoding="utf-8") as f:
                json.dump(game, f)
        packs([{"chapter": "X", "file": "data/story/X.json", "begins": "x-begun"},
               {"chapter": "Y", "file": "data/story/Y.json", "begins": "y-begun"}])
        r, said = self.compile("--content", content, "--saves", saves)
        self.assertEqual(r.returncode, 0, said)
        rep = self.report()
        self.assertIn("X (data/story/X.json)", rep)
        self.assertIn("data/story/Y.json) is listed in data/game.json and not there yet", rep)
        packs([])
        r, said = self.compile("--content", content, "--saves", saves)
        self.assertEqual(r.returncode, 1, said)
        for i, key in (("someone.else", "asked"), ("x-notice", "used"), ("x-begun", "flags")):
            self.assertIn(f'the kept save X-1.json holds "{i}" in `{key}`', said)


class Dot(unittest.TestCase):
    def test_dot(self):
        """ids.dot: an id may hold dots, as a reply's does."""
        self.assertEqual(conds.parse("stage:a.b:1"), ("stage", "a.b", 1, 1))
        self.assertEqual(conds.parse("not:used:orwyn.wardens"), ("not", ("used", "orwyn.wardens")))
        self.assertEqual(conds.parse("done:a.b"), ("done", "a.b"))
        with self.assertRaises(ValueError):
            conds.parse("a.b")            # a flag has no dot


if __name__ == "__main__":
    unittest.main()
