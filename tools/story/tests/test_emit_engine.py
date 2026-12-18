"""emit_engine.py (engine v2 DESIGN 6.1, APPENDIX-A A4): the Prologue sheet becomes the engine's story pack.

The pack validates against A4, every player string passes the quote check, each scene's key moments are in it, and a
small stand-in for the engine's runner plays the Prologue's main path through the pack (the journal's notes in the order
found, the east gate opening with Chapter 1)."""
import contextlib
import copy
import glob
import io
import json
import os
import tempfile
import unittest

import helpers
import compile as C
import conds
import emit_engine as EE
import quote
import sheet

SHEET_P = os.path.join(helpers.ROOT, "story", "sheets", "P.json")
GAME_MAPS = os.path.join(helpers.CONTENT, "data", "maps")      # the exports the game and the cards share
BOOK1_MD = os.path.join(helpers.ROOT, "story", "drafts", "BOOK-1-childs-history.md")
BOOK2_MD = os.path.join(helpers.ROOT, "story", "drafts", "BOOK-2-wardens-book.md")   # approved 28 Nov: 12 chapters
BOOKS_MD = os.path.join(helpers.ROOT, "story", "BOOKS.md")
# 29 Nov: each book's only source; the Prologue's own books, in its sheet's order (5 Dec: Chapter 1's drafts 9-10 are not its)
BOOK_DRAFTS = [os.path.join(helpers.ROOT, b["draft"]) for b in
               json.load(open(os.path.join(helpers.ROOT, "story", "sheets", "P.json"), encoding="utf-8"))["books"]["list"]]


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


