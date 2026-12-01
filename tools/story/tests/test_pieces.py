"""Behaviour pieces (design docs/designs/behaviour-pieces/DESIGN.md, R4a step 1): the container is one function,
pieces.container_entry, and every container the packs hold is exactly what it returns. The 7 containers of the two committed
packs (6 in CinderKing's Prologue, 1 in the sample game) and the 2 of the golden fixture are rebuilt from their fields and
compared byte for byte, key order included."""
import json
import os
import tempfile
import unittest

import helpers
import pieces
import test_kinds

load = helpers.load
ROOT = helpers.ROOT
CONTENT = os.path.join(ROOT, "cinderking")          # CinderKing's game folder (data/, assets/)
SAVES = os.path.join(ROOT, "tests", "saves")
PACKS = {
    "P": os.path.join(CONTENT, "data", "story", "P.json"),
    "S": os.path.join(helpers.SAMPLE, "data", "story", "S.json"),
}
# the containers each pack holds today (review 1 counted them): the cellar's two loot sections, the four keepsakes, the chest
CONTAINERS = {
    "P": ["cellar-rack", "cellar-shelf", "ks-old-horseshoe", "ks-thornreach-penny", "ks-carved-knight", "ks-candle-stub"],
    "S": ["sample-chest"],
}
GOLDEN = ["golden-chest", "bare-chest"]


def opens_loot(thing):
    return any(isinstance(c, dict) and c.get("open") == "loot" for e in thing.get("says") or [] for c in e.get("do") or [])


def fields(entry):
    """The piece's fields read back from a compiled `says` entry: (id, look, who, mood, title, items, emptied)."""
    do = entry["do"]
    screen = next(c for c in do if c.get("open") == "loot")
    w = screen["with"]
    look, who, mood = [], None, None
    first = do[0]
    if first.get("if") == ["not:" + pieces.searched_flag(w["id"])]:
        say = first["do"][0]
        look, who, mood = say["say"], say["who"], say["mood"]
    last = do[-1]
    emptied = last["do"] if last.get("if") == ["used:" + w["id"]] else []
    return w["id"], look, who, mood, w["title"], w["items"], emptied


class Packs(unittest.TestCase):
    def test_the_seven(self):
        """pieces.seven: the committed packs hold exactly the 7 containers, and each one's says[0] is container_entry of its
        fields, byte for byte."""
        n = 0
        for chapter, path in PACKS.items():
            things = load(path)["things"]
            found = [t["id"] for t in things if opens_loot(t)]
            self.assertEqual(found, CONTAINERS[chapter])
            for t in things:
                if t["id"] not in CONTAINERS[chapter]:
                    continue
                with self.subTest(thing=t["id"]):
                    self.assertEqual(len(t["says"]), 1)
                    got = pieces.container_entry(*fields(t["says"][0]))
                    self.assertEqual(json.dumps(got), json.dumps(t["says"][0]))
                    n += 1
        self.assertEqual(n, 7)

    def test_the_keepsakes_found_block(self):
        """pieces.emptied: a keepsake's rewards run on the visit that empties it, in the piece's last block."""
        things = {t["id"]: t for t in load(PACKS["P"])["things"]}
        for tid in CONTAINERS["P"]:
            if tid.startswith("ks-"):
                with self.subTest(thing=tid):
                    self.assertEqual(things[tid]["says"][0]["do"][-1]["if"], ["used:" + tid])

    def test_the_golden_fixture(self):
        """pieces.golden: the containers reader's loot things are container_entry of their fields."""
        things, errors, gaps, _ = test_kinds.containers(test_kinds.GOLDEN)
        self.assertEqual((errors, gaps), ([], []))
        by = {t["id"]: t for t in things}
        self.assertEqual([t["id"] for t in things if opens_loot(t)], GOLDEN)
        for tid in GOLDEN:
            with self.subTest(thing=tid):
                self.assertEqual(json.dumps(pieces.container_entry(*fields(by[tid]["says"][0]))), json.dumps(by[tid]["says"][0]))


