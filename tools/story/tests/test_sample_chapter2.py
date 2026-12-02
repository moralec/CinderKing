"""The sample game's second chapter (design docs/designs/sample-chapter-2/DESIGN.md, R5): the compiler's `sets` on a talk step
(D4), and the two committed packs S and S2 as the compiler writes them.

What it copies: Solarus sets a savegame value in the event's own script (`game:set_value`), Tuxemon with a `set_variable`
action in the event; so the talk that ends chapter 1 sets the flag pack S2 `begins` on."""
import json
import os
import shutil
import tempfile
import unittest

import helpers
import pieces

load = helpers.load
FLAG = "parcel-delivered"
S_PACK = os.path.join(helpers.SAMPLE, "data", "story", "S.json")
S2_PACK = os.path.join(helpers.SAMPLE, "data", "story", "S2.json")


def dump(path, d):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(d, f, indent=1, ensure_ascii=False)
        f.write("\n")


class Tmp(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name

    def compile(self, chapter, root=helpers.SAMPLE_SOURCES):
        out = os.path.join(self.tmp, "out-" + chapter)
        r = helpers.run_compile(out, chapter=chapter, root=root, more=("--content", helpers.SAMPLE),
                                env=helpers.no_old_build(self.tmp))
        return r, r.stdout + r.stderr, out

    def scratch(self):
        root = os.path.join(self.tmp, "root")
        shutil.copytree(helpers.SAMPLE_SOURCES, root)
        return root

    def step(self, root, n, fn):
        """Change step n of the errand in a scratch copy of the S sheet."""
        path = os.path.join(root, "story", "sheets", "S.json")
        d = load(path)
        fn(d["scenes"][0]["quests"]["sample-errand"]["steps"].setdefault(str(n), {}))
        dump(path, d)


class Sets(Tmp):
    def test_the_last_talk_sets_the_flag(self):
        """sets.talk: Wren's last talk of the errand gives the reward, sets parcel-delivered, then ends the quest; S lists the
        flag (the data checker's begins rows read both)."""
        pack = load(S_PACK)
        last = next(t for t in pack["talks"]["keeper-wren"] if t["when"] == "stage:sample-errand:2")
        self.assertEqual(last["do"], [{"give": [], "gold": 5, "xp": 20}, {"set-flag": FLAG}, {"quest": "sample-errand", "to": "done"}])
        self.assertIn(FLAG, pack["flags"])
        # no other entry of S sets it
        sets = [c for c in _commands(pack) if c.get("set-flag") == FLAG]
        self.assertEqual(len(sets), 1)

    def test_sets_on_a_step_that_is_not_a_talk(self):
        """sets.kind: `sets` on the fetch step stops the compile and names the step."""
        root = self.scratch()
        self.step(root, 1, lambda st: st.update(sets=FLAG))
        r, said, _ = self.compile("S", root)
        self.assertEqual(r.returncode, 1, said)
        self.assertIn("quests.sample-errand.steps.1.sets: only a talk step sets a flag", said)

    def test_sets_an_undeclared_flag(self):
        """sets.flag: a flag story/flags.json does not have stops the compile."""
        root = self.scratch()
        self.step(root, 2, lambda st: st.update(sets="no-such-flag"))
        r, said, _ = self.compile("S", root)
        self.assertEqual(r.returncode, 1, said)
        self.assertIn('quests.sample-errand.steps.2.sets: the flag "no-such-flag" is not in story/flags.json', said)

    def test_sets_not_a_string(self):
        """sets.type: a list where a flag name goes stops the compile."""
        root = self.scratch()
        self.step(root, 2, lambda st: st.update(sets=[FLAG]))
        r, said, _ = self.compile("S", root)
        self.assertEqual(r.returncode, 1, said)
        self.assertIn("quests.sample-errand.steps.2.sets: expected a flag name", said)

    def test_without_sets_nothing_is_set(self):
        """sets.none: with `sets` taken out the talk is what it was before R5 (the reward, then the quest)."""
        root = self.scratch()
        self.step(root, 2, lambda st: st.pop("sets"))
        r, said, out = self.compile("S", root)
        self.assertEqual(r.returncode, 0, said)
        last = next(t for t in load(os.path.join(out, "S.json"))["talks"]["keeper-wren"] if t["when"] == "stage:sample-errand:2")
        self.assertEqual(last["do"], [{"give": [], "gold": 5, "xp": 20}, {"quest": "sample-errand", "to": "done"}])


class Packs(Tmp):
    def test_both_packs_are_the_committed_bytes(self):
        """chapter2.compile: S and S2 compiled from the sources are the committed packs, byte for byte, with no new items."""
        for chapter, path in (("S", S_PACK), ("S2", S2_PACK)):
            with self.subTest(chapter=chapter):
                r, said, out = self.compile(chapter)
                self.assertEqual(r.returncode, 0, said)
                with open(os.path.join(out, chapter + ".json"), "rb") as f, open(path, "rb") as g:
                    self.assertEqual(f.read(), g.read())
                self.assertEqual(load(os.path.join(out, f"items.{chapter}.json"))["list"], [])
                self.assertIn("0 warning(s)", said)

    def test_s2_is_a_later_pack_marked_with_its_flag(self):
        """chapter2.mark: S2's start is empty, its `from` is under its own id, and every entry the mark reaches carries
        parcel-delivered first."""
        p = load(S2_PACK)
        self.assertEqual(p["start"], [])
        self.assertEqual(list(p["from"]), ["S2"])
        whens = [t["when"] for lst in p["talks"].values() for t in lst]
        whens += [e["when"] for k in ("places", "journal", "triggers") for e in p[k]]
        whens += [t["show"] for t in p["things"]] + [e["when"] for t in p["things"] for e in t["says"]]
        self.assertTrue(whens)
        for w in whens:
            self.assertEqual(w if isinstance(w, str) else w[0], FLAG, w)

    def test_the_locker_is_a_container_with_its_opened_picture(self):
        """chapter2.locker: the lamp-room locker is the container piece (with the chapter's mark first in its `when`), its
        picture once used is containers:box-open, and the sample game has that picture."""
        t = next(x for x in load(S2_PACK)["things"] if x["id"] == "lamp-locker")
        self.assertEqual((t["sprite"], t["sprite_used"], t["solid"]), ("containers:box", "containers:box-open", True))
        entry = json.loads(json.dumps(t["says"][0]))
        self.assertEqual(entry["when"][0], FLAG)
        entry["when"] = entry["when"][1:]
        say = entry["do"][0]["do"][0]
        self.assertEqual(entry, pieces.container_entry("lamp-locker", say["say"], "tamsin", "calm", "THE LOCKER",
                                                       ["rope-hempen-50-feet"], []))
        self.assertTrue(os.path.exists(os.path.join(helpers.SAMPLE, "assets", "containers", "box-open.png")))

    def test_the_stair_waits_for_the_chapter(self):
        """chapter2.stair: the hall's second door leads to the lamp room and is shut until parcel-delivered, with the line
        lamp-stairs of data/texts.json; the front door stays the hall's first door."""
        hall = load(os.path.join(helpers.SAMPLE, "data", "maps", "sample-hall.tmj"))
        doors = [o for L in hall["layers"] if L["type"] == "objectgroup" for o in L["objects"] if o["type"] == "door"]
        self.assertEqual([d["name"] for d in doors], ["door", "stairs"])
        props = {p["name"]: p["value"] for p in doors[1]["properties"]}
        self.assertEqual(props, {"out": "11,5", "to": "sample-lamp#stairs", "until": FLAG, "shut": "lamp-stairs"})
        texts = load(os.path.join(helpers.SAMPLE, "data", "texts.json"))
        self.assertIn("lamp-stairs", texts["shut"])


def _commands(v):
    out = []
    if isinstance(v, dict):
        out.append(v)
        for x in v.values():
            out += _commands(x)
    elif isinstance(v, list):
        for x in v:
            out += _commands(x)
    return out


if __name__ == "__main__":
    unittest.main()
