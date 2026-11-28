"""emit_engine.py (engine v2 DESIGN 6.1, APPENDIX-A A4): the Prologue sheet becomes the engine's story pack.

The pack validates against A4, every player string passes the quote check, each scene's key moments are in it, and a
small stand-in for the engine's runner plays the Prologue's main path through the pack (the journal's notes in the order
found, the east gate opening with Chapter 1)."""
import contextlib
import copy
import io
import json
import os
import tempfile
import unittest

import helpers
import compile as C
import conds
import emit_engine as EE
import emit_phaser as E
import quote
import sheet

SHEET_P = os.path.join(helpers.ROOT, "story", "sheets", "P.json")
GAME_MAPS = os.path.join(helpers.ROOT, "game-v2", "data", "maps")      # the exports the game and the cards share
BOOK1_MD = os.path.join(helpers.ROOT, "story", "drafts", "BOOK-1-childs-history.md")
BOOKS_MD = os.path.join(helpers.ROOT, "story", "BOOKS.md")


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


@unittest.skipUnless(helpers.have_build(helpers.CK96A), "CK96A build not here")
class Pack(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.build = E.Build(helpers.CK96A)
        cls.sheet = load(SHEET_P)
        cls.script = C.load_script(helpers.ROOT, cls.sheet)        # the script, and story/BOOKS.md beside it
        cls.titles = [t["title"] for t in load(os.path.join(helpers.ROOT, "story", "titles.json"))["titles"]]
        cls.flags = load(os.path.join(helpers.ROOT, "story", "flags.json"))["flags"]
        cls.maps = EE.load_maps(helpers.ROOT, [GAME_MAPS] if os.path.isdir(GAME_MAPS) else [])
        cls.pack, cls.items, cls.res = cls.emit(cls.sheet)

    @classmethod
    def emit(cls, sh):
        c = C.Compiler(sh, cls.script, cls.titles, cls.flags, cls.build)
        c.run()
        assert not c.errors and not c.holds, c.errors + c.holds
        return EE.emit(c, sh, "P", cls.build, cls.maps, list(cls.flags), cls.script, helpers.ROOT)

    def ctx(self):
        new_people = [pid for sc in self.sheet["scenes"] for pid, p in (sc.get("people") or {}).items() if p.get("new")]   # Old Hollis
        return EE.context_for(self.build, self.maps, list(self.flags), helpers.ROOT, self.res["books"], new_people)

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

    def test_every_player_string_is_a_quote_kept_or_new(self):
        new = [t for _, t in self.res["new"]]
        kept = [v for _, v in self.res["kept"]]
        self.assertEqual(EE.quote_check(self.pack, self.items, self.script, new, kept, self.res["books"]), [])
        bad = copy.deepcopy(self.pack)
        bad["locks"][0]["line"] = "Listen to it out there. Orwyn's right: nobody goes anywhere tonight."
        errs = EE.quote_check(bad, self.items, self.script, new, kept)
        self.assertEqual(len(errs), 1)
        self.assertTrue(errs[0].startswith('locks[0].line: "Listen to it out there.'), errs)

    def test_a_wrong_quote_in_a_code_only_section_fails_the_compile(self):
        sh = copy.deepcopy(self.sheet)
        next(s for s in sh["scenes"] if s["scene"] == 5)["things"]["bed"]["says"][0]["pages"] = ["Go to bed?"]
        c = C.Compiler(sh, self.script, self.titles, self.flags, self.build)
        c.run()
        self.assertTrue(any('"Go to bed?" is not in the script' in e for e in c.errors), c.errors)

    def test_the_staging_carries_no_player_words(self):
        """STAGING's words are only the title (a quote) and the closed-house line (declared new)."""
        st = copy.deepcopy(EE.STAGING["P"])
        title, doors = st.pop("title"), st.pop("doors")
        self.assertEqual(self.script.find(title)[0], "quote")
        self.assertEqual(doors, {"*": {"line": {"new": "Nobody home."}}})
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
            (lambda p: th(p, "bed")["says"][0]["choice"][0]["do"].__setitem__(0, {"run": "p7"}), 'no scene "p7"'),
            (lambda p: p["places"][2].update(who="maren"), "is not in the cast"),
            (lambda p: th(p, "fathers-chest")["says"][1]["do"][1].update(give=["sword"]), 'no item "sword"'),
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
            args = ["P", "--emit", "engine", "--out", d, "--build", helpers.CK96A,
                    "--books", os.path.join(d, "data", "books.json")]
            if os.path.isdir(GAME_MAPS):
                args += ["--maps", GAME_MAPS]
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(C.main(args), 0)
            self.assertEqual(load(os.path.join(d, "P.json")), self.pack)
            self.assertEqual(load(os.path.join(d, "items.P.json"))["list"][1]["id"], "fathers-note")
            self.assertEqual(load(os.path.join(d, "data", "books.json")), self.res["books"])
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
        self.assertEqual(self.pack["start"][:2], [{"quest": "lost-things", "to": "on"}, {"cover": "prologue"}])
        # then Rowan's reflection, with his face (STAGING "thoughts", the author 28 Nov)
        self.assertEqual({k: v for k, v in self.pack["start"][2].items() if k != "say"}, {"who": "rowan", "mood": "calm"})
        pella = self.pack["talks"]["pella-thrushcombe"][-1]
        self.assertEqual(pella["greet"], ["Morning, Rowan. Up early, for once."])
        self.assertEqual([r["say"] for r in pella["replies"] if not r.get("when")],
                         ["What's that noise downstairs?", "Anything to eat?", "See you, Pella"])
        maren = self.pack["talks"]["elder-maren"][-1]
        self.assertTrue(maren["turn"] and "when" not in maren)
        self.assertEqual(sorted(g["exit"] for g in self.pack["gates"]), ["east", "east", "north", "south", "west"])
        # the east road: the first gate (Scene 0, until chapter-1) owns the road's end and the drawn gate; the second (Scene 7,
        # until chapter-2) is the Prologue's honest end, a line only
        east = [g for g in self.pack["gates"] if g["exit"] == "east"]
        self.assertEqual([(g["until"], "to" in g, "block" in g) for g in east], [("chapter-1", True, True), ("chapter-2", False, False)])
        self.assertEqual(self.pack["doors"]["*"]["line"], {"new": "Nobody home."})
        self.assertEqual(self.pack["encounters"][0]["when"], "armed")

    def test_scene1_orwyn_by_the_pond(self):
        t = self.talk("orwyn", "stage:lost-things:0")
        self.assertEqual(t["greet"][0], "Rowan, lad. Good, you're up.")
        self.assertEqual(t["do"], [{"quest": "lost-things", "to": "advance"}])
        on = self.talk("orwyn", "active:lost-things")
        self.assertEqual([r.get("when") for r in on["replies"]], [None, None, "hollis-tale", None])
        order = [t.get("when") for t in self.pack["talks"]["orwyn"]]
        self.assertLess(order.index("stage:lost-things:0"), order.index("active:lost-things"))
        self.assertTrue(any(j["when"] == "stage:lost-things:1-3" for j in self.pack["journal"]))

    def test_scene2_the_finds(self):
        for tid, spot in (("oak-shield", "reeds"), ("moonpetal-bottle", "north-grass"), ("brass-key-nest", "magpie-nest")):
            th = self.thing(tid)
            self.assertEqual(th["at"], f"brindlemere#{spot}")
            self.assertIn(f"not:used:{tid}", th["show"])
            found = th["says"][0]
            self.assertTrue(found["once"])
            self.assertEqual(found["do"][0], {"quest": "lost-things", "to": "advance"})
            self.assertEqual(found["do"][1]["quest"], "lost-things")
            # Rowan's own thought, said as him with his face (STAGING "thoughts", 28 Nov)
            self.assertEqual({k: v for k, v in th["says"][1]["do"][0].items() if k != "say"}, {"who": "rowan", "mood": "calm"})
        # each find its own line before the mission, never the same twice (STAGING "before_each", the author 28 Nov)
        befores = [t["says"][1]["do"][0]["say"][0] for t in self.pack["things"] if t["id"] in ("oak-shield", "moonpetal-bottle", "brass-key-nest")]
        self.assertEqual(len(set(befores)), 3, befores)

    def test_scene3_the_key(self):
        t = self.talk("orwyn", "stage:lost-things:4")
        self.assertEqual(t["do"], [{"give": ["brass-key", "moonpetal-draught"], "xp": 25,
                                    "line": "Rowan received the Brass Key and a Moonpetal Draught."},
                                   {"quest": "lost-things", "to": "done"}])
        self.assertEqual(self.talk("elder-maren", "done:lost-things")["greet"], ["Your father's key? Well. Well, well."])
        # the Prologue's own items, and the keepsakes (STAGING "keepsakes", 28 Nov)
        self.assertEqual({i["id"] for i in self.items["list"] if i.get("kind") != "keepsake"}, {"moonpetal-draught", "fathers-note"})

    def test_scene4_the_chest(self):
        ch = self.thing("fathers-chest")
        self.assertEqual(ch["at"], "rowan-house#chest")
        self.assertEqual(ch["says"][0]["when"], "chest-opened")       # the empty line before the opening (C2)
        self.assertEqual(ch["says"][1]["when"], ["done:lost-things", "has:brass-key"])
        self.assertEqual(ch["says"][1]["do"], [{"take": ["brass-key"]},
                                               {"give": ["rapier", "leather-armor", "shield", "healing-draught", "fathers-note"]},
                                               {"set-flag": "chest-opened"}])
        fits = next(t for t in self.pack["triggers"] if t["id"] == "p4-fits")
        self.assertEqual((fits["on"], fits["once"], fits["do"]), ("wear", True, [{"hint": "It fits. Almost."}]))
        note = next(i for i in self.items["list"] if i["id"] == "fathers-note")
        self.assertEqual(note["read"], "For the road, when it calls you. - D.")

    def test_scene5_the_storm_and_the_night_at_home(self):
        tr = next(t for t in self.pack["triggers"] if t["id"] == "p5-storm")
        self.assertEqual((tr["on"], tr["map"], tr["from"], tr["when"], tr["run"]),
                         ("enter", "brindlemere", "rowan-house", ["chest-opened", "not:storm-night"], "p5-storm"))
        s = self.pack["scenes"]["p5-storm"]
        say = next(c for c in s if "say" in c)
        self.assertEqual((say["who"], len(say["say"]), say["say"][-1]), ("orwyn", 4, "Go on. Inside with you."))
        self.assertIn({"set-flag": "storm-night"}, s)
        self.assertEqual(s[-1], {"travel": "rowan-house#door"})
        night = ["storm-night", "not:morning"]
        self.assertEqual(self.pack["locks"][0]["when"], night)
        self.assertEqual(self.thing("hearth")["says"][0]["when"], night)
        self.assertEqual([r["say"] for r in self.thing("hearth")["says"][0]["choice"]], ["Eat", "Not now"])
        self.assertEqual(self.thing("bookshelf")["says"][0]["do"][0]["open"], "book")
        bed = self.thing("bed")["says"][0]
        self.assertEqual((bed["when"], bed["choice"][0]["do"]), (night, [{"run": "p6-night"}]))

    def test_scene6_the_night_and_the_bell(self):
        s = self.pack["scenes"]["p6-night"]
        self.assertEqual(sum(1 for c in s if c.get("sound") == "bell"), 3)
        self.assertIn({"place": "rowan", "at": "rowan-house#bed", "pose": "sit"}, s)
        self.assertIn({"set-flag": "morning"}, s)
        lines = [p["text"] for c in s if "say" in c for p in c["say"]]
        self.assertEqual(lines[:4], ["You fall asleep to the sound of the rain.", "A bell. Far off, towards Thornwood.",
                                     "The rain has stopped. The bell has stopped.",
                                     "You lie awake for a long time. Then you sleep."])

    def test_scene7_the_morning(self):
        s = self.pack["scenes"]["p6-night"]
        self.assertEqual(s[-1], {"say": [{"text": "Morning. The storm has gone. The village smells of wet grass."}]})
        self.assertIn({"quest": "the-restless-crypt", "to": "on"}, s)
        m = self.talk("elder-maren", "stage:the-restless-crypt:0")
        self.assertEqual(m["do"][-1], {"cover": "ch1"})
        self.assertEqual(m["do"][0]["give"], ["healing-draught"])
        self.assertEqual(self.talk("mabel-fenn", "morning")["greet"], ["Did you hear it? The bell? Half the village was up."])
        self.assertEqual(self.talk("orwyn", "morning")["greet"][0], "Morning, lad. You heard it too, then.")
        east = next(g for g in self.pack["gates"] if g["exit"] == "east")
        self.assertEqual((east["until"], east["block"]), ("chapter-1", "east-gate"))
        self.assertEqual(self.pack["journal"][0]["when"], "stage:the-restless-crypt:1")

    def test_old_hollis_on_his_bench(self):
        # the script, Scenes 0, 1 and 7 (card V2PP): his bench, his tale (B leaves at any page; hollis-tale after the last page)
        self.assertIn({"who": "old-hollis", "at": "brindlemere#hollis-bench", "facing": "down"}, self.pack["places"])
        t0 = self.talk("old-hollis", None)
        self.assertEqual(t0["greet"][1], {"text": "Sit and listen?"})
        sit, later = t0["replies"]
        self.assertEqual((sit["say"], sit["leave"], sit["skip"], sit["do"]), ("Sit down", True, True, [{"set-flag": "hollis-tale"}]))
        self.assertEqual(sit["pages"][0][:23], "Three hundred years ago")
        self.assertEqual(sit["pages"][-2:], ["Is it true? Of course it's true. The dragon part, anyway. The rest I might have improved.",
                                             "Orwyn's been hollering for you, lad. Go on."])
        self.assertEqual((later["say"], later["pages"]), ("Another time", ["Orwyn's been hollering for you, lad. Go on."]))
        hint = "Orwyn's things? Wind like that, lad, everything ends up where it shouldn't. Look where nobody looks."
        after_tale = "Still hunting Orwyn's things? Think like the wind, lad. Where would you drop a thing you'd stolen?"   # ROWAN-VOICE.md (no line twice)
        t1 = self.talk("old-hollis", ["stage:lost-things:1-3", "not:hollis-tale"])
        self.assertEqual([r["pages"][-1] for r in t1["replies"]], [hint, hint])
        self.assertEqual(self.talk("old-hollis", ["stage:lost-things:1-3", "hollis-tale"])["greet"], [after_tale])
        self.assertEqual(self.talk("old-hollis", "morning")["greet"], ["Bells don't ring themselves, lad. Not that one."])

    def test_the_morning_light(self):
        self.assertIn({"overlay": "morning"}, self.pack["scenes"]["p6-night"])
        self.assertNotIn({"overlay": None}, self.pack["scenes"]["p6-night"])
        lit = [l["map"] for l in self.pack["lights"] if l["overlay"] == "morning"]
        self.assertEqual(lit, ["brindlemere", "rowan-house"])
        self.assertTrue(all(l["when"] == ["morning", "stage:the-restless-crypt:0"] for l in self.pack["lights"] if l["overlay"] == "morning"))

    def test_skip_only_on_a_leave_reply(self):
        p = copy.deepcopy(self.pack)
        hollis = next(t for t in p["talks"]["old-hollis"] if t.get("replies"))   # (an observation's talk comes first, 28 Nov)
        hollis["replies"][0].pop("leave")
        errs, _ = EE.validate(p, self.ctx(), self.items)
        self.assertTrue(any(".skip: true, on a leave reply with pages" in e for e in errs), errs)

    # --- a play through the pack -----------------------------------------------------------------------------------

    def test_the_main_path_plays_through_the_pack(self):
        r = Runner(self.pack)
        r.run(self.pack["start"])
        self.assertEqual(r.covers, ["prologue"])
        self.assertIsNone(r.journal_now())                      # the journal stays empty (Scene 0)
        self.assertEqual(r.press_thing("oak-shield"), ["Somebody's shield, half in the reeds. Orwyn will know whose."])
        self.assertEqual(r.gate("east"), self.pack["gates"][0]["line"])
        r.talk("orwyn")                                          # the hand-over
        self.assertEqual(r.state["quests"]["lost-things"]["stage"], 1)
        said = []
        for tid in ("brass-key-nest", "oak-shield", "moonpetal-bottle"):
            said.append(r.press_thing(tid)[-1])
        self.assertEqual(said, ["Two more to find.", "One more to find.", "That is all three."])
        self.assertEqual(r.state["notes"]["lost-things"], ["I found the key.", "I found the shield.", "I found the draught."])
        self.assertEqual(r.press_thing("oak-shield"), [])        # used: never answers again
        self.assertEqual(r.journal_now(), "I have all three of Orwyn's things. He is waiting by the pond.")
        r.talk("orwyn")
        self.assertTrue(r.state["quests"]["lost-things"]["done"])
        self.assertEqual(r.state["bag"], {"brass-key": 1, "moonpetal-draught": 1})
        r.press_thing("fathers-chest")
        self.assertIn("chest-opened", r.state["flags"])
        self.assertNotIn("brass-key", r.state["bag"])
        self.assertEqual(r.press_thing("fathers-chest"), ["Empty, but for the smell of cedar and old leather."])
        r.state["hero"]["worn"]["weapon"] = "rapier"
        self.assertEqual(r.wear("rapier"), ["It fits. Almost."])
        self.assertEqual(r.wear("shield"), [])                   # once
        self.assertTrue(conds.evaluate(self.pack["encounters"][0]["when"], r.state))
        r.enter("brindlemere", "rowan-house")                    # the storm
        self.assertIn("storm-night", r.state["flags"])
        self.assertEqual(r.door("rowan-house#door"), self.pack["locks"][0]["line"])
        self.assertEqual(r.press_thing("hearth", "Eat"), ["The stew from yesterday, still warm in the pot.",
                                                          "You eat by the fire. You feel better."])
        r.press_thing("bed", "Yes")                              # the night
        self.assertIn("morning", r.state["flags"])
        self.assertIsNone(r.door("rowan-house#door"))           # the door opens again
        self.assertEqual(r.journal_now(), "I heard a bell in the night, from Thornwood. Orwyn said we would go fishing this morning.")
        self.assertEqual(r.gate("east"), self.pack["gates"][0]["line"])
        r.talk("elder-maren")                                    # the hand-over of The Restless Crypt
        self.assertEqual(r.covers, ["prologue", "ch1"])
        self.assertIsNone(r.gate("east"))                        # chapter-1: the east road opens
        self.assertIsNotNone(r.gate("north"))
        self.assertTrue(r.journal_now().startswith("The Thornwood bell rang last night."))
        self.assertIsNone(r.door("brindlemere#kettle"))           # the Kettle's room is exported: the door opens
        self.assertEqual(r.door("brindlemere#barn"), "Nobody home.")

    # --- the chest's locked line (CK-149's line, built here) ------------------------------------------------------

    def test_the_chest_is_locked_until_rowan_has_the_key(self):
        ch = self.thing("fathers-chest")
        locked = "Your father's chest. Locked, as it has been for two winters."
        self.assertEqual(ch["says"][-1], {"when": "not:has:brass-key", "pages": [{"text": locked}]})
        r = Runner(self.pack)
        r.run(self.pack["start"])
        self.assertEqual(r.press_thing("fathers-chest"), [locked])          # Scene 0: no key
        r.state["quests"]["lost-things"] = {"stage": 4, "done": True}
        r.state["bag"]["brass-key"] = 1                                        # Orwyn's gift (Scene 3)
        self.assertTrue(r.press_thing("fathers-chest")[0].startswith("The key turns stiffly."))
        self.assertEqual(r.press_thing("fathers-chest"), ["Empty, but for the smell of cedar and old leather."])
        sh = self.sheet
        self.assertFalse(any(d["card"] == "CK-149" for s in sh["scenes"] for d in s.get("defer") or []))
        self.assertFalse(any("CK-149" in g for g in self.res["gaps"]))

    # --- the books (story/BOOKS.md as data/books.json) -----------------------------------------------------------

    def test_the_books_are_three_with_three_chapters_each(self):
        bk = self.res["books"]
        self.assertEqual(list(bk), ["books", "ask", "back", "mark", "list"])
        self.assertEqual((bk["books"], bk["ask"], bk["back"], bk["mark"]), (1, "Which chapter?", "Put it back", "read"))
        # Rowan's three first, then Orwyn's four (his library, 28 Nov)
        self.assertEqual([b["id"] for b in bk["list"]], ["book-aldermoor", "book-wardens-greenway", "book-hearth", "book-night-watch",
                                                         "book-herbs-greenway", "book-wreckers-charts", "book-dwarven-grammar"])
        self.assertEqual([b["title"] for b in bk["list"][:3]], ["A Child's History of Aldermoor",
                                                            "The Warden's Book of the Greenway", "The Hearth Book"])
        for b in bk["list"]:
            self.assertEqual(set(b), {"id", "title", "blurb", "chapters"})
        # book 1: the approved 12 chapters (story/drafts/BOOK-1-childs-history.md), each with its picture (card V2BR)
        b1 = bk["list"][0]["chapters"]
        self.assertEqual(len(b1), 12)
        self.assertEqual([len(ch["paras"]) for ch in b1], [3, 8, 2, 8, 3, 9, 9, 7, 6, 8, 8, 8])
        for ch in b1:
            self.assertEqual(list(ch), ["title", "paras", "pic"])
            if ch["pic"] is not None:
                self.assertTrue(ch["pic"]["src"].startswith("assets/books/") and ch["pic"]["w"] <= 140 and ch["pic"]["h"] <= 180, ch)
        self.assertEqual(b1[0]["pic"], {"src": "assets/books/star-that-fell.png", "w": 129, "h": 180})
        self.assertTrue(any(ch["paras"][-1].endswith("The last page has been torn out.") for ch in b1))
        # books 2 and 3: three chapters of one paragraph each, no pictures
        for b in bk["list"][1:3]:
            self.assertEqual(len(b["chapters"]), 3, b["id"])
            for ch in b["chapters"]:
                self.assertEqual(list(ch), ["title", "paras"])
                self.assertEqual(len(ch["paras"]), 1)
        # Orwyn's books 4-7 (28 Nov): three chapters each, a few paragraphs, no pictures
        for b in bk["list"][3:]:
            self.assertEqual(len(b["chapters"]), 3, b["id"])
            for ch in b["chapters"]:
                self.assertEqual(list(ch), ["title", "paras"])
                self.assertTrue(2 <= len(ch["paras"]) <= 3, (b["id"], ch["title"]))
        self.assertEqual(bk["list"][2]["chapters"][2]["title"], "The Bell of Thornwood")

    def test_the_pack_holds_the_books_as_the_reader_reads_them(self):
        # D30: pages/reader.js reads content.pack.texts[id] = {title, blurb, chapters: [{title, pages: [...]}]}
        bk = self.res["books"]
        self.assertEqual(list(self.pack["texts"]), [b["id"] for b in bk["list"]])
        for b in bk["list"]:
            self.assertEqual(self.pack["texts"][b["id"]], {k: v for k, v in b.items() if k != "id"})
        self.assertEqual(self.pack["texts"]["book-aldermoor"]["blurb"], "A small schoolbook with a cracked spine.")

    def test_every_book_line_is_a_quote_of_books_md(self):
        with open(BOOKS_MD, encoding="utf-8") as f:
            books = quote.Script(f.read())
        with open(BOOK1_MD, encoding="utf-8") as f:
            book1 = quote.Script(f.read())
        strings = [(p, s) for p, s in EE.player_strings(self.pack, None, self.res["books"]) if p.startswith("books.")]
        # ask/back/mark; title and blurb of each book; book 1: 12 chapter titles and 79 paragraphs; books 2-3: 3 chapters of one
        # paragraph; Orwyn's books 4-7 (28 Nov): 3 chapters each, titles and their paragraphs
        orwyn = [b for b in self.res["books"]["list"][3:]]
        self.assertEqual(len(strings), 3 + 7 * 2 + 12 + 79 + 2 * 3 * 2 + sum(len(b["chapters"]) + sum(len(c["paras"]) for c in b["chapters"]) for b in orwyn))
        pstrings = [s for p, s in EE.player_strings(self.pack, None, None) if p.startswith("texts.")]
        self.assertEqual(sorted(pstrings), sorted(s for _, s in strings[3:]))
        for p, s in strings:
            src = book1 if p.startswith("books.list[0].chapters") else books
            self.assertEqual(src.find(s)[0], "quote", s)
        bad = copy.deepcopy(self.res["books"])
        bad["list"][1]["chapters"][2]["paras"][0] = "A warden owes the road two things."
        errs = EE.quote_check(self.pack, self.items, self.script, [], [v for _, v in self.res["kept"]] +
                              [t for _, t in self.res["new"]], bad)
        self.assertEqual(len(errs), 1)
        self.assertTrue(errs[0].startswith("books.list[1].chapters[2].paras[0]:"), errs)

    def test_a_wrong_book_line_fails_the_compile(self):
        sh = copy.deepcopy(self.sheet)
        sh["books"]["list"][2]["chapters"][1]["text"] = "Mother Hesk said many things. None of them kind."
        sh["books"]["list"][0]["chapters"][1]["paras"][0] = "The spires stood in the sand, and nobody built them."
        c = C.Compiler(sh, self.script, self.titles, self.flags, self.build)
        c.run()
        self.assertTrue(any(e.startswith("books.list[2].chapters[1].text:") and "or story/BOOKS.md" in e
                            for e in c.errors), c.errors)
        self.assertTrue(any(e.startswith("books.list[0].chapters[1].paras[0]:") for e in c.errors), c.errors)
        # without BOOKS.md as a quotable text, the books do not compile at all
        with open(helpers.SCRIPT, encoding="utf-8") as f:
            bare = quote.Script(f.read())
        c = C.Compiler(copy.deepcopy(self.sheet), bare, self.titles, self.flags, self.build)
        c.run()
        self.assertTrue(any(e.startswith("books.list[0].note:") for e in c.errors), c.errors)

    def test_the_sheet_checks_the_books_shape(self):
        self.assertEqual(sheet.validate(self.sheet), [])
        sh = copy.deepcopy(self.sheet)
        sh["books"]["list"][1]["chapters"][0].pop("text")
        sh["books"]["list"][2]["id"] = "book-aldermoor"
        sh["books"]["list"][0]["pages"] = []
        sh["books"]["list"][0]["chapters"][0]["text"] = "both"
        sh["books"]["list"][0]["chapters"][1]["pic"] = "Not A Slug"
        errs = sheet.validate(sh)
        self.assertTrue(any('books.list[0].chapters[0]: needs "text" or "paras", not both' in e for e in errs), errs)
        self.assertTrue(any('books.list[0].chapters[1].pic: expected a picture slug' in e for e in errs), errs)
        self.assertTrue(any('books.list[1].chapters[0]: needs "text" or "paras"' in e for e in errs), errs)
        self.assertTrue(any('books.list[2]: "id" missing or twice' in e for e in errs), errs)
        self.assertTrue(any('books.list[0]: unknown key "pages"' in e for e in errs), errs)

    def test_the_bookshelf_opens_each_book_in_the_reader(self):
        shelf = self.thing("bookshelf")
        self.assertEqual(shelf["at"], "rowan-house#bookshelf")
        ids = [b["id"] for b in self.res["books"]["list"]][:3]     # Rowan's three (Orwyn's are on his shelves, 28 Nov)
        # card V2BR: the reader's own shelf page picks the book; no choice box
        self.assertEqual(shelf["says"], [{"do": [{"open": "book", "with": {"shelf": ids}}]}])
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
        self.covers, self.said = [], []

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
            elif w == "if":
                self.run(cmd["do"] if self.ok(cmd["if"]) else cmd.get("else", []))
            elif w == "cover":
                self.covers.append(cmd["cover"])
            elif w == "run":
                self.run(self.p["scenes"][cmd["run"]])

    def talk(self, who):
        self.said = []
        t = next(t for t in self.p["talks"][who] if self.ok(t.get("when")))
        self.said += [x["text"] if isinstance(x, dict) else x for x in t["greet"]]
        self.run(t.get("do", []))
        return self.said

    def press_thing(self, tid, pick=None):
        self.said = []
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
        g = next(g for g in self.p["gates"] if g["exit"] == exit_)
        return None if self.ok(g["until"]) else g["line"]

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