class Pack(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.build = helpers.sources()       # what the game has: cinderking/data and story/quests.json
        cls.sheet = load(SHEET_P)
        cls.script = C.load_script(helpers.ROOT, cls.sheet)        # the script, and story/BOOKS.md beside it
        cls.titles = [t["title"] for t in load(os.path.join(helpers.ROOT, "story", "titles.json"))["titles"]]
        cls.flags = load(os.path.join(helpers.ROOT, "story", "flags.json"))["flags"]
        cls.maps = EE.load_maps(helpers.CONTENT)
        cls.pack, cls.items, cls.res = cls.emit(cls.sheet)

    @classmethod
    def emit(cls, sh):
        c = C.Compiler(sh, cls.script, cls.titles, cls.flags, cls.build)
        c.root = helpers.ROOT
        c.run()
        assert not c.errors and not c.holds, c.errors + c.holds
        return EE.emit(c, sh, "P", cls.build, cls.maps, list(cls.flags), cls.script, helpers.ROOT)

    def ctx(self):
        new_people = [pid for sc in self.sheet["scenes"] for pid, p in (sc.get("people") or {}).items() if p.get("new")]   # Old Hollis
        return EE.context_for(self.build, self.maps, list(self.flags), self.res["books"], new_people)

    # --- the whole pack ------------------------------------------------------------------------------------------

    def test_emits_without_errors(self):
        self.assertEqual(self.res["errors"], [])

    def test_the_pack_validates_against_a4(self):
        self.assertEqual(list(self.pack), EE.PACK_KEYS)
        errs, _ = EE.validate(self.pack, self.ctx(), self.items)
        self.assertEqual(errs, [])

    def test_two_emits_are_the_same_bytes(self):
        pack2, items2, _ = self.emit(copy.deepcopy(self.sheet))
        self.assertEqual(EE.dumps(self.pack), EE.dumps(pack2))
        self.assertEqual(EE.dumps(self.items), EE.dumps(items2))

    def test_every_player_string_is_a_quote_or_new(self):
        new = [t for _, t in self.res["new"]]
        self.assertEqual(EE.quote_check(self.pack, self.items, self.script, new, self.res["books"]), [])
        bad = copy.deepcopy(self.pack)
        bad["locks"][0]["line"] = "Listen to it out there. Orwyn's right: nobody goes anywhere tonight."
        errs = EE.quote_check(bad, self.items, self.script, new)
        self.assertEqual(len(errs), 1)
        self.assertTrue(errs[0].startswith('locks[0].line: "Listen to it out there.'), errs)

    def test_a_wrong_quote_in_a_code_only_section_fails_the_compile(self):
        sh = copy.deepcopy(self.sheet)
        next(s for s in sh["scenes"] if s["scene"] == 5)["things"]["bed"]["says"][0]["pages"] = ["Go to bed?"]
        c = C.Compiler(sh, self.script, self.titles, self.flags, self.build)
        c.run()
        self.assertTrue(any('"Go to bed?" is not in the script' in e for e in c.errors), c.errors)

    def test_the_setup_carries_no_player_words(self):
        """The setup's words are only the title (a quote) and the closed-house line (declared new)."""
        st = copy.deepcopy(self.sheet["staging"])
        title, doors = st.pop("title"), st.pop("doors")
        self.assertEqual(self.script.find(title)[0], "quote")
        # 10 Dec (the author: "Lets do 1"): the barn and the watermill stay shut, each with its own line (declared new)
        self.assertEqual(doors, {"*": {"line": {"new": "Nobody home."}},
                                 "brindlemere#barn": {"line": {"new": "Barred from the inside. Only hay and the farm cats in there."}},
                                 "brindlemere#watermill": {"line": {"new": "Locked. Behind it, the millstones grind away."}}})
        texts = []

        def walk(v, key=None):
            if isinstance(v, dict):
                for k, x in v.items():
                    walk(x, k)
            elif isinstance(v, list):
                for x in v:
                    walk(x, key)
            elif isinstance(v, str) and key in ("say", "text", "line", "hint", "note", "greet", "pages"):
                texts.append(v)
        walk({k: v for k, v in st.items() if k not in ("books", "not_data")})
        self.assertEqual(texts, [])

    def test_validator_catches_mistakes(self):
        ctx = self.ctx()
        th = lambda p, tid: next(t for t in p["things"] if t["id"] == tid)   # by id: quest objects come first (ham-thief, 27 Nov)
        cases = [
            (lambda p: p["scenes"]["p5-storm"].append({"shake": 1}), "needs an engine change"),
            (lambda p: p["things"][0]["says"][0].update(when="stage:lost-things:9"), "stages run"),
            (lambda p: p["journal"][0].update(when="mornin"), "is not a flag"),
            (lambda p: th(p, "bed")["says"][0]["do"][-1]["choice"][0]["do"].__setitem__(0, {"run": "p7"}), 'no scene "p7"'),
            (lambda p: p["places"][2].update(who="maren"), "is not in the cast"),
            (lambda p: next(d for d in th(p, "fathers-chest")["says"][1]["do"][0]["choice"][0]["do"] if "give" in d).update(give=["sword"]), 'no item "sword"'),
            (lambda p: p["triggers"].append(dict(p["triggers"][0], id="oak-shield")), "also an object's"),
            (lambda p: p.pop("texts"), "keys"),
        ]
        if self.maps.get("brindlemere", {}).get("tmj"):
            cases.append((lambda p: p["gates"][0].update(exit="eats"), 'no exit "eats"'))
        for mutate, want in cases:
            p = copy.deepcopy(self.pack)
            mutate(p)
            errs, _ = EE.validate(p, ctx, self.items)
            self.assertTrue(any(want in e for e in errs), f"{want}: {errs}")

    def test_a_place_face_and_walk(self):
        """behaviour-pieces D9 (card V2PE): a place may say face (hero, keep) and walk {wander: <zone>}; the zone is one of its
        map's, and not one an encounter reads (Brindlemere's wheat is the rats'); anything else is an error naming the place."""
        ctx = self.ctx()
        ctx.maps = copy.deepcopy(ctx.maps)
        ctx.maps["brindlemere"]["zones"] = set(ctx.maps["brindlemere"]["zones"]) | {"green"}
        i = next(k for k, p in enumerate(self.pack["places"]) if (p.get("at") or "").startswith("brindlemere#"))
        for change, want in (({"face": "keep"}, None), ({"face": "hero", "walk": {"wander": "green"}}, None),
                             ({"face": "sideways"}, f'places[{i}].face: "sideways" is not one of'),
                             ({"walk": "green"}, f"places[{i}].walk: a walk is"),
                             ({"walk": {"wander": "green", "speed": 2}}, f"places[{i}].walk: a walk is"),
                             ({"walk": {"wander": "nowhere"}}, f'places[{i}].walk: no zone "nowhere"'),
                             ({"walk": {"wander": "wheat"}}, f'places[{i}].walk: the zone "wheat" of brindlemere is read by an encounter')):
            p = copy.deepcopy(self.pack)
            p["places"][i].update(change)
            errs, _ = EE.validate(p, ctx, self.items)
            if want is None:
                self.assertEqual(errs, [], change)
            else:
                self.assertTrue(any(want in e for e in errs), f"{change}: {errs}")

    def test_spots_come_from_the_map_exports(self):
        for th in self.pack["things"]:
            mid, spot = th["at"].split("#")
            self.assertIn(spot, self.maps[mid]["spots"], th["id"])
        for p in self.pack["places"]:
            if p["at"]:
                mid, spot = p["at"].split("#")
                self.assertIn(spot, self.maps[mid]["spots"], p["who"])
        self.assertFalse(any("a spot the map export does not have yet" in g for g in self.res["gaps"]), self.res["gaps"])
        self.assertFalse(any("not exported yet" in w and "thornwood" not in w for w in self.res["warnings"]), self.res["warnings"])

    def test_cli_writes_the_pack_items_and_report(self):
        with tempfile.TemporaryDirectory() as d:
            args = ["P", "--emit", "engine", "--out", d, "--content", helpers.CONTENT]
            if os.path.isdir(GAME_MAPS):
                args += ["--maps", GAME_MAPS]
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(C.main(args), 0)
            self.assertEqual(load(os.path.join(d, "P.json")), self.pack)
            self.assertEqual(load(os.path.join(d, "items.P.json"))["list"][1]["id"], "fathers-note")
            self.assertFalse(os.path.exists(os.path.join(d, "books.json")))     # gone 29 Nov: the books are the pack's texts
            with open(os.path.join(d, "emit-engine-report.md"), encoding="utf-8") as f:
                rep = f.read()
            for s in range(8):
                self.assertIn(f"**Scene {s}**", rep)

    # --- each scene's key moments --------------------------------------------------------------------------------

    def talk(self, who, when):
        return next(t for t in self.pack["talks"][who] if t.get("when") == when)

    def thing(self, tid):
        return next(t for t in self.pack["things"] if t["id"] == tid)

    def test_scene0_opening(self):
        # first the spots of Orwyn's three things (the author, 18 Dec: one of four each, at random), then the quest and the cover
        start = self.pack["start"]
        self.assertEqual([c["pick"][0] for c in start[:3]], ["oak-shield-at-1", "moonpetal-bottle-at-1", "brass-key-nest-at-1"])
        self.assertEqual(start[3:5], [{"quest": "lost-things", "to": "on"}, {"cover": "prologue"}])
        # then Rowan's reflection, with his face (the setup's "thoughts", the author 28 Nov)
        self.assertEqual({k: v for k, v in start[5].items() if k != "say"}, {"who": "rowan", "mood": "calm"})
        pella = self.pack["talks"]["pella-thrushcombe"][-1]
        self.assertEqual(pella["greet"], ["Morning, Rowan. Up early, for once."])
        self.assertEqual([r["say"] for r in pella["replies"] if not r.get("when")],
                         ["What's that noise downstairs?", "Anything to eat?", "See you, Pella"])
        maren = self.pack["talks"]["elder-maren"][-1]
        self.assertTrue(maren["turn"] and "when" not in maren)
        self.assertEqual(sorted(g["exit"] for g in self.pack["gates"]), ["east", "north", "north", "south", "west"])
        # the east road: one gate (Scene 0, until chapter-1) owns the road's end and the drawn gate; the Chapter 1 cover plays on
        # first entering the Thornwood (10/12 review note 8, the author: "the chapter 1 should start once you enter the new map")
        east = [g for g in self.pack["gates"] if g["exit"] == "east"]
        self.assertEqual([(g["until"], "to" in g, "block" in g) for g in east], [("chapter-1", True, True)])
        cov = [t for t in self.pack["triggers"] if t["id"] == "leaving-brindlemere-east"]
        self.assertEqual([(t["on"], t["map"], t["near"], t["when"], t["do"]) for t in cov],
                         [("reach", "brindlemere", "east-road", ["chapter-1", "not:left-for-thornwood"], [{"set-flag": "left-for-thornwood"}])])
        self.assertFalse(any(t.get("map") == "thornwood" for t in self.pack["triggers"]))   # the cover is Chapter 1's (its ch1-thornwood)
        self.assertEqual(self.pack["doors"]["*"]["line"], {"new": "Nobody home."})
        self.assertEqual(self.pack["encounters"][0]["when"], "armed")

    def test_scene1_orwyn_by_the_pond(self):
        t = self.talk("orwyn", "stage:lost-things:0")
        self.assertEqual(t["greet"][0], "Rowan, lad. Good, you're up. The wind took my things clean across the village last night.")  # 17 Dec, shorter
        self.assertEqual(t["do"], [{"quest": "lost-things", "to": "advance"}])
        on = self.talk("orwyn", "active:lost-things")
        self.assertEqual([r.get("when") for r in on["replies"]], [None, None, "hollis-tale",
                                                                   ["has:carved-knight", "stage:pellas-knight:1"], None])  # the knight (29 Nov)
        order = [t.get("when") for t in self.pack["talks"]["orwyn"]]
        self.assertLess(order.index("stage:lost-things:0"), order.index("active:lost-things"))
        self.assertTrue(any(j["when"] == "stage:lost-things:1-3" for j in self.pack["journal"]))

    def test_scene2_the_finds(self):
        # four spots a thing, one picked at random each game (the author, 18 Dec): a copy a spot, the first with the find's id
        spots = {"oak-shield": ["reeds", "lost-shield-mill", "lost-shield-south-road", "lost-shield-east-meadow"],
                 "moonpetal-bottle": ["north-grass", "lost-draught-chapel", "lost-draught-big-tree", "lost-draught-garden"],
                 "brass-key-nest": ["lost-key-west-trees", "lost-key-chapel-tree", "lost-key-fenn-tree", "lost-key-ruin-tree"]}
        for tid, where in spots.items():
            for k, spot in enumerate(where, 1):
                th = self.thing(tid if k == 1 else f"{tid}-{k}")
                self.assertEqual(th["at"], f"brindlemere#{spot}")
                self.assertEqual(th["show"], ["stage:lost-things:1-3", f"{tid}-at-{k}", f"not:found-{tid}"])
                found = th["says"][0]
                self.assertTrue(found["once"])
                # the find is Rowan's thought first (29 Nov: the narrator is gone), then the quest steps
                self.assertEqual((found["do"][0]["who"], found["do"][0]["mood"]), ("rowan", "calm"))
                steps = [d for d in found["do"] if "say" not in d]
                self.assertEqual(steps[:2], [{"set-flag": f"found-{tid}"}, {"quest": "lost-things", "to": "advance"}])
                # no "I found ..." note any more: the journal's own paragraph updates (the author, 9 Dec)
                self.assertFalse(any("note" in d for d in steps))
                self.assertEqual(len(th["says"]), 1)
            self.assertEqual(len([t for t in self.pack["things"] if t["id"] == tid or t["id"].startswith(tid + "-")]), 4)

    def test_scene3_the_key(self):
        t = self.talk("orwyn", "stage:lost-things:4")
        self.assertEqual(t["do"], [{"give": ["brass-key", "moonpetal-draught"], "xp": 25,
                                    "line": "Rowan received [the Brass Key and a Moonpetal Draught]."},
                                   {"quest": "lost-things", "to": "done"}])
        self.assertEqual(self.talk("elder-maren", "done:lost-things")["greet"], ["So your father's things have come to you. Well. Well, well."])
        # the Prologue's own items, and the keepsakes (the setup's "keepsakes", 28 Nov)
        self.assertEqual({i["id"] for i in self.items["list"] if i.get("kind") != "keepsake"}, {"moonpetal-draught", "fathers-note"})

    def test_scene4_the_chest(self):
        ch = self.thing("fathers-chest")
        self.assertEqual(ch["at"], "rowan-house#chest")
        self.assertEqual(ch["says"][0]["when"], "chest-opened")       # the empty line before the opening (C2)
        self.assertEqual(ch["says"][1]["when"], ["done:lost-things", "has:brass-key"])
        # his question first (story/drafts/THING-PROMPTS.md, 2 Dec); on Yes his two thoughts, then the how-to in the game-message
        # box ([yellow] words), then the steps (29 Nov)
        (ask,) = ch["says"][1]["do"]
        self.assertEqual((ask["who"], ask["ask"], [r["say"] for r in ask["choice"]]), ("rowan", "Father's key is in my hand. Open it?", ["Yes", "No"]))
        yes = ask["choice"][0]["do"]
        self.assertEqual(yes[0]["who"], "rowan")
        self.assertEqual(yes[1], {"say": ["Press [START], then [Gear], to wear them."]})
        self.assertEqual(yes[2:], [{"take": ["brass-key"]},
                                               {"give": ["rapier", "leather-armor", "shield", "healing-draught", "fathers-note"]},
                                               {"set-flag": "chest-opened"}])
        # the wear hint "It fits. Almost." is retired (play notes 7 Dec #4, the author: "Remove it"; 8 Dec)
        self.assertFalse(any(t["id"] == "p4-fits" for t in self.pack["triggers"]))
        note = next(i for i in self.items["list"] if i["id"] == "fathers-note")
        self.assertEqual(note["read"], "For the road, when it calls you. - D.")

    def test_things_ask_before_they_act(self):
        """story/drafts/THING-PROMPTS.md (the author, 2 Dec: "Like 'Place candle in the rack' / yes / no"; Yes first): the candle
        rack asks before it lights, keeping its look; a thing only looked at (the well) asks after its look until Yes, which says
        its line once and sets its flag."""
        c = next(e for e in self.thing("chapel-candles")["says"] if e.get("when") == "has:candle-stub")
        look, ask = c["do"]
        self.assertEqual(look["say"], ["A rack of dawn candles. One burns at the end of the row, low and steady. Someone has kept it lit for two winters."])
        self.assertEqual((ask["ask"], [r["say"] for r in ask["choice"]]), ("Set my stub beside it and light it?", ["Yes", "No"]))
        self.assertIn({"set-flag": "candle-lit"}, ask["choice"][0]["do"])
        self.assertNotIn("do", ask["choice"][1])
        r = Runner(self.pack)
        r.state["bag"]["candle-stub"] = 1
        r.press_thing("chapel-candles", pick="No")
        self.assertEqual((r.state["bag"].get("candle-stub"), "candle-lit" in r.state["flags"]), (1, False))
        said = r.press_thing("chapel-candles", pick="Yes")
        self.assertEqual(said[-2:], ["I set the stub beside it and light it from his flame.",
                                     "Warmth runs through me, like standing in the first sun after a long night. The aches and the bites are gone."])
        self.assertIn("candle-lit", r.state["flags"])
        line = "Cold enough to make my teeth ache. Best water in the valley, Maren says, and for once she's right."
        first = r.press_thing("well", pick="No")
        self.assertEqual(first[-1], "Draw a bucket?")
        self.assertNotIn("drew-well", r.state["flags"])
        self.assertEqual(r.press_thing("well", pick="Yes")[-2:], ["Draw a bucket?", line])
        self.assertIn("drew-well", r.state["flags"])
        self.assertNotIn("Draw a bucket?", r.press_thing("well", pick="Yes"))   # asked no more

    def test_scene5_the_storm_and_the_night_at_home(self):
        tr = next(t for t in self.pack["triggers"] if t["id"] == "p5-storm")
        # three stages (29 Nov): the storm on leaving the Brass Kettle with Rats in the Kettle done, Orwyn at the Kettle's door
        self.assertEqual((tr["on"], tr["map"], tr["from"], tr["when"], tr["run"]),
                         ("enter", "brindlemere", "brass-kettle", ["done:cellar-rats", "not:storm-night"], "p5-storm"))
        s = self.pack["scenes"]["p5-storm"]
        self.assertIn({"place": "orwyn", "at": "brindlemere#kettle-step", "facing": "up"}, s)
        self.assertEqual(s[-3:-1], [{"fade": "out"}, {"set-flag": "storm-night"}])      # a fade, and Rowan is home
        say = next(c for c in s if "say" in c)
        self.assertEqual((say["who"], len(say["say"]), say["say"][-1]), ("orwyn", 2, "I'd get some rest if I were you. We can go fishing in the morning. Go on. Inside with you."))  # two screens at most (29 Nov)
        self.assertIn({"set-flag": "storm-night"}, s)
        self.assertEqual(s[-1], {"travel": "rowan-house#door"})
        night = ["storm-night", "not:morning"]
        self.assertEqual(self.pack["locks"][0]["when"], night)
        self.assertEqual(self.thing("hearth")["says"][0]["when"], night)
        ask = self.thing("hearth")["says"][0]["do"][-1]          # Rowan asks it himself (29 Nov)
        self.assertEqual((ask["who"], ask["ask"], [r["say"] for r in ask["choice"]]), ("rowan", "Have a bowl?", ["Yes", "No"]))  # Yes / No (2 Dec)
        self.assertEqual(self.thing("bookshelf")["says"][0]["do"][0]["open"], "book")
        bed = self.thing("bed")["says"][0]
        self.assertEqual((bed["when"], bed["do"][-1]["ask"], bed["do"][-1]["choice"][0]["do"]), (night, "Sleep now?", [{"run": "p6-night"}]))

    def test_patches_the_east_gate_open(self):
        # card V2MP (the author, 30 Nov: "This is approved"): the open gate shows while the east gate's own until holds; a patch
        # with its own `when` is shown by that condition, no gate needed (the author, 11 Dec: Rowan asleep in his bed)
        gate = next(g for g in self.pack["gates"] if g.get("block") == "east-gate")
        self.assertEqual(self.pack["patches"], [{"map": "rowan-house", "id": "rowan-asleep",
                                                 "image": "assets/patches/rowan-house-rowan-asleep.png", "at": [16, 28],
                                                 "when": ["storm-night-bed", "not:morning"]},
                                                {"map": "brindlemere", "id": "east-gate-open",
                                                 "image": "assets/patches/brindlemere-east-gate-open.png", "at": [910, 158],
                                                 "when": gate["until"]}])

    def test_scene6_the_night_and_the_bell(self):
        s = self.pack["scenes"]["p6-night"]
        # the three bells ring inside the storm-night vista now (card V2VS, data/vistas.json), with the rain and flashes over it
        self.assertEqual(sum(1 for c in s if c.get("sound") == "bell"), 0)
        self.assertIn({"vista": "storm-crypt"}, s)
        self.assertLess(s.index({"overlay": "storm-vista"}), s.index({"vista": "storm-crypt"}))
        # the night in the room (the author, 11 Dec): very dark, the fire and the window glowing; Rowan in the bed, off the map
        self.assertLess(s.index({"overlay": "night-room"}), s.index({"place": "rowan", "at": None}))
        self.assertLess(s.index({"place": "rowan", "at": None}), s.index({"place": "rowan", "at": "rowan-house#bedside", "facing": "down"}))
        self.assertIn({"set-flag": "morning"}, s)
        self.assertNotIn({"quest": "cellar-rats", "to": "on"}, s)        # the night no longer starts Rats (three stages, 29 Nov)
        lines = [p for c in s if "say" in c and c.get("who") == "rowan" for p in c["say"]]
        self.assertEqual(lines[:2], ["A bell. Far off, towards Thornwood.",
                                     "The rain's stopped. The bell's stopped. I lie awake a long time. Then I sleep."])  # 29 Nov
        # Yes goes straight into the storm, slowly and with no A (the author, 9 Dec: "drop the line ... longer fade to and from black")
        self.assertEqual(s[:3], [{"fade": "out", "ms": 1200}, {"loop": "rain"}, {"wait": 900}])
        self.assertIn({"fade": "in", "ms": 1200}, s)

    def test_scene7_the_morning(self):
        s = self.pack["scenes"]["p6-night"]
        self.assertEqual(s[-1], {"say": ["Morning. The storm's gone. Everything smells of wet grass."], "who": "rowan", "mood": "calm"})
        self.assertIn({"quest": "the-restless-crypt", "to": "on"}, s)
        m = self.talk("elder-maren", "stage:the-restless-crypt:0")
        self.assertNotIn({"cover": "ch1"}, m["do"])            # the cover waits for the east road (the author, 30 Nov)
        self.assertEqual(m["do"][0]["give"], ["healing-draught"])
        self.assertEqual(self.talk("mabel-fenn", "morning")["greet"], ["Did you hear it? The bell? Half the village was up."])
        self.assertEqual(self.talk("orwyn", "morning")["greet"][0], "Morning, lad. You heard it too, then.")
        east = next(g for g in self.pack["gates"] if g["exit"] == "east")
        self.assertEqual((east["until"], east["block"]), ("chapter-1", "east-gate"))
        self.assertEqual(self.pack["journal"][0]["when"], "stage:the-restless-crypt:1")

    def test_the_cellar_three_stages(self):
        """story/drafts/PROLOGUE-THREE-STAGES.md and KETTLE-CELLAR.md (29 Nov): three rats in plain sight, two giant rats and the
        Ham Thief hidden in what is painted, a draught in the barrel rack; a fled fight stays, a won one is done; Pella's hints."""
        r = Runner(self.pack)
        r.state["quests"]["cellar-rats"] = {"stage": 1, "done": False}
        rat = self.thing("cellar-rat-a")
        self.assertEqual((rat["at"], rat["sprite"], rat["show"]), ("kettle-cellar#rat-a", "foes:rat", ["stage:cellar-rats:1", "not:beaten-cellar-rat-a"]))
        self.assertNotIn("sprite", self.thing("cellar-sacks"))                     # painted: no picture of its own
        self.assertNotIn("sprite", self.thing("ham-thief"))
        self.assertEqual(self.thing("ham-thief")["at"], "kettle-cellar#crates")
        hint = lambda: r.talk("pella-thrushcombe")[0]
        self.assertEqual(hint(), "It is still down there. I can hear it chewing.")
        r.flee = True                                                              # Run: the rat stays
        r.press_thing("cellar-rat-a")
        self.assertNotIn("beaten-cellar-rat-a", r.state["flags"])
        r.flee = False
        for tid in ("cellar-rat-a", "cellar-rat-b", "cellar-rat-c"):
            r.press_thing(tid)
        self.assertEqual(r.press_thing("cellar-rat-a"), [])                        # beaten: gone
        self.assertEqual(hint(), "Did you look in the sacks? Behind the kegs? That's where the scratching always comes from.")
        # each hidden foe asks first (story/drafts/THING-PROMPTS.md, 2 Dec): "No" starts no fight
        self.assertEqual(r.press_thing("cellar-kegs", pick="No"), ["Something hisses behind the kegs. Something big.", "Look behind them?"])
        r.flee = True
        self.assertEqual(r.press_thing("cellar-sacks", pick="Yes"), ["The sacks are moving.", "Kick them and see?"])
        self.assertEqual(r.press_thing("cellar-sacks", pick="Yes"), ["Kick them and see?"])  # fled: the look is not said twice, the fight again
        r.flee = False
        r.press_thing("cellar-sacks", pick="Yes")
        r.press_thing("cellar-kegs", pick="Yes")
        self.assertEqual(r.fights, ["rat", "rat", "rat", "rat", "giant-rat", "giant-rat", "giant-rat", "giant-rat"])
        self.assertEqual(hint(), "The far corner. Where that carter's crate is. I hear it there at night.")
        self.assertEqual(r.press_thing("ham-thief", pick="Yes"), ["A crate stamped with a ring of ash. Something inside it is eating.", "Pull the lid off?"])
        self.assertEqual((r.fights[-1], r.state["quests"]["cellar-rats"]["stage"]), ("ham-thief", 2))
        self.assertEqual(r.press_thing("ham-thief"), [])                           # done
        self.assertEqual(r.press_thing("cellar-rack"), ["Pella's barrel rack. Something is tucked behind the end barrel."])
        self.assertEqual(r.state["bag"].get("healing-draught"), 1)
        self.assertEqual(r.press_thing("cellar-rack"), [])
        self.assertEqual(r.press_thing("cellar-shelf"), ["Jars and rounds, all sealed tight. Nothing has got at these yet."])
        self.assertEqual(r.press_thing("cellar-shelf"), [])
        # Pella's "Anything to eat?" is a meal: one Hit Die (the author, 11 Dec; it healed to full before)
        for t in self.pack["talks"]["pella-thrushcombe"]:
            for x in t.get("replies") or []:
                if x["say"] == "Anything to eat?":
                    self.assertEqual(x["do"], [{"heal": "hit-die"}])
        # the Ham Thief: Run works (not a boss); the named variant
        fight = self.thing("ham-thief")["says"][0]["do"][-1]["choice"][0]["do"][-1]          # on Yes to its question (2 Dec)
        self.assertEqual((fight["battle"], fight.get("as"), fight.get("boss")), ("ham-thief", "the Ham Thief", None))

    def test_old_hollis_on_his_bench(self):
        # the script, Scenes 0, 1 and 7 (card V2PP): his bench, his tale (B leaves at any page; hollis-tale after the last page)
        self.assertIn({"who": "old-hollis", "at": "brindlemere#hollis-bench", "facing": "down"}, self.pack["places"])
        t0 = self.talk("old-hollis", ["not:hollis-tale", "not:morning"])
        self.assertEqual(t0["greet"][1], "Sit and listen?")   # his own line, not a {text} page (17 Dec)
        sit, later = [r for r in t0["replies"] if not r.get("when")]   # (the penny's answer shows only while Rowan has it, 29 Nov)
        self.assertEqual((sit["say"], sit["leave"], sit["skip"], sit["do"]), ("Sit down", True, True, [{"set-flag": "hollis-tale"}, {"run": "p-hollis-thought"}]))
        # then Rowan's thought (the author, 11 Dec): the scene says the sheet's Scene 0 `thought` event
        self.assertEqual(self.pack["scenes"]["p-hollis-thought"], [{"say": ["I wonder if those three pieces really exist."], "who": "rowan", "mood": "calm"}])
        self.assertEqual(sit["pages"][0][:23], "Three hundred years ago")
        self.assertEqual(sit["pages"][-2:], ["Is it true? Of course it's true. The dragon part, anyway. The rest I might have improved.",
                                             "Orwyn's been hollering for you, lad. Go on."])
        self.assertEqual((later["say"], later["pages"]), ("Another time", ["Orwyn's been hollering for you, lad. Go on."]))
        hint = "Orwyn's things? Wind like that, lad, everything ends up where it shouldn't. Look where nobody looks."
        after_tale = "Still hunting Orwyn's things? Think like the wind, lad. Where would you drop a thing you'd stolen?"   # ROWAN-VOICE.md (no line twice)
        t1 = self.talk("old-hollis", ["stage:lost-things:1-3", "not:hollis-tale"])
        self.assertEqual([r["pages"][-1] for r in t1["replies"] if not r.get("when")], [hint, hint])
        self.assertEqual(self.talk("old-hollis", ["stage:lost-things:1-3", "hollis-tale"])["greet"], [after_tale])
        self.assertEqual(self.talk("old-hollis", "morning")["greet"], ["Bells don't ring themselves, lad. Not that one."])
        # the author's playthrough, 28 Nov: once heard, the offer is to hear it again (PLAYTHROUGH-FIXES.md 2)
        t2 = self.talk("old-hollis", ["hollis-tale", "not:morning", "not:stage:lost-things:1-3"])
        self.assertEqual(t2["greet"], ["Back again? Most folk can't sit through it once."])
        self.assertEqual([r["say"] for r in t2["replies"] if not r.get("when")], ["Tell me the story again?", "Another time"])
        # the base talk and "Back again?" give way to the morning line and to the lost-things hint after the tale (the game takes
        # the first talk whose condition holds, and the compiler puts conditional sheet talks before the scenes' later lines)
        for t in (t0, t2):
            self.assertIn("not:morning", t["when"])
        self.assertIn("not:stage:lost-things:1-3", t2["when"])
        self.assertEqual([r for r in t2["replies"] if not r.get("when")][0]["pages"], sit["pages"])

    def test_the_morning_light(self):
        self.assertIn({"overlay": "morning"}, self.pack["scenes"]["p6-night"])
        self.assertNotIn({"overlay": None}, self.pack["scenes"]["p6-night"])
        lit = [l["map"] for l in self.pack["lights"] if l["overlay"] == "morning"]
        self.assertEqual(lit, ["brindlemere", "rowan-house"])
        self.assertTrue(all(l["when"] == ["morning", "stage:the-restless-crypt:0"] for l in self.pack["lights"] if l["overlay"] == "morning"))

    def test_skip_only_on_a_leave_reply(self):
        p = copy.deepcopy(self.pack)
        hollis = next(t for t in p["talks"]["old-hollis"] if t.get("replies"))   # (an observation's talk comes first, 28 Nov)
        next(r for r in hollis["replies"] if r.get("leave")).pop("leave")
        errs, _ = EE.validate(p, self.ctx(), self.items)
        self.assertTrue(any(".skip: true, on a leave reply with pages" in e for e in errs), errs)

    # --- a play through the pack -----------------------------------------------------------------------------------

    def test_the_main_path_plays_through_the_pack(self):
        r = Runner(self.pack)
        r.run(self.pack["start"])
        self.assertEqual(r.covers, ["prologue"])
        self.assertIsNone(r.journal_now())                      # the journal stays empty (Scene 0)
        self.assertEqual(r.press_thing("oak-shield"), [])          # not there before Orwyn asks (29 Nov)
        self.assertEqual(r.gate("east"), self.pack["gates"][0]["line"])
        r.talk("orwyn")                                          # the hand-over
        self.assertEqual(r.state["quests"]["lost-things"]["stage"], 1)
        said = []
        for tid in ("brass-key-nest", "oak-shield", "moonpetal-bottle"):
            said.append(r.press_thing(tid)[-1])
        self.assertEqual(said, ["Two more to find.", "One more to find.", "That is all three."])
        self.assertNotIn("lost-things", r.state["notes"])          # one updating paragraph, no line per find (the author, 9 Dec)
        jl = [e for e in self.pack["journal"] if e.get("quest") == "lost-things"]
        self.assertIn({"when": ["stage:lost-things:2", "found-oak-shield"], "quest": "lost-things",
                       "text": "Orwyn's oak shield is back in my hands. His moonpetal draught and the "
                               "little brass key are still out there somewhere, and the key was my father's."}, jl)
        self.assertEqual(sum(1 for e in jl if isinstance(e["when"], list)), 6)
        self.assertEqual(r.press_thing("oak-shield"), [])        # used: never answers again
        self.assertEqual(r.journal_now(), "I have all three of Orwyn's things. He is waiting by the pond.")
        r.talk("orwyn")
        self.assertTrue(r.state["quests"]["lost-things"]["done"])
        self.assertEqual(r.state["bag"], {"brass-key": 1, "moonpetal-draught": 1})
        r.press_thing("fathers-chest", pick="Yes")
        self.assertIn("chest-opened", r.state["flags"])
        self.assertNotIn("brass-key", r.state["bag"])
        self.assertEqual(r.press_thing("fathers-chest"), ["Empty now. It still smells of cedar and old leather. Of him."])
        r.state["hero"]["worn"]["weapon"] = "rapier"
        # Rowan's tip (story/drafts/TIPS.md "armed", approved 28 Nov); the hint before it is retired (play notes 7 Dec #4)
        self.assertEqual(r.wear("rapier"), ["Armed at last. The rats in the north wheat had better watch out.",
                                            "Foes hide in [tall grass] and in wild places off the road. Beating them earns [experience], and experience makes you stronger."])
        self.assertEqual(r.wear("shield"), [])                   # once
        self.assertTrue(conds.evaluate(self.pack["encounters"][0]["when"], r.state))
        # stage 2 (three stages, 29 Nov): out of the house, Pella waits by the well with her mission; no storm yet
        r.enter("brindlemere", "rowan-house")
        self.assertNotIn("storm-night", r.state["flags"])
        self.assertEqual(r.state["quests"]["cellar-rats"], {"stage": 0, "done": False})
        self.assertEqual(next(p for p in self.pack["places"] if p["who"] == "pella-thrushcombe" and r.ok(p.get("when")))["at"],
                         "brindlemere#pella-well")
        self.assertEqual(r.talk("pella-thrushcombe")[-1], "I know what I said. I said I'd deal with it. ...I'm asking. Will you?")
        self.assertEqual(r.state["quests"]["cellar-rats"]["stage"], 1)
        self.assertEqual(r.journal_now(), "Pella's cellar is full of rats, and the one that ate her ham is the size of a dog. "
                                          "She asked me to clear it.")
        self.assertEqual(r.enter("kettle-cellar", "brass-kettle"), ["Something scrabbles in the dark. More than one something."])
        self.assertEqual(r.enter("kettle-cellar", "brass-kettle"), [])                 # once
        for tid, yes in (("cellar-rat-a", None), ("cellar-rat-b", None), ("cellar-rat-c", None), ("cellar-sacks", "Yes"),
                         ("cellar-kegs", "Yes"), ("ham-thief", "Yes")):       # the hidden ones ask first (2 Dec)
            r.press_thing(tid, pick=yes)
        self.assertEqual(r.fights, ["rat", "rat", "rat", "giant-rat", "giant-rat", "ham-thief"])
        self.assertEqual(r.state["quests"]["cellar-rats"]["stage"], 2)
        r.enter("brindlemere", "brass-kettle")
        self.assertNotIn("storm-night", r.state["flags"])                              # not before Pella is told
        self.assertEqual(r.talk("pella-thrushcombe")[0], "Bless you.")
        self.assertTrue(r.state["quests"]["cellar-rats"]["done"])
        r.enter("brindlemere", "brass-kettle")                   # stage 3: the storm, Orwyn at the Kettle's door
        self.assertIn("storm-night", r.state["flags"])
        self.assertEqual(r.door("rowan-house#door"), self.pack["locks"][0]["line"])
        self.assertEqual(r.press_thing("hearth", "Yes"), ["Yesterday's stew, still warm in the pot.", "Have a bowl?",
                                                          "I eat by the fire. That's better."])
        r.press_thing("bed", "Yes")                              # the night
        self.assertIn("morning", r.state["flags"])
        self.assertIsNone(r.door("rowan-house#door"))           # the door opens again
        self.assertEqual(r.journal_now(), "I heard a bell in the night, from Thornwood. Orwyn said we would go fishing this morning.")
        self.assertEqual(r.gate("east"), self.pack["gates"][0]["line"])
        r.talk("elder-maren")                                    # the hand-over of The Restless Crypt
        self.assertEqual(r.covers, ["prologue"])                 # the mission alone does not end the Prologue
        self.assertIsNone(r.gate("east"))                       # the road is open (10/12 review note 8: no cover at the edge)
        self.assertEqual(r.covers, ["prologue"])
        r.trigger("reach", lambda t: t["map"] == "brindlemere" and t.get("near") == "east-road")   # nearing the road's end
        self.assertIn("left-for-thornwood", r.state["flags"])
        self.assertEqual(r.covers, ["prologue"])
        # the Chapter 1 cover plays on entering the Thornwood: Chapter 1's own trigger (ch1-thornwood), not this pack's
        self.assertIsNotNone(r.gate("north"))
        self.assertTrue(r.journal_now().startswith("The Thornwood bell rang last night."))
        self.assertEqual(r.talk("pella-thrushcombe")[0], "Back behind my own bar, thanks to you. That ham is avenged.")   # her done talk
        self.assertIsNone(r.door("brindlemere#kettle"))           # the Kettle's room is exported: the door opens
        self.assertEqual(r.door("brindlemere#barn"), "Nobody home.")

    # --- the chest's locked line (CK-149's line, built here) ------------------------------------------------------

    def test_the_chest_is_locked_until_rowan_has_the_key(self):
        ch = self.thing("fathers-chest")
        locked = "Father's chest. Locked, the way it's been for two winters."
        self.assertEqual(ch["says"][-1], {"when": "not:has:brass-key", "do": [{"say": [locked], "who": "rowan", "mood": "calm"}]})
        r = Runner(self.pack)
        r.run(self.pack["start"])
        self.assertEqual(r.press_thing("fathers-chest"), [locked])          # Scene 0: no key
        r.state["quests"]["lost-things"] = {"stage": 4, "done": True}
        r.state["bag"]["brass-key"] = 1                                        # Orwyn's gift (Scene 3)
        self.assertEqual(r.press_thing("fathers-chest", pick="No"), ["Father's key is in my hand. Open it?"])   # asks first (2 Dec)
        self.assertNotIn("chest-opened", r.state["flags"])
        said = r.press_thing("fathers-chest", pick="Yes")
        self.assertEqual(said[0], "Father's key is in my hand. Open it?")
        self.assertTrue(said[1].startswith("The key turns, stiff."))
        self.assertEqual(r.press_thing("fathers-chest"), ["Empty now. It still smells of cedar and old leather. Of him."])
        sh = self.sheet
        self.assertFalse(any(d["card"] == "CK-149" for s in sh["scenes"] for d in s.get("defer") or []))
        self.assertFalse(any("CK-149" in g for g in self.res["gaps"]))

    # --- the books (each read from its draft, story/drafts/BOOK-*.md, since 29 Nov) ----------------------------------

    def test_the_books_rowans_three_then_orwyns_four(self):
        bk = self.res["books"]
        self.assertEqual(list(bk), ["books", "list"])     # ask/back/mark went with data/books.json (the old menu shelf's words)
        # Rowan's three first, then Orwyn's four (his library, 28 Nov)
        self.assertEqual([b["id"] for b in bk["list"]], ["book-aldermoor", "book-wardens-greenway", "book-hearth", "book-night-watch",
                                                         "book-herbs-greenway", "book-wreckers-charts", "book-dwarven-grammar",
                                                         "book-brindlemere-rolls"])     # Maren's (prologue review, 28 Nov)
        self.assertEqual([b["title"] for b in bk["list"][:3]], ["A Child's History of Aldermoor",
                                                            "The Warden's Book of the Greenway", "The Hearth Book"])
        for b in bk["list"]:
            self.assertEqual(set(b), {"id", "title", "blurb", "chapters"})
        # book 1: the approved 12 chapters (story/drafts/BOOK-1-childs-history.md), each with its picture (card V2BR)
        b1 = bk["list"][0]["chapters"]
        self.assertEqual(len(b1), 12)
        self.assertEqual([len(ch["paras"]) for ch in b1], [3, 8, 2, 8, 2, 9, 9, 7, 6, 8, 8, 8])
        for ch in b1:
            self.assertEqual(list(ch), ["title", "paras", "pic"])
            if ch["pic"] is not None:
                self.assertTrue(ch["pic"]["src"].startswith("assets/books/") and ch["pic"]["w"] <= 140 and ch["pic"]["h"] <= 180, ch)
        self.assertEqual(b1[0]["pic"], {"src": "assets/books/star-that-fell.png", "w": 129, "h": 180})
        self.assertFalse(any("torn out" in p or "the book says" in p.lower() for ch in b1 for p in ch["paras"]))   # the book speaks only as itself (28 Nov)
        # books 2 and 3: three chapters of one paragraph each, no pictures
        # book 2 (approved 28 Nov): the 12 chapters of story/drafts/BOOK-2-wardens-book.md, each with its picture
        b2 = bk["list"][1]["chapters"]
        self.assertEqual(len(b2), 12)
        self.assertTrue(all(ch["pic"] and ch["pic"]["src"].startswith("assets/books/") for ch in b2))
        self.assertEqual(b2[1]["title"], "Reading a Trail")
        # book 3, the Hearth Book: 8 chapters, a picture each (chapters 4-8 added 9 Dec, the author: "is too short"; the pictures the
        # same day, the audit: "go ahead with the book pictures"); the first three
        # (approved 26 Nov) one paragraph each; the last ends on the bowl saying (the line in Elin's hand became Rowan's thought, 9 Dec)
        b3 = bk["list"][2]
        self.assertEqual(len(b3["chapters"]), 8, b3["id"])
        for ch in b3["chapters"]:
            self.assertEqual(list(ch), ["title", "paras", "pic"])
            self.assertTrue(ch["pic"]["src"].startswith("assets/books/hearth-"), ch["title"])
        self.assertTrue(all(len(ch["paras"]) == 1 for ch in b3["chapters"][:3]))
        self.assertEqual(b3["chapters"][5]["title"], "The Right Words")
        self.assertTrue(b3["chapters"][7]["paras"][-1].startswith("In the morning it goes to the birds."))
        # no note in another hand is left in a book's text (play notes 9 Dec #4: "he comments"; each is the book's `after`)
        for b in bk["list"]:
            for ch in b["chapters"]:
                for para in ch["paras"]:
                    self.assertNotRegex(para, r"in pencil|in a (small|careful)[a-z, ]* hand|hand has added", (b["id"], para))
        # Orwyn's books 4-7 (the split approved 30 Nov: "that split is srihg"): Night Watch 8 chapters, Herbs 8 plates, Charts 6
        # charts, Grammar 4 (the rune page); a picture for every chapter since 9 Dec (the Night Watch's other 6 and the Grammar's 3).
        # Maren's book 8: three chapters, a picture each
        want = {"book-night-watch": (8, 8), "book-herbs-greenway": (8, 8), "book-wreckers-charts": (6, 6),
                "book-dwarven-grammar": (4, 4), "book-brindlemere-rolls": (3, 3)}
        for b in bk["list"][3:]:
            n, pics = want[b["id"]]
            self.assertEqual(len(b["chapters"]), n, b["id"])
            self.assertEqual(sum(1 for ch in b["chapters"] if ch.get("pic")), pics, b["id"])
            for ch in b["chapters"]:
                self.assertTrue(1 <= len(ch["paras"]) <= 3, (b["id"], ch["title"]))
        self.assertEqual(bk["list"][2]["chapters"][2]["title"], "The Bell of Thornwood")

    def test_the_pack_holds_the_books_as_the_reader_reads_them(self):
        # D30: pages/reader.js reads content.pack.texts[id] = {title, blurb, chapters: [{title, pages: [...]}]}
        bk = self.res["books"]
        self.assertEqual(list(self.pack["texts"]), [b["id"] for b in bk["list"]])
        for b in bk["list"]:
            self.assertEqual(self.pack["texts"][b["id"]], {k: v for k, v in b.items() if k != "id"})
        self.assertEqual(self.pack["texts"]["book-aldermoor"]["blurb"], "A small schoolbook with a cracked spine.")

    def test_every_book_line_is_a_quote_of_its_draft(self):
        # 29 Nov (design systems-before-ch1 piece 1): each book's draft is its only source, and every string still goes through the
        # compiler's checks (quoted, one speaker, fits)
        drafts = [quote.Script(open(f, encoding="utf-8").read()) for f in BOOK_DRAFTS]
        self.assertEqual(len(drafts), len(self.res["books"]["list"]))
        strings = [(p, s) for p, s in EE.player_strings(self.pack, None, self.res["books"]) if p.startswith("books.")]
        want = sum(2 + len(b["chapters"]) + sum(len(c["paras"]) for c in b["chapters"]) for b in self.res["books"]["list"])
        self.assertEqual(len(strings), want)          # each book's title and blurb, its chapter titles and paragraphs
        pstrings = [s for p, s in EE.player_strings(self.pack, None, None) if p.startswith("texts.")]
        self.assertEqual(sorted(pstrings), sorted(s for _, s in strings))
        for p, s in strings:
            n = int(p.split("[")[1].split("]")[0])
            self.assertEqual(drafts[n].find(s)[0], "quote", (p, s))
        self.assertFalse(any(s == "---" for _, s in strings))     # a separator is never book text (book 2 showed one until 29 Nov)
        bad = copy.deepcopy(self.res["books"])
        bad["list"][1]["chapters"][2]["paras"][0] = "A warden owes the road two things."
        errs = EE.quote_check(self.pack, self.items, self.script, [t for _, t in self.res["new"]], bad)
        self.assertEqual(len(errs), 1)
        self.assertTrue(errs[0].startswith("books.list[1].chapters[2].paras[0]:"), errs)

    def _book_compile(self, text):
        """Compile the sheet with book 3 pointing at a draft holding `text` (in a scratch root); the compiler's errors."""
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(os.path.join(d, "story", "drafts"))
            with open(os.path.join(d, "story", "drafts", "BOOK-3-test.md"), "w", encoding="utf-8") as f:
                f.write(text)
            sh = copy.deepcopy(self.sheet)
            sh["books"]["list"] = [{"id": "book-hearth", "draft": "story/drafts/BOOK-3-test.md"}]
            c = C.Compiler(sh, self.script, self.titles, self.flags, self.build)
            c.root = d
            c.run()
            return c.errors

    GOOD_BOOK = "# Book 3\n\n- id: book-hearth\n- title: The Hearth Book\n- status: approved 2026-11-26\n\n## 1. Why We Bury Our Dead\n\n"

    def test_a_book_draft_must_be_approved_whole_and_in_order(self):
        errs = self._book_compile(self.GOOD_BOOK.replace("approved 2026-11-26", "to review") + "Some text.\n")
        self.assertTrue(any("only an approved book builds" in e for e in errs), errs)
        errs = self._book_compile(self.GOOD_BOOK + "Some text.\n\n## 3. The Bell of Thornwood\n\nMore.\n")
        self.assertTrue(any("chapter 3 follows chapter 1" in e for e in errs), errs)
        errs = self._book_compile(self.GOOD_BOOK + "*a note only*\n")
        self.assertTrue(any('chapter "Why We Bury Our Dead" has no text' in e for e in errs), errs)
        errs = self._book_compile(self.GOOD_BOOK.replace("- title: The Hearth Book\n", "") + "Some text.\n")
        self.assertTrue(any('no "- title:" field' in e for e in errs), errs)
        with tempfile.TemporaryDirectory() as d:
            sh = copy.deepcopy(self.sheet)
            sh["books"]["list"] = [{"id": "book-hearth", "draft": "story/drafts/BOOK-9-none.md"}]
            c = C.Compiler(sh, self.script, self.titles, self.flags, self.build)
            c.root = d
            c.run()
            self.assertTrue(any(e.startswith("books.list[0]:") and "BOOK-9-none.md" in e for e in c.errors), c.errors)

    def test_the_draft_grammar(self):
        # notes in italics and --- are not text; a paragraph's lines join with a space; the picture goes before the first paragraph
        import bookdraft
        with tempfile.TemporaryDirectory() as d:
            f = os.path.join(d, "BOOK-3-x.md")
            with open(f, "w", encoding="utf-8") as fh:
                fh.write("# Book 3 (a note)\n\nIntro, not text.\n\n- id: book-x\n- title: X\n- note: A note line.\n"
                         "- status: approved 2026-11-29\n\n---\n\n## 1. One\n\n*a note*\n\n![star-that-fell](../x.png)\n\n"
                         "First line\nsecond line.\n\n---\n\nNext.\n\n## Not a chapter\n\nNot text either.\n")
            b = bookdraft.read(f)
            self.assertEqual((b["id"], b["title"], b["note"]), ("book-x", "X", "A note line."))
            self.assertEqual(b["chapters"], [{"title": "One", "paras": ["First line second line.", "Next."], "pic": "star-that-fell"}])

    def test_the_sheet_checks_the_books_shape(self):
        self.assertEqual(sheet.validate(self.sheet), [])
        self.assertTrue(all(set(b) == {"id", "draft"} for b in self.sheet["books"]["list"]))   # every book from its draft
        sh = copy.deepcopy(self.sheet)
        sh["books"]["list"][2]["id"] = "book-aldermoor"
        sh["books"]["list"][1]["title"] = "both"
        sh["books"]["list"][3]["draft"] = "story/BOOKS.md"
        errs = sheet.validate(sh)
        self.assertTrue(any('books.list[2]: "id" missing or twice' in e for e in errs), errs)
        self.assertTrue(any('books.list[1]: a book with a draft has only "id" and "draft"' in e for e in errs), errs)
        self.assertTrue(any('books.list[3]: a book with a draft has only "id" and "draft"' in e for e in errs), errs)

    def test_the_bookshelf_opens_each_book_in_the_reader(self):
        shelf = self.thing("bookshelf")
        self.assertEqual(shelf["at"], "rowan-house#bookshelf")
        ids = [b["id"] for b in self.res["books"]["list"]][:3]     # Rowan's three (Orwyn's are on his shelves, 28 Nov)
        # card V2BR: the reader's own shelf page picks the book; no choice box. No thought after a book: the author took them out
        # 11 Dec ("remove the comments at the end of the book ... Its just extra text to read"), so the shelf only opens the reader
        do = shelf["says"][0]["do"]
        self.assertEqual(do, [{"open": "book", "with": {"shelf": ids}}])
        for t in self.pack["things"]:
            if t["id"] in ("orwyn-shelf-west", "orwyn-shelf-east", "maren-shelf"):
                self.assertEqual([s for s in t["says"][0]["do"] if "if" in s], [], t["id"])
        p = copy.deepcopy(self.pack)
        next(t for t in p["things"] if t["id"] == "bookshelf")["says"][0]["do"][0]["with"]["shelf"][1] = "book-x"
        errs, _ = EE.validate(p, self.ctx(), self.items)
        self.assertTrue(any('no book "book-x"' in x for x in errs), errs)
        self.assertEqual(len(ids), 3)


class Runner:
    """A stand-in for the engine's story core and runner, enough to play the pack's story (no maps, no screens)."""
    ROOMS = {"rowan-house#door", "brindlemere#rowan", "brindlemere#kettle", "brindlemere#fenn"}   # doors with a `to`

    def __init__(self, pack):
        self.p = pack
        self.state = {"flags": [], "quests": {}, "used": [], "gold": 15, "bag": {}, "hero": {"worn": {}}, "notes": {}}
        self.covers, self.said, self.fights = [], [], []

    def ok(self, when):
        return conds.evaluate(when, self.state, self.p["quests"])

    def run(self, script):
        for cmd in script:
            w = next(iter(cmd))
            if w == "say":
                self.said += [x["text"] if isinstance(x, dict) else x for x in cmd["say"]]
            elif w == "hint":
                self.said.append(cmd["hint"])
            elif w == "quest":
                q = self.state["quests"].setdefault(cmd["quest"], {"stage": 0, "done": False})
                if cmd["to"] == "advance":
                    q["stage"] += 1
                elif cmd["to"] == "done":
                    q["done"] = True
            elif w == "note":
                self.state["notes"].setdefault(cmd["quest"], []).append(cmd["note"])
            elif w == "give":
                for i in cmd["give"]:
                    self.state["bag"][i] = self.state["bag"].get(i, 0) + 1
            elif w == "take":
                for i in cmd["take"]:
                    self.state["bag"][i] -= 1
                    if not self.state["bag"][i]:
                        del self.state["bag"][i]
            elif w == "set-flag":
                self.state["flags"].append(cmd["set-flag"])
            elif w == "pick":                        # the engine picks at random; here the first, as the engine with no luck
                if not any(f in self.state["flags"] for f in cmd["pick"]):
                    self.state["flags"].append(cmd["pick"][0])
            elif w == "if":
                self.run(cmd["do"] if self.ok(cmd["if"]) else cmd.get("else", []))
            elif w == "cover":
                self.covers.append(cmd["cover"])
            elif w == "run":
                self.run(self.p["scenes"][cmd["run"]])
            elif w == "battle":                      # a fight: won unless the test says Rowan runs (self.flee); fled, nothing
                self.fights.append(cmd["battle"])
                if not getattr(self, "flee", False):
                    self.run(cmd.get("win", []))
            elif w == "open" and cmd["open"] == "loot":   # the loot screen: TAKE ALL, so the container is emptied (pages/loot.js)
                for i in cmd["with"]["items"]:
                    self.state["bag"][i] = self.state["bag"].get(i, 0) + 1
                self.state["used"].append(cmd["with"]["id"])
            elif w == "choice":                      # a choice step (Rowan's own question since 29 Nov): its ask, then the pick
                if cmd.get("ask"):
                    self.said.append(cmd["ask"])
                pick = getattr(self, "pick", None)
                r = next(r for r in cmd["choice"] if r["say"] == (pick or cmd["choice"][-1]["say"]))
                self.run(r.get("do", []))

    def talk(self, who):
        self.said = []
        t = next(t for t in self.p["talks"][who] if self.ok(t.get("when")))
        self.said += [x["text"] if isinstance(x, dict) else x for x in t["greet"]]
        self.run(t.get("do", []))
        return self.said

    def press_thing(self, tid, pick=None):
        self.said = []
        self.pick = pick
        th = next(t for t in self.p["things"] if t["id"] == tid)
        for e in th["says"]:
            if not self.ok(e.get("when")) or (e.get("once") and tid in self.state["used"]):
                continue
            self.said += [x["text"] for x in e.get("pages", [])]
            if e.get("once"):
                self.state["used"].append(tid)
            if e.get("choice"):
                r = next(r for r in e["choice"] if r["say"] == (pick or e["choice"][-1]["say"]))
                self.run(r.get("do", []))
            self.run(e.get("do", []))
            break
        return self.said

    def trigger(self, kind, match):
        self.said = []
        for t in self.p["triggers"]:
            if t["on"] == kind and match(t) and self.ok(t.get("when")) and not (t.get("once") and t["id"] in self.state["used"]):
                if t.get("once"):
                    self.state["used"].append(t["id"])
                self.run(self.p["scenes"][t["run"]] if "run" in t else t["do"])
        return self.said

    def wear(self, item):
        return self.trigger("wear", lambda t: item in t["items"])

    def enter(self, mid, frm):
        return self.trigger("enter", lambda t: t["map"] == mid and t.get("from") in (None, frm))

    def gate(self, exit_):
        """The first closed gate of the exit answers: its line, or it runs its commands ("ran"; card V2GD); None if all open."""
        for g in self.p["gates"]:
            if g["exit"] == exit_ and not self.ok(g["until"]):
                if g.get("do"):
                    self.run(g["do"])
                    return "ran"
                return g["line"]
        return None

    def door(self, ref):
        for lk in self.p["locks"]:
            if lk["door"] == ref and self.ok(lk["when"]):
                return lk["line"]
        if ref in self.ROOMS:
            return None
        line = self.p["doors"]["*"]["line"]
        return line["new"] if isinstance(line, dict) else line

    def journal_now(self):
        return next((j["text"] for j in self.p["journal"] if self.ok(j.get("when"))), None)


class Rates(unittest.TestCase):
    def test_rate_from_the_sheets_words(self):
        self.assertEqual(EE._rate("about one in 8-10 steps"), 0.11)
        self.assertEqual(EE._rate("one in 10 steps"), 0.1)
        self.assertIsNone(EE._rate("often"))


if __name__ == "__main__":
    unittest.main()


class Walkers(unittest.TestCase):
    """A cellar foe that walks (11 Dec, Thornwood's two Risen; the author: "appear in the game as other character (and approach with
    the exclamation mark to fight when in reach)"): `- walks: <zone>` makes a person (no thing) wandering the zone while the fight is
    open, a talk with no greeting whose steps are Rowan's look and the fight, and a reach trigger that brings them to him."""

    @classmethod
    def setUpClass(cls):
        import subprocess
        cls.tmp = tempfile.mkdtemp()
        r = subprocess.run(["python3", os.path.join(helpers.ROOT, "tools", "story", "compile.py"), "1", "--content", helpers.CONTENT,
                            "--out", cls.tmp], capture_output=True, text=True, cwd=helpers.ROOT)
        assert r.returncode == 0, r.stdout + r.stderr
        cls.pack = load(os.path.join(cls.tmp, "1.json"))

    def test_the_risen_walk(self):
        when = ["left-for-thornwood", "stage:the-restless-crypt:1-4", "not:beaten-tw-risen-1"]
        self.assertNotIn("tw-risen-1", [t["id"] for t in self.pack["things"]])
        place = next(p for p in self.pack["places"] if p["who"] == "tw-risen-1")
        self.assertEqual((place["at"], place["when"], place["walk"]), ("thornwood#risen-1", when, {"wander": "risen-graves-1"}))
        talk = self.pack["talks"]["tw-risen-1"]
        self.assertEqual(len(talk), 1)
        self.assertEqual((talk[0]["when"], talk[0]["greet"]), (when, []))
        fight = talk[0]["do"][-1]
        self.assertEqual((fight["battle"], fight["win"]), ("risen", [{"set-flag": "beaten-tw-risen-1"}]))
        self.assertEqual(talk[0]["do"][0]["do"][0]["say"], ["It's wearing livery. Rotten through, but there's a thorn on it, and a bell."])
        sees = next(t for t in self.pack["triggers"] if t["id"] == "tw-risen-1-sees")
        self.assertEqual((sees["on"], sees["map"], sees["near"], sees["within"], sees["approach"], sees["once"], sees["when"]),
                         ("reach", "thornwood", "risen-1", 3, "tw-risen-1", True, when))
