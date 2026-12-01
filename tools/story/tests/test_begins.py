"""Chapters hand over, the compiler's side (design compiler-any-game, phase 4a, G11): a later pack names one `begins` flag in
the game's `packs`; the compiler adds it to every entry the table of "The mark" names; and it stops on what a later pack may
not have (a gate on a map an earlier pack uses, a thing on a taken cell, a repeated key or id). The first pack is never
marked. The data checker's two checks are in the suite (lift.chapters.data)."""
import copy
import json
import os
import tempfile
import unittest

import helpers
import emit_engine as EE
import stub
import test_gate

load = helpers.load
FLAG = "left-for-thornwood"
INSTALLED = os.path.join(helpers.CONTENT, "data", "story", "P.json")


def has(w, flag=FLAG):
    """The condition has the flag: it is the flag, or a list with the flag as one of its members."""
    return w == flag or (isinstance(w, list) and flag in w)


def marks(pack, flag=FLAG):
    """Every condition the mark must be in: [(path, condition)]."""
    out = [(f"talks.{pid}[{i}].when", t.get("when")) for pid, lst in pack.get("talks", {}).items() for i, t in enumerate(lst)]
    for key in ("places", "journal", "locks", "lights", "encounters", "triggers", "patches"):
        out += [(f"{key}[{i}].when", e.get("when")) for i, e in enumerate(pack.get(key) or [])]
    for i, th in enumerate(pack.get("things") or []):
        out.append((f"things[{i}].show", th.get("show")))
        out += [(f"things[{i}].says[{j}].when", e.get("when")) for j, e in enumerate(th.get("says") or [])]
    return out


