"""Thing kinds (design compiler-any-game, phase 7, G8): a containers entry names its kind (`kind:`), the game's
story/kinds.json says what the kind is, and an entry's own value wins. The golden fixture (golden/containers/) holds a
draft, a kinds file and the things they must give."""
import json
import os
import tempfile
import unittest

import helpers
import emit_engine as EE
import kinds
import test_gate

load = helpers.load
GOLDEN = os.path.join(helpers.TESTS, "golden", "containers")
DRAFT = "story/drafts/CONTAINERS.md"
SAVES = os.path.join(helpers.ROOT, "tests", "saves")


def containers(root, hero="tamsin", draft=DRAFT, spots=("barrel", "barrel-two", "crate", "chest", "chest-two")):
    """The containers reader alone, on the game sources at *root*: (things, errors, gaps, new texts). The map `yard` has the
    spots given."""
    em = EE.Emitter.__new__(EE.Emitter)
    em.root, em.hero = root, hero
    em.st = {"containers": {"file": draft}, "maps": {}}
    em.maps = {"yard": {"spots": set(spots), "doors": set()}}
    em.errors, em.warnings, em.gaps, em.new, em.scenes_done = [], [], [], [], {}
    return em.containers(), em.errors, em.gaps, em.new


class Golden(unittest.TestCase):
    def setUp(self):
        self.things, self.errors, self.gaps, self.new = containers(GOLDEN)
        self.want = load(os.path.join(GOLDEN, "expected.json"))
        self.by = {t["id"]: t for t in self.things}

    def test_the_expected_things(self):
        self.assertEqual((self.errors, self.gaps), ([], []))
        self.assertEqual(json.dumps(self.things), json.dumps(self.want))        # the same things, the same key order

    def test_own(self):
        """kinds.own: an entry's own `mood` wins over the kind's; so does its own `sprite`."""
        self.assertEqual(kinds.load(GOLDEN)["empty"]["mood"], "calm")
        self.assertEqual(self.by["moody-barrel"]["says"][0]["do"][0]["mood"], "worried")
        self.assertEqual(self.by["plain-barrel"]["says"][0]["do"][0]["mood"], "calm")
        self.assertEqual(self.by["bare-chest"]["sprite"], "containers:barrel")
        self.assertEqual(self.by["golden-chest"]["sprite"], "containers:box")

    def test_hero(self):
        """kinds.hero: $hero becomes the game's hero id; a person id stays."""
        self.assertEqual(kinds.load(GOLDEN)["empty"]["who"], "$hero")
        self.assertEqual(self.by["plain-barrel"]["says"][0]["do"][0]["who"], "tamsin")
        self.assertEqual(self.by["keepers-crate"]["says"][0]["do"][0]["who"], "keeper-wren")
        other, _, _, _ = containers(GOLDEN, hero="someone-else")
        self.assertEqual(other[0]["says"][0]["do"][0]["who"], "someone-else")
        self.assertNotIn("$hero", json.dumps(other))

    def test_loot(self):
        """kinds.loot: the golden chest gives one `says` entry with the look and `open: loot`."""
        chest = self.by["golden-chest"]
        self.assertEqual(len(chest["says"]), 1)
        entry = chest["says"][0]
        self.assertEqual(entry["when"], ["not:used:golden-chest"])
        look, screen = entry["do"]
        self.assertEqual(look["if"], ["not:searched-golden-chest"])
        self.assertEqual(look["do"][0]["say"], ["A chest, banded with brass."])
        self.assertEqual(look["do"][1], {"set-flag": "searched-golden-chest"})
        self.assertEqual(screen, {"open": "loot", "with": {"id": "golden-chest", "title": "THE GOLDEN CHEST", "items": ["torch", "rations-1-day"]}})
        self.assertNotIn("show", chest)
        self.assertNotIn("once", entry)
        self.assertIn(("things.golden-chest.loot.title", "THE GOLDEN CHEST"), self.new)