class Entry(unittest.TestCase):
    ARGS = dict(tid="box", look=["A box."], who="hero", mood="calm", title="THE BOX", items=["torch"], emptied=[{"xp": 1}])

    def entry(self, **change):
        a = dict(self.ARGS, **change)
        return pieces.container_entry(a["tid"], a["look"], a["who"], a["mood"], a["title"], a["items"], a["emptied"])

    def test_the_whole_shape(self):
        """pieces.shape: the look once, the loot screen, the emptied block, under not:used."""
        self.assertEqual(self.entry(), {
            "when": ["not:used:box"],
            "do": [{"if": ["not:searched-box"], "do": [{"say": ["A box."], "who": "hero", "mood": "calm"}, {"set-flag": "searched-box"}]},
                   {"open": "loot", "with": {"id": "box", "title": "THE BOX", "items": ["torch"]}},
                   {"if": ["used:box"], "do": [{"xp": 1}]}]})

    def test_no_look(self):
        """pieces.no-look: an empty look leaves out the `if not:searched-<id>` block."""
        e = self.entry(look=[])
        self.assertEqual([c.get("open") or c["if"][0] for c in e["do"]], ["loot", "used:box"])
        self.assertNotIn("searched-box", json.dumps(e))

    def test_no_emptied(self):
        """pieces.no-emptied: an empty `emptied` leaves out the `if used:<id>` block."""
        e = self.entry(emptied=[])
        self.assertEqual(len(e["do"]), 2)
        self.assertNotIn('"used:box"', json.dumps(e["do"]))

    def test_neither(self):
        e = self.entry(look=[], emptied=[], items=[])
        self.assertEqual(e, {"when": ["not:used:box"], "do": [{"open": "loot", "with": {"id": "box", "title": "THE BOX", "items": []}}]})

    def test_fresh_lists(self):
        """pieces.fresh: what a caller passes is copied, and two calls share nothing (the keepsake tip appends to the result)."""
        look, items, emptied = ["A box."], ["torch"], [{"xp": 1}]
        a = pieces.container_entry("box", look, "hero", "calm", "THE BOX", items, emptied)
        a["do"][-1]["do"].append({"set-flag": "tip"})
        a["do"][1]["with"]["items"].append("rope")
        a["do"][0]["do"][0]["say"].append("More.")
        self.assertEqual((look, items, emptied), (["A box."], ["torch"], [{"xp": 1}]))
        self.assertEqual(self.entry(), pieces.container_entry("box", look, "hero", "calm", "THE BOX", items, emptied))


class KeepsakeTitle(unittest.TestCase):
    """The keepsakes table's Title column (D4): the loot screen's title comes from data, not from the Where column's English."""
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name
        self.root = helpers.scratch_root(self.tmp)
        self.out = os.path.join(self.tmp, "out")
        self.table = os.path.join(self.root, "story", "drafts", "KEEPSAKES.md")

    def compile(self):
        r = helpers.run_compile(self.out, root=self.root, more=("--saves", SAVES, "--content", CONTENT),
                                env=helpers.no_old_build(self.tmp))
        return r, r.stdout + r.stderr

    def test_the_title_is_the_columns(self):
        """pieces.title: a changed title in the table reaches the loot screen and nothing else changes."""
        helpers.edit(self.table, "| candle-stub | THE HONEY JAR |", "| candle-stub | THE JAR |")
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        new, old = load(os.path.join(self.out, "P.json")), load(PACKS["P"])
        th = next(t for t in new["things"] if t["id"] == "ks-candle-stub")
        self.assertEqual(th["says"][0]["do"][1]["with"]["title"], "THE JAR")
        th["says"][0]["do"][1]["with"]["title"] = "THE HONEY JAR"
        self.assertEqual(json.dumps(new), json.dumps(old))

    def test_no_title_stops_the_compile(self):
        """pieces.no-title: a keepsake in a container with no title stops the compile, naming the file and the row."""
        helpers.edit(self.table, "| candle-stub | THE HONEY JAR |", "| candle-stub |")
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        self.assertIn("keepsakes: story/drafts/KEEPSAKES.md, row 4 (Candle Stub): a keepsake found in a container needs the loot "
                      "screen's title in the table's Title column", said)
        self.assertFalse(os.path.exists(os.path.join(self.out, "P.json")))


if __name__ == "__main__":
    unittest.main()