class Mark(unittest.TestCase):
    """begins.every: the mark function on a hand-made pack with entries of every list."""
    PACK = {
        "talks": {"a": [{"greet": ["x"], "replies": [{"say": "r", "when": "done:q"}, {"say": "s"}]},
                        {"when": "done:q", "greet": ["y"]}, {"when": ["done:q", "armed"], "greet": ["z"]}]},
        "places": [{"who": "a", "at": "m#s"}, {"who": "a", "when": "done:q", "at": "m#t"}],
        "journal": [{"when": "stage:q:0", "quest": "q", "text": "j"}, {"text": "k"}],
        "locks": [{"door": "m#d", "when": ["storm"], "line": "l"}, {"door": "m#e", "line": "l"}],
        "lights": [{"map": "m", "overlay": "night"}, {"map": "m", "when": "storm", "overlay": "storm"}],
        "encounters": [{"map": "m", "zone": "z", "when": "armed", "rate": 0.1, "foes": ["rat"]}, {"map": "m", "zone": "y", "rate": 0.1, "foes": ["rat"]}],
        "triggers": [{"id": "t1", "on": "enter", "map": "m", "once": True, "do": [{"if": ["done:q"], "do": [{"set-flag": "x"}]}]},
                     {"id": "t2", "on": "win", "when": ["done:q"], "do": []}],
        "patches": [{"map": "m", "id": "p1", "image": "i.png", "at": [0, 0], "when": "done:q"}, {"map": "m", "id": "p2", "image": "i.png", "at": [0, 0]}],
        "things": [{"id": "th1", "at": "m#s", "says": [{"pages": [{"text": "p"}]}, {"when": "done:q", "do": []}]},
                   {"id": "th2", "at": "m#t", "sprite": "ui:key", "show": ["not:used:th2"], "says": []},
                   {"id": "th3", "at": "m#u", "show": "done:q", "says": [{"when": ["a", "b"], "choice": [{"say": "c", "when": "done:q"}]}]}],
        "gates": [{"map": "n", "exit": "east", "until": "done:q", "line": "g"}],
        "scenes": {"s": [{"if": "done:q", "do": [{"say": ["x"]}]}]},
        "start": [],
    }

    def test_every(self):
        p = copy.deepcopy(self.PACK)
        warns = EE.mark(p, FLAG)
        self.assertEqual(warns, [])
        every = marks(p)
        self.assertEqual(len(every), 3 + 2 * 7 + 3 + 3)          # talks; seven lists of two; three shows; three says entries
        for path, w in every:
            with self.subTest(path=path):
                self.assertTrue(has(w), w)
                self.assertEqual(([w] if isinstance(w, str) else w).count(FLAG), 1)
        # how it is written: none -> the flag; a string -> [flag, string]; a list gets the flag first
        self.assertEqual(p["talks"]["a"][0]["when"], FLAG)
        self.assertEqual(p["talks"]["a"][1]["when"], [FLAG, "done:q"])
        self.assertEqual(p["talks"]["a"][2]["when"], [FLAG, "done:q", "armed"])
        self.assertEqual(p["things"][1]["show"], [FLAG, "not:used:th2"])
        self.assertEqual(p["things"][0]["show"], FLAG)
        self.assertEqual(list(p["things"][0]), ["id", "at", "show", "says"])
        # what is not marked: replies, a thing's choice, gates, the ifs inside a script
        self.assertEqual(p["talks"]["a"][0]["replies"], self.PACK["talks"]["a"][0]["replies"])
        self.assertEqual(p["things"][2]["says"][0]["choice"], self.PACK["things"][2]["says"][0]["choice"])
        self.assertEqual(p["gates"], self.PACK["gates"])
        self.assertEqual(p["scenes"], self.PACK["scenes"])
        self.assertEqual(p["triggers"][0]["do"], self.PACK["triggers"][0]["do"])

    def test_none_twice(self):
        """An entry that already has the flag is left as it is; marking twice changes nothing."""
        p = copy.deepcopy(self.PACK)
        p["places"][0]["when"] = FLAG
        p["lights"][1]["when"] = ["storm", FLAG]
        p["things"][1]["show"] = [FLAG]
        EE.mark(p, FLAG)
        self.assertEqual(p["places"][0]["when"], FLAG)
        self.assertEqual(p["lights"][1]["when"], ["storm", FLAG])
        self.assertEqual(p["things"][1]["show"], [FLAG])
        once = copy.deepcopy(p)
        self.assertEqual(EE.mark(p, FLAG), [])
        self.assertEqual(p, once)

    def test_not_the_flag_gets_it_and_a_warning(self):
        p = copy.deepcopy(self.PACK)
        p["journal"][1]["when"] = "not:" + FLAG
        p["things"][2]["show"] = ["done:q", "not:" + FLAG]
        warns = EE.mark(p, FLAG)
        self.assertEqual(p["journal"][1]["when"], [FLAG, "not:" + FLAG])
        self.assertEqual(p["things"][2]["show"], [FLAG, "done:q", "not:" + FLAG])
        self.assertEqual(len(warns), 2, warns)
        self.assertTrue(warns[0].startswith("journal[1].when: ") and "can never be true" in warns[0], warns)
        self.assertTrue(warns[1].startswith("things[2].show: "), warns)

    def test_the_maps_a_pack_uses(self):
        self.assertEqual(EE.maps_used(self.PACK), {"m", "n"})
        self.assertEqual(EE.maps_used({"gates": [{"map": "a", "exit": "e", "to": "b#w", "until": "x"}]}), {"a"})   # a gate's `to` does not count


class First(unittest.TestCase):
    def test_first(self):
        """begins.first: compiled as the first pack, the Prologue has no mark and the byte gate passes."""
        with tempfile.TemporaryDirectory() as tmp:
            out = os.path.join(tmp, "out")
            r = helpers.run_compile(out, env=helpers.no_old_build(tmp))
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertEqual(test_gate.differing(out), [])
            p = load(os.path.join(out, "P.json"))
        self.assertTrue(any(w is None for _, w in marks(p)))                  # entries with no condition at all stay so
        self.assertFalse(any(has(w) for path, w in marks(p) if not path.startswith(("triggers", "journal"))))