class Stops(unittest.TestCase):
    """A scratch copy of the golden fixture with one thing changed."""
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.root = os.path.join(self._tmp.name, "root")
        import shutil
        shutil.copytree(GOLDEN, self.root)

    def draft(self, old, new):
        helpers.edit(os.path.join(self.root, DRAFT), old, new)

    def test_unknown(self):
        self.draft("kind: guarded", "kind: vault")
        things, errors, _, _ = containers(self.root)
        self.assertEqual(len(errors), 1, errors)
        self.assertIn('story/drafts/CONTAINERS.md, section "keepers-crate": no kind "vault" in story/kinds.json', errors[0])
        self.assertEqual(len(things), 4)

    def test_loot_title(self):
        """kinds.loot-title: a loot entry with no `title:` stops the compile."""
        self.draft("title: THE GOLDEN CHEST\n", "")
        _, errors, _, _ = containers(self.root)
        self.assertEqual(len(errors), 1, errors)
        self.assertIn('section "golden-chest": a thing of the kind "chest" opens the loot screen and needs a `title:` line', errors[0])

    def test_no_kind_line(self):
        self.draft("kind: empty\n\n> Empty. It smells of rain.", "> Empty. It smells of rain.")
        _, errors, _, _ = containers(self.root)
        self.assertEqual(len(errors), 1, errors)
        self.assertIn('section "plain-barrel" has no `kind:` line', errors[0])

    def test_a_bad_own_value(self):
        self.draft("mood: worried", "solid: perhaps")
        _, errors, _, _ = containers(self.root)
        self.assertEqual(len(errors), 1, errors)
        self.assertIn('section "moody-barrel": `solid:` is yes or no', errors[0])

    def test_the_kinds_file(self):
        good = load(os.path.join(GOLDEN, "story", "kinds.json"))
        self.assertEqual(kinds.validate(good), [])
        self.assertEqual(kinds.load(os.path.join(self.root, "nowhere")), {})          # a game with no kinds file has no kinds
        for change, want in ((lambda L: L["chest"].update(once=True), "chest: a kind is `once`"),
                             (lambda L: L["chest"].pop("who"), "chest: a kind with `once` or `is` needs `who`"),
                             (lambda L: L["empty"].update(colour="red"), 'empty: unknown field "colour"'),
                             (lambda L: L["empty"].update(solid="yes"), "empty.solid: expected true or false")):
            d = json.loads(json.dumps(good))
            change(d["list"])
            errs = kinds.validate(d)
            with self.subTest(want=want):
                self.assertEqual(len(errs), 1, errs)
                self.assertIn(want, errs[0])
        self.assertTrue(kinds.validate({"list": {}}))

    def test_the_pieces(self):
        """kinds.is (behaviour-pieces D2): `is` names a piece; an unknown name, the old `loot` and `is` with `once` are refused."""
        good = load(os.path.join(GOLDEN, "story", "kinds.json"))
        self.assertEqual(kinds.load(GOLDEN)["chest"]["is"], "container")
        for change, want in ((lambda L: L["chest"].update({"is": "vault"}), 'chest.is: no piece "vault" (the pieces: container)'),
                             (lambda L: L["chest"].update({"is": True}), "chest.is: expected a text"),
                             (lambda L: (L["chest"].pop("is"), L["chest"].update(loot=True)),
                              'chest: `loot` is now written "is": "container"'),
                             (lambda L: L["empty"].update({"is": "container"}), "empty: a kind is `once` (said once, then used) or `is` a piece"),
                             (lambda L: L["chest"].update(sprite_used=""), "chest.sprite_used: expected a text")):
            d = json.loads(json.dumps(good))
            change(d["list"])
            errs = kinds.validate(d)
            with self.subTest(want=want):
                self.assertEqual(len(errs), 1, errs)
                self.assertIn(want, errs[0])

    def test_an_old_loot_kind_stops_the_compile(self):
        """kinds.loot-refused: a kinds file with `"loot": true` stops the containers reader, naming the new form."""
        helpers.edit(os.path.join(self.root, "story", "kinds.json"), '"is": "container"', '"loot": true')
        things, errors, _, _ = containers(self.root)
        self.assertEqual(things, [])
        self.assertEqual(len(errors), 1, errors)
        self.assertIn('containers: story/kinds.json: chest: `loot` is now written "is": "container"', errors[0])

    def test_an_own_loot_line_is_refused(self):
        """kinds.own-loot: an entry's own `loot:` line is refused with its new form; its own `is:` must name a piece."""
        self.draft("kind: chest\ntitle: THE GOLDEN CHEST", "kind: chest\nloot: yes\ntitle: THE GOLDEN CHEST")
        _, errors, _, _ = containers(self.root)
        self.assertEqual(len(errors), 1, errors)
        self.assertIn('section "golden-chest": `loot` is now written "is": "container"', errors[0])
        self.draft("loot: yes", "is: vault")
        _, errors, _, _ = containers(self.root)
        self.assertEqual(len(errors), 1, errors)
        self.assertIn('section "golden-chest": `is:` names no piece "vault"', errors[0])

    def test_sprite_used(self):
        """kinds.sprite-used: a kind's opened picture is copied onto the thing, after its sprite; the says do not change."""
        helpers.edit(os.path.join(self.root, "story", "kinds.json"), '"sprite": "containers:box",',
                     '"sprite": "containers:box", "sprite_used": "containers:box-open",')
        things, errors, _, _ = containers(self.root)
        self.assertEqual(errors, [])
        by = {t["id"]: t for t in things}
        self.assertEqual(list(by["golden-chest"])[:4], ["id", "at", "sprite", "sprite_used"])
        self.assertEqual(by["golden-chest"]["sprite_used"], "containers:box-open")
        want = {t["id"]: t for t in load(os.path.join(GOLDEN, "expected.json"))}
        self.assertEqual(by["golden-chest"]["says"], want["golden-chest"]["says"])
        self.assertNotIn("sprite_used", by["plain-barrel"])