class Stub(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name
        self.tree = self.make()
        self.sheet_path = os.path.join(self.tree["root"], "story", "sheets", "C1.json")
        self.game_json = os.path.join(self.tree["content"], "data", "game.json")

    def make(self):
        return stub.stub_tree(self.tmp)

    def change(self, path, fn):
        d = load(path)
        fn(d)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(d, f, indent=1, ensure_ascii=False)

    def sheet(self, fn):
        self.change(self.sheet_path, fn)

    def compile(self):
        r = stub.compile_in(self.tree)
        return r, r.stdout + r.stderr

    def stops(self, *words):
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        for w in words:
            self.assertIn(w, said)
        self.assertNotIn("Traceback", said)
        self.assertFalse(os.path.exists(os.path.join(self.tree["out"], "C1.json")), "a stopped compile wrote a pack")
        return said

    def pack(self):
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        return load(os.path.join(self.tree["out"], "C1.json"))


class Marked(Stub):
    def test_stub(self):
        """begins.stub: every talk, place, journal line, light, trigger and thing the stub has carries the flag, once."""
        p = self.pack()
        every = marks(p)
        kinds = {path.split("[")[0].split(".")[0] for path, _ in every}
        self.assertEqual(kinds, {"talks", "places", "journal", "lights", "triggers", "things"})
        for path, w in every:
            with self.subTest(path=path):
                self.assertTrue(has(w), w)
                self.assertEqual(([w] if isinstance(w, str) else w).count(FLAG), 1)
        # Pella's talk with no condition of its own, and her place: the flag alone
        self.assertEqual([t["when"] for t in p["talks"]["pella-thrushcombe"]][-1], FLAG)
        self.assertEqual(p["places"], [{"when": FLAG, "who": "pella-thrushcombe", "at": "brindlemere#pella-well", "facing": "down"}])
        self.assertEqual(p["lights"], [{"when": FLAG, "map": "brindlemere", "overlay": "night"}])
        self.assertEqual(len(p["journal"]), 2)
        self.assertEqual(p["gates"], [])

    def test_thing(self):
        """begins.thing: the stub's notice has the flag in `show` and in each `says` entry."""
        notice = next(t for t in self.pack()["things"] if t["id"] == "stub-notice")
        self.assertEqual(notice["at"], "brindlemere#rowan-gate")
        self.assertEqual(notice["show"], FLAG)
        self.assertTrue(notice["says"])
        self.assertEqual([e["when"] for e in notice["says"]], [FLAG])

    def test_the_notice_stands_on_a_free_cell(self):
        maps = EE.load_maps(self.tree["content"])
        cell = maps["brindlemere"]["cells"]["rowan-gate"]
        first = load(INSTALLED)
        taken = {maps[t["at"].split("#")[0]]["cells"].get(t["at"].split("#")[1]) for t in first["things"] if t["at"].startswith("brindlemere#")}
        self.assertNotIn(cell, taken)

    def test_flags(self):
        """begins.flags: the stub's `flags` hold the flag, though no entry of the chapter's own needed it."""
        self.assertIn(FLAG, self.pack()["flags"])
        # also for a chapter with nothing to mark at all
        def bare(d):
            d["scenes"], d["staging"] = [], {"title": d["staging"]["title"]}
        self.sheet(bare)
        p = self.pack()
        self.assertEqual(p["flags"], [FLAG])
        self.assertEqual(marks(p), [])

    def test_missing(self):
        """begins.missing: a later pack with no `begins` stops it; so does a flag that story/flags.json does not have."""
        self.change(self.game_json, lambda d: d["packs"][1].pop("begins"))
        self.stops("begins: chapter C1 is not the game's first pack", "has no `begins`", '"begins": "<flag>"')
        self.change(self.game_json, lambda d: d["packs"][1].update(begins="left-for-thornwod"))
        self.stops('begins: the flag "left-for-thornwod" that begins chapter C1', "is not in story/flags.json")


class Stops(Stub):
    def gate(self, zone):
        self.sheet(lambda d: d["scenes"][0].update(gates=[{"zone": zone, "until": "done:stub-word", "exits": {"east": {"new": "Not this way yet."}}}]))

    def test_gate(self):
        """begins.gate: a stub gate on brindlemere stops it and names the blocking thing."""
        self.gate("brindlemere")
        self.stops("gates[0]: chapter C1 puts a gate on brindlemere#east", "data/story/P.json (chapter P) uses",
                   "use a blocking thing instead", "a solid thing on the cell, with a `show`")

    def test_cell(self):
        """begins.cell: a stub thing on a Prologue thing's cell stops it and names both, also when the two spots have
        different names."""
        self.sheet(lambda d: d["staging"]["signs"]["at"].update({"stub-notice": "brindlemere#well"}))
        self.stops('things[0]: "stub-notice" at brindlemere#well stands on the cell', '"well" of data/story/P.json (chapter P)')
        # honey-jars and ks-candle-stub are two spots on one cell; the Prologue has a thing at each. Whichever is found
        # first there, a thing at the other spot is caught
        first = load(INSTALLED)
        maps = EE.load_maps(self.tree["content"])
        cells = maps["brindlemere"]["cells"]
        self.assertEqual(cells["honey-jars"], cells["ks-candle-stub"])
        on = next(t for t in first["things"] if t["at"] in ("brindlemere#honey-jars", "brindlemere#ks-candle-stub"))
        other = "honey-jars" if on["at"].endswith("ks-candle-stub") else "ks-candle-stub"
        self.sheet(lambda d: d["staging"]["signs"]["at"].update({"stub-notice": "brindlemere#" + other}))
        said = self.stops(f'"stub-notice" at brindlemere#{other} stands on the cell {cells[other][0]},{cells[other][1]} of brindlemere',
                          f'"{on["id"]}" of data/story/P.json (chapter P) stands (at {on["at"]})')
        self.assertNotEqual(on["at"], "brindlemere#" + other)

    def test_key(self):
        """begins.key: a stub setup with doors: {"*": ...} stops it and names the key * and data/story/P.json."""
        self.sheet(lambda d: d["staging"].update(doors={"*": {"line": {"new": "Nobody in."}}}))
        self.stops('doors: the key "*" is already in data/story/P.json (chapter P)')

    def test_a_scene_key(self):
        self.sheet(lambda d: d["staging"].update(scenes={"p6-night": [{"fade": "in"}]}))
        self.stops('scenes: the key "p6-night" is already in data/story/P.json')

    def test_id(self):
        """begins.id: a stub trigger with the id p4-rats stops it."""
        self.sheet(lambda d: d["staging"]["triggers"][0].update(id="p4-rats"))
        self.stops('triggers[0]: the id "p4-rats" is already an id of data/story/P.json (chapter P) (in `triggers`)')

    def test_earlier(self):
        """begins.earlier: with P.json taken out of the tree the compile stops and names the file."""
        os.remove(os.path.join(self.tree["content"], "data", "story", "P.json"))
        said = self.stops("the pack of chapter P is listed before C1", os.path.join("data", "story", "P.json"))
        self.assertNotIn("lost id", said)


class OwnMap(Stub):
    def make(self):
        return stub.stub_tree(self.tmp, own_map=True)

    def test_gate_on_its_own_map(self):
        """begins.gate: a gate on stub-road, the map that only stub_tree(tmp, own_map=True) has, compiles, unmarked."""
        self.sheet(lambda d: d["scenes"][0].update(gates=[{"zone": "stub-road", "until": "done:stub-word", "exits": {"east": {"new": "Not this way yet."}}}]))
        p = self.pack()
        self.assertEqual(p["gates"], [{"map": "stub-road", "exit": "east", "until": "done:stub-word", "line": "Not this way yet."}])
        self.assertNotIn("stub-road", EE.maps_used(load(INSTALLED)))


if __name__ == "__main__":
    unittest.main()