class Prologue(unittest.TestCase):
    """CinderKing's own kinds, through the whole compile."""
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name
        self.root = helpers.scratch_root(self.tmp)
        self.out = os.path.join(self.tmp, "out")

    def compile(self):
        r = helpers.run_compile(self.out, root=self.root, more=("--saves", SAVES), env=helpers.no_old_build(self.tmp))
        return r, r.stdout + r.stderr

    def test_same(self):
        """kinds.same: with story/kinds.json, the byte gate passes; the game's file holds `empty` and `locked`."""
        self.assertEqual(sorted(kinds.load(helpers.ROOT)), ["empty", "locked"])
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        self.assertEqual(test_gate.differing(self.out), [])

    def test_unknown(self):
        """kinds.unknown: `kind: vault` stops the compile and names the file and the section."""
        helpers.edit(os.path.join(self.root, "story", "drafts", "CONTAINERS.md"), "kind: locked", "kind: vault")
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        self.assertIn('story/drafts/CONTAINERS.md, section "crates-fenn-wall": no kind "vault" in story/kinds.json', said)
        self.assertFalse(os.path.exists(os.path.join(self.out, "P.json")))

    def test_no_kinds_file(self):
        os.remove(os.path.join(self.root, "story", "kinds.json"))
        r, said = self.compile()
        self.assertEqual(r.returncode, 1, said)
        self.assertIn('no kind "locked" in story/kinds.json (the game\'s kinds: none)', said)

    def test_an_entrys_own_mood_reaches_the_pack(self):
        helpers.edit(os.path.join(self.root, "story", "drafts", "CONTAINERS.md"), "kind: locked\n", "kind: locked\nmood: worried\n")
        r, said = self.compile()
        self.assertEqual(r.returncode, 0, said)
        th = next(t for t in load(os.path.join(self.out, "P.json"))["things"] if t["id"] == "crates-fenn-wall")
        self.assertEqual(th["says"][0]["do"][0], {"say": ["Mabel's stock. Nailed shut, and she'd know."], "who": "rowan", "mood": "worried"})


if __name__ == "__main__":
    unittest.main()
