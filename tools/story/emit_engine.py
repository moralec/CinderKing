"""The engine emitter (engine v2 DESIGN 6.1; APPENDIX-A A4): a chapter's whole story pack, data/story/<chapter>.json.

    python3 tools/story/compile.py P --out tools/story/out [--maps <dir of .tmj>]

The compiler (compile.py) does every check on the sheet first: each string a quote of the approved script or declared new
(D2), every script line placed, conditions. Only a clean compile is emitted. This module then turns the compiler's model and
the sheet's things, events, locks and gives_quest into the pack, in A4's key order, so two compiles of one sheet are the same
bytes. What the game already has (the cast, the items, the monsters, the declared quests) is asked of sources.Sources.

Sheet 2 still says some of the engine's data in prose ("the first time Rowan steps out of his house after opening the
chest"). Until the sheet holds it (sheet 3's `staging`), STAGING below holds what the prose means for
the engine: spots, which commands a scene runs, the conditions of the storm night. STAGING carries no player words of its
own (its pages are references into the sheet), except the pack title (a quote, checked) and the closed-house line
(new text, approved by the author 27 Nov). Every STAGING entry used is listed in the report as an assumption.

After emitting, validate() checks the pack against A4 (keys, commands of the vocabulary, conditions, flags, spots of the
map exports, people, items, scenes) and quote_check() checks every player-facing string in it once more.
"""
import copy
import glob
import json
import os
import re

import conds
import fit
from sheet import DELETE

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

PACK_KEYS = ["pack", "chapter", "title", "from", "flags", "start", "places", "talks", "things", "scenes", "triggers",
             "quests", "journal", "gates", "locks", "doors", "lights", "patches", "encounters", "texts"]

# APPENDIX-A A9, used when game-v2/src/core/vocab.json does not exist yet (job T-00 writes it).
VOCAB_DEFAULT = {
    "vocab": 1,
    "conditions": ["flag", "done", "active", "stage", "chapter", "not", "has", "used", "armed", "gold", "hurt"],
    "commands": ["say", "choice", "hint", "set-flag", "quest", "note", "give", "take", "heal", "if", "fade", "wait",
                 "overlay", "place", "move", "face", "travel", "sound", "loop", "cover", "open", "battle", "run", "vista"],
    "triggers": ["enter", "wear", "win", "level", "hurt"],
    "objects": ["door", "exit", "block", "zone", "spot"],
    "pages": ["shop", "book", "loot"]}

# APPENDIX-A A8 (the ids the small files will hold), used until game-v2/data/ has them.
AUDIO = {"sounds": {"thunder", "bell", "door"}, "loops": {"rain", "birdsong"}}
OVERLAYS = {"storm", "storm-indoor", "storm-vista", "night", "morning"}   # storm-vista: rain and flashes, no tint (over a vista)
#   # morning: the script's "morning light" (Scenes 6-7), data/overlays.json


class Ref:
    """A reference to words in the sheet: pages of an event of a scene (optionally a slice), or a flag it sets."""
    def __init__(self, scene, event, field="pages", lo=None, hi=None, who=None):
        self.scene, self.event, self.field, self.lo, self.hi, self.who = scene, event, field, lo, hi, who

    def __repr__(self):
        return f"Ref(Scene {self.scene} {self.event}.{self.field}[{self.lo}:{self.hi}])"


class QuestOn:
    """The quest a scene's gives_quest turns on."""
    def __init__(self, scene):
        self.scene = scene


# --- what the sheet's prose means for the engine, until sheet 3 -------------------------------------------------------

STAGING = {"P": {
    "title": "A Small Place",
    "start": [{"quest": "lost-things", "to": "on"}, {"cover": "prologue"}],
    "maps": {"rowan's house": "rowan-house", "brindlemere": "brindlemere"},
    # the defeat steps of a quest (story/quests.json, a step of type defeat): the object A starts the fight on, where it stands, its picture
    # three stages (story/drafts/PROLOGUE-THREE-STAGES.md, the author 29 Nov: "change the order so the storm happens AFTER beating the
    # ham eater"): the Ham Thief hides in the corner crate stack, a fight the moment Rowan searches it (no picture: the crates are
    # painted); its look line is the cellar file's section `search`; "monster": the named variant ham-thief (12 HP, 50 XP)
    "defeats": {"cellar-rats": {1: {"id": "ham-thief", "at": "kettle-cellar#crates", "monster": "ham-thief", "backdrop": "cellar",
                                    "search": "crates"}}},
    # the rest of the cellar (same plan): the drafts file's sections, one thing per section at kettle-cellar#<section>, while the
    # mission is open (`while`), each fight's win setting beaten-cellar-<section>; its `enter` section is Rowan's thought on the first
    # step down
    "cellar": {"file": "story/drafts/KETTLE-CELLAR.md", "map": "kettle-cellar", "while": "stage:cellar-rats:1", "backdrop": "cellar"},
    # quests whose last talk pays the declared reward's gold as well as its XP
    "pays_gold": ("cellar-rats",),
    "places": [
        {"who": "orwyn", "when": ["storm-night", "not:morning"], "at": None},
        {"who": "orwyn", "at": "brindlemere#pond-bench", "facing": "down"},
        # the author, 28 Nov (prologue review): Maren inside her cottage in the morning, by her desk (story/drafts/MAREN-COTTAGE.md)
        {"who": "elder-maren", "when": "morning", "at": "maren-cottage#maren-desk", "facing": "down"},
        {"who": "elder-maren", "at": "brindlemere#maren-door", "facing": "down"},
        # stage 2 (PROLOGUE-THREE-STAGES.md): after the chest Pella waits by the well until Rowan takes her mission, then goes back
        # behind her bar
        {"who": "pella-thrushcombe", "when": "stage:cellar-rats:0", "at": "brindlemere#pella-well", "facing": "left"},
        {"who": "pella-thrushcombe", "at": "brass-kettle#bar", "facing": "down"},
        {"who": "mabel-fenn", "at": "fenn-store#counter", "facing": "down"},
        # Old Hollis "on the bench by his hut" (Scenes 0 and 7): the bench under his window, 4..5,31 (a solid cell of the hut,
        # like the signs: Rowan talks to him from the lane below, 5,32); no sitting picture yet, so he stands at it facing down
        {"who": "old-hollis", "at": "brindlemere#hollis-bench", "facing": "down"}],
    # the fetch steps of a quest: which object each step's find is, where it lies, its picture
    "finds": {"lost-things": {1: {"id": "oak-shield", "at": "brindlemere#reeds", "sprite": "ui:shield"},
                              2: {"id": "moonpetal-bottle", "at": "brindlemere#north-grass", "sprite": "ui:bottle"},
                              3: {"id": "brass-key-nest", "at": "brindlemere#magpie-nest", "sprite": "ui:key"}}},
    "gates": {"brindlemere": {"to": {"east": "thornwood#west"}, "block": {"east": "east-gate"}}},
    # "the storm night": a flag that holds until another is set; Scene 5's objects and lock use the span
    "spans": {"storm-night": "morning"},
    "events": {
        # stage 3 (PROLOGUE-THREE-STAGES.md): the storm on leaving the Brass Kettle with Rats in the Kettle done
        "storm": {"trigger": {"id": "p5-storm", "on": "enter", "map": "brindlemere", "from": "brass-kettle",
                              "when": ["done:cellar-rats", "not:storm-night"], "once": True, "run": "p5-storm"}},
        "night": {"scene": "p6-night"},
        "wear-line": {"trigger": {"id": "p4-fits", "on": "wear", "items": ["rapier", "leather-armor", "shield"],
                                  "once": True}},
        # CK-126, approved 28 Nov (prologue review): rats common, a fox (SRD Jackal) and a stray dog (SRD Mastiff) now and then
        "encounters": {"map": "brindlemere", "foes": ["rat", "rat", "rat", "fox", "stray-dog"], "backdrop": "town"},
        # the Chapter 1 cover is the milestone of leaving Brindlemere by the east road once Maren has sent Rowan (the author,
        # 30 Nov: "it should wait until he leaves the area to the graveyard area. That is the milestone"); a gate that runs commands
        # (card V2GD) between the closed road and its honest end
        "cover": {"cover": "ch1", "at": {"map": "brindlemere", "exit": "east", "after": "stage:the-restless-crypt:1-5",
                                         "flag": "left-for-thornwood"}},
    },
    # stage 2 starts as Rowan steps out with his father's gear (PROLOGUE-THREE-STAGES.md): the mission switched on, unseen (stage 0:
    # "Quest added" shows when Pella hands it over at the well, its first advance)
    "triggers": [{"id": "p4-rats", "on": "enter", "map": "brindlemere", "from": "rowan-house",
                  "when": ["chest-opened", "not:active:cellar-rats", "not:done:cellar-rats"], "once": True,
                  "do": [{"quest": "cellar-rats", "to": "on"}]}],
    "scenes": {
        # Orwyn at the Kettle's door, two cells below it, facing Rowan as he comes out; after his lines a fade, and Rowan is home
        "p5-storm": [
            {"overlay": "storm"}, {"place": "orwyn", "at": "brindlemere#kettle-step", "facing": "up"},
            {"fade": "in"}, {"sound": "thunder"},
            {"say": Ref(5, "scene"), "who": Ref(5, "scene", "who")},
            {"fade": "out"}, {"set-flag": Ref(5, "storm", "set-flag")}, {"travel": "rowan-house#door"}],
        "p6-night": [
            {"fade": "out"}, {"loop": "rain"}, {"say": Ref(6, "night", lo=0, hi=1)},
            # the storm-night vista (card V2VS; the author, 30 Nov: "This is awesome and approved"): no words, the crypt in the
            # distance as the storm breaks, its own three bells; the rain and the flashes fall over it, without the room's tint
            {"overlay": "storm-vista"}, {"vista": "storm-crypt"}, {"loop": None},
            {"overlay": "night"}, {"place": "rowan", "at": "rowan-house#bed", "pose": "sit"}, {"fade": "in"},
            {"say": Ref(6, "night", lo=1, hi=4)},
            # a night's sleep heals (the author, 30 Nov: "I did not heal back after the night")
            {"fade": "out"}, {"set-flag": Ref(6, "night", "set-flag")}, {"heal": "full"}, {"quest": QuestOn(7), "to": "on"},
            {"overlay": "morning"}, {"place": "rowan", "at": "rowan-house#bedside", "facing": "down"}, {"fade": "in"},
            {"loop": "birdsong"},
            {"say": Ref(7, "scene")}]},
    # map patches (card V2MP): a picture over the map's ground while its gate is open. The east gate open, hidden behind the stone
    # (the author, 30 Nov: "This is approved"); `gate` names the gate's block, and the patch shows while that gate's until holds
    "patches": [{"map": "brindlemere", "id": "east-gate-open", "image": "assets/patches/brindlemere-east-gate-open.png",
                 "at": [910, 158], "gate": "east-gate"}],
    "lights": [
        {"map": "brindlemere", "when": ["storm-night", "not:morning"], "overlay": "storm"},
        {"map": "rowan-house", "when": ["storm-night", "not:morning"], "overlay": "storm-indoor"},
        {"map": "brindlemere", "when": ["morning", "stage:the-restless-crypt:0"], "overlay": "morning"},
        {"map": "rowan-house", "when": ["morning", "stage:the-restless-crypt:0"], "overlay": "morning"}],
    "doors": {"*": {"line": {"new": "Nobody home."}}},
    # the signs Rowan reads with A (CK-163, card V2SG): a thing per sign at its spot, its pages the words of the drafts file
    # (new text, wired 27 Nov at the author's "wire everything now", to review there), narration with no speaker
    "signs": {"file": "story/drafts/SIGNS.md",
              "at": {"crossroads-sign": "brindlemere#crossroads-sign", "notice-sign": "brindlemere#notice-sign"}},
    # a reply asked once goes, or gives way to a follow-up (the author, 27 Nov; card V2RA): which, and the follow-ups' words, from the
    # drafts file (new text, wired 28 Nov at the author's "wire everything now", to review there); a leave reply never
    "follow-ups": {"file": "story/drafts/FOLLOW-UPS.md"},
    # things to look at in the pilot house (CK-165, 28 Nov): read like the signs, from the house's drafts file (new text, wired at the
    # author's "wire everything now", to review there)
    # the village's things to look at (the author, 28 Nov: "the well, the fields, etc ... Same exactly as the signposts"): read like
    # the signs, from the drafts file (new text, wired at "wire everything now", to review there)
    "scenery": {"file": "story/drafts/SCENERY.md",
                "at": {k: "brindlemere#" + k for k in ["well", "wheat-north", "wheat-west", "hay", "honey-jars", "kettle-cart",
                                                         "fenn-barrow", "garden-bed", "pond", "mill-wheel", "waystation-ruin", "woodpile"]}},
    # looking unlocks talking (the author, 28 Nov: "look at the apples, think 'those look delicious' and then ask the lady and get one
    # for free"): the drafts file's sections; new text, wired at "wire everything now", to review there
    "observations": {"file": "story/drafts/OBSERVATIONS.md"},
    # barrels, crates and sacks (the author, 29 Nov: "All barrels and crates should have a yellow arrow. If they are together they
    # count as one ... some can be empty. Or some can be locked"; the list approved: "The barrels are all approved"): a section per
    # painted group, its spot `at:`, its `> ` line said once by Rowan, then used (the arrow goes)
    "containers": {"file": "story/drafts/CONTAINERS.md"},
    # Rowan's own lines show his face (the author, 28 Nov: "every time certain self reflection appears it should include his face"): the
    # pack's narration pages that are his thoughts, said as Rowan; and his reflection when the game starts, after the cover (new text)
    # Rowan's own words and the lines that replace repeats (the author, 28 Nov): story/drafts/ROWAN-VOICE.md, sections intro,
    # before <find id>, reword <person> <when...>; new text, wired, to review
    "voice": {"file": "story/drafts/ROWAN-VOICE.md"},
    # deeper talks (the author, 28 Nov: "just like with a real person you can get them out more"): chained answers, new talks,
    # the keepsakes shown to people; story/drafts/TALKS.md (its head says how to write it); new text, wired, to review
    "talks": {"file": "story/drafts/TALKS.md"},
    "thoughts": {"who": "rowan", "mood": "calm", "roads": True,
                 "lines": ["Two more to find.", "One more to find.", "That is all three.", "Someone's things. Orwyn will know whose."]},
    # the keepsakes (CK-165; wired 28 Nov at the author's "wire everything now", to review): the table of the drafts file, one thing
    # per row at its spot (A picks it up once: its desc as the page, the item given; the item itself is in data/items.json)
    "keepsakes": {"file": "story/drafts/KEEPSAKES.md", "map": "brindlemere"},
    # Rowan's tips (the author, 28 Nov: "some of his own reflections as tips"; approved 28 Nov): his thoughts only, once each, on a
    # trigger; what to press is a separate (i) help popup ("- help:", not wired until the popup is designed)
    "tips": {"file": "story/drafts/TIPS.md"},
    # Orwyn's house, the library (the author, 28 Nov): its things' words and its two shelves of books (story/BOOKS.md 4-7); new
    # text, wired, to review
    "library": {"file": "story/drafts/ORWYN-HOUSE.md",
                "at": {"orwyn-shield": "orwyn-house#shield", "orwyn-desk": "orwyn-house#desk", "orwyn-charts": "orwyn-house#charts",
                       "orwyn-bed-book": "orwyn-house#bed-book", "orwyn-rods": "orwyn-house#rods",
                       "orwyn-side-shelf": "orwyn-house#side-shelf", "orwyn-stack": "orwyn-house#stack",
                       "orwyn-stove": "orwyn-house#stove"},
                "shelves": {"orwyn-shelf-west": ["orwyn-house#shelf-west", ["book-night-watch", "book-herbs-greenway"]],
                            "orwyn-shelf-east": ["orwyn-house#shelf-east", ["book-wreckers-charts", "book-dwarven-grammar"]],
                            # Maren's one book (approved outline, prologue review 28 Nov; story/BOOKS.md 8)
                            "maren-shelf": ["maren-cottage#bookshelf", ["book-brindlemere-rolls"]]}},
    # the chapel of Aurelan (the author, 30 Nov: "the place to put the candle he got ... he gets healed and a boost of XP";
    # approved 30 Nov): its things' words; the candle rack is chapel_candles() (three states from the same file)
    "chapel": {"file": "story/drafts/CHAPEL.md",
               "at": {"chapel-altar": "chapel#altar", "chapel-window": "chapel#window", "chapel-bell-rope": "chapel#bell-rope",
                      "chapel-board": "chapel#board"},
               "candles": {"at": "chapel#candles", "item": "candle-stub", "flag": "candle-lit", "xp": 50}},
    "looks": {"file": "story/drafts/MAREN-COTTAGE.md",
              "at": {"maren-painting": "maren-cottage#painting", "maren-hearth": "maren-cottage#hearth",
                     "maren-ledger": "maren-cottage#desk"}},
    "items": {"fathers-note": {"kind": "note", "icon": "ui:note", "quest": True},
              "moonpetal-draught": {"kind": "potion", "icon": "ui:bottle", "quest": True}},
    # what the pack cannot carry yet: listed in the report as gaps
    "known_gaps": [
        "the chest's give has no `line`, so the engine's standard received line (data/texts.json) follows the chest's "
        "pages; the script gives no received line here",
        "after Maren's hand-over, Maren falls back to her Scene 3 line (done:lost-things): the script gives her no later words",
        "Rats in the Kettle is the old game's quest cellar-rats, since 29 Nov the Prologue's stage 2 (story/drafts/PROLOGUE-THREE-STAGES.md): "
        "on, unseen, as Rowan steps out with his father's gear (trigger p4-rats; its stage-0 page \"Pella at the Brass Kettle looks "
        "worried about something.\" is never shown, the journal listing a quest from its first advance); Pella hands it over at the "
        "well (new words); the cellar's rats, giant rats and the Ham Thief (story/drafts/KETTLE-CELLAR.md; ham-thief, a named giant "
        "rat of 12 HP, 50 XP, must be in data/srd/monsters.json and data/battle.json); Pella pays the old reward (50 XP, 10 gp, a "
        "healing draught). Her last page is cut to \"Bless you.\": \"Supper is on the house\" must go (author, 24 Nov). The storm "
        "comes after it, on leaving the Kettle (stage 3)",
        "the four Prologue rooms are the painted rooms the author approved on 27 Nov (board/designs/painted-rooms/; the "
        "Kettle's cellar is art/machine/out/kettle-cellar/p01, no longer a placeholder); the Ham Thief's picture is the old "
        "build's giant-rat portrait shrunk to 16 px (assets/foes/giant-rat.png)",
        "The Restless Crypt is on (stage 0) from the night, so the journal's quest list shows it before Maren hands it "
        "over, with no text (APPENDIX-C C2 turns it on in the night)",
        "the morning light (Scenes 6-7) is a warm tint over the map, the overlay \"morning\" of data/overlays.json (new: A8 had "
        "storm, storm-indoor and night): on in Rowan's room as the night ends (p6-night) and on brindlemere and rowan-house from "
        "the morning until Maren's hand-over (stage:the-restless-crypt:0); the Kettle and Fenn's are indoors and keep their light; "
        "the puddles and the fallen branch are art (set-dressing, below)",
        "Old Hollis stands at brindlemere#hollis-bench (the bench under his hut's window, 5,31) facing down: the script has him "
        "on the bench, but the cast has no sitting picture (a pose for later art); his walking sheet and portrait are stand-ins "
        "cut from the sprite pilot's Hollis (PROVENANCE.md, marked STAND-IN)",
        "Old Hollis's tale (story/TALES.md piece 5, word for word): 12 pages, cut at the sentences; the TALES paragraph's "
        "\"He taps his nose.\" is left out, as the script's last line has it; B on any page of it ends the talk (reply `skip`, "
        "card V2PP) and hollis-tale is then not set: the tale counts as heard only when its last page is turned",
        "the find spots are Claude's placement (tools/maps/places/brindlemere.json): magpie-nest moved west (5,22, by the "
        "trees, as the script and Mabel say); reeds (29,29, the pond's east bank) is still to check against \"south-east, "
        "by the water\"",
        "the Brass Kettle's cellar stairs (brass-kettle#stairs and #stairs-east, entered only with up) lead to "
        "kettle-cellar#door, and its stairs back to brass-kettle#stairs (arriving below them)",
        "Pella and Mabel stand behind the bar and the counter (brass-kettle#bar, fenn-store#counter): Rowan talks to them "
        "across it (A facing a counter cell, APPENDIX-A A2 amendment of 27 Nov)",
        "rowan-house#bookshelf is the painted bookshelf (4..5, 2); its three books are not singled out among the spines",
        "the books' chapters are whole texts (data/books.json): the reader splits each into boxes; the box measure is not "
        "run on them",
        "the east gate's open and shut pictures, and the map thornwood, do not exist yet",
    ],
    # events that are not engine data (an art question): listed in the report as gaps
    "not_data": {"set-dressing": "the morning's look (puddles, a fallen branch, two rods by the bench) is art: a second "
                                 "picture of Brindlemere or sprites shown when: morning (APPENDIX-C, Scene 7)"},
}}

ASSUMED = [
    "the pack title \"A Small Place\" (story/titles.json; the sheet has no title)",
    "start: lost-things on at stage 0, then the cover \"prologue\" (Scene 0: the only mission is Orwyn's; the cover)",
    "places: Orwyn at brindlemere#pond-bench, off the map on the storm night; Maren at brindlemere#maren-door; Pella at "
    "brass-kettle#bar and Mabel at fenn-store#counter (behind the bar and the counter), all facing down",
    "finds: the shield at brindlemere#reeds, the draught at brindlemere#north-grass, the key at brindlemere#magpie-nest "
    "(spots of tools/maps/places/brindlemere.json); ids oak-shield, moonpetal-bottle, brass-key-nest (A7); sprites "
    "ui:shield, ui:bottle, ui:key",
    "gates: the east road leads to thornwood#west (no such map yet) and its drawn gate is the block east-gate; the other "
    "roads have no `to` (closed until chapter-2)",
    "the storm night is [storm-night, not:morning]: used for the hearth, the bed, the house door's lock and the lights",
    "p5-storm and p6-night: the command lists of DESIGN 4.3 (since 29 Nov, three stages: Orwyn at brindlemere#kettle-step facing "
    "up, below the Kettle's door; after his lines a fade and Rowan travels to rowan-house#door; the bell three times with waits of 1800 ms; Rowan sits up at rowan-house#bed; "
    "the morning at rowan-house#bedside); the quest the-restless-crypt is turned on in the night (APPENDIX-C C2)",
    "the wear trigger p4-fits fires on the rapier, leather-armor or shield, once",
    "encounters: the wheat zone (the places file's fields) of brindlemere, rate from the sheet's \"about one in 8-10 "
    "steps\" (1/9), foes [\"rat\"] as a stand-in: the Prologue's foe list is not decided",
    "Maren's hand-over ends with the cover \"ch1\" (the sheet's cover event, when Rowan takes Maren's mission)",
    "the bookshelf opens the reader's shelf of the sheet's books in order (data/books.json; ids book-aldermoor, "
    "book-wardens-greenway, book-hearth): {\"open\": \"book\", \"with\": {\"shelf\": [<id>...]}} (card V2BR)",
    "the books are in the reader's shape (card V2BR, pages/reader.js) in the pack's `texts` ({id: {title, blurb, chapters: "
    "[{title, paras, pic?}]}}, the sheet's note as the blurb; book 1's chapters with their pictures) and in data/books.json ({\"books\": 1, "
    "\"ask\", \"back\", \"mark\", \"list\": [{id, title, blurb, chapters}]}): the reader reads the pack's; the file "
    "keeps them game-wide for later chapters",
    "items: fathers-note kind note, icon ui:note; moonpetal-draught kind potion, icon ui:bottle",
    "cellar-rats (Rats in the Kettle): side, chapter P, turned on by the trigger p4-rats (out of the house after the chest; three "
    "stages, 29 Nov); its defeat step is the painted crate stack kettle-cellar#crates, searched (the Ham Thief, monster ham-thief); "
    "Pella waits at brindlemere#pella-well while it is at stage 0; the last talk gives the old reward's gold too; the storm "
    "(p5-storm) on entering brindlemere from brass-kettle once it is done, Orwyn at brindlemere#kettle-step",
    "the signs: crossroads-sign at brindlemere#crossroads-sign (the signpost by the road, directions) and notice-sign at "
    "brindlemere#notice-sign (the board by Fenn's, village notices), their words from story/drafts/SIGNS.md (new text, wired "
    "27 Nov, to review); no sprite (painted on the map), solid as the map cell already is",
    "follow-ups: a reply Rowan has asked goes (`once`) or gives way to its follow-up (`then`), each with an `id` the save's `asked` "
    "remembers; which, and the follow-ups' words, from story/drafts/FOLLOW-UPS.md (new text, wired 28 Nov, to review)",
    "Old Hollis (new to the cast: old-hollis) at brindlemere#hollis-bench facing down, all the Prologue long; his Scene 1 talk "
    "while lost-things is at 1-3 and the tale not heard, his hint as a line once it is ([stage:lost-things:1-3, hollis-tale]); "
    "\"Sit down\" sets hollis-tale after the last page (`do`), B leaves at any page (`skip`)",
    "the morning light: the overlay morning on brindlemere and rowan-house while [morning, stage:the-restless-crypt:0], and in "
    "p6-night in place of no overlay when the room fades up in the morning",
    "lost-things: 25 xp on Orwyn's last talk (the old build's reward; the script: \"25 XP as today\")",
    "a person's entries: quest-step talks first (later stage first), then talks with a condition (later scene first), "
    "then lines with a condition, then a talk with no condition, then plain lines",
]


# --- inputs -------------------------------------------------------------------------------------------------------------

def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def load_vocab(root=ROOT):
    v = load_json(os.path.join(root, "game-v2", "src", "core", "vocab.json"))
    return (v, "game-v2/src/core/vocab.json") if v else (VOCAB_DEFAULT, "APPENDIX-A A9 (vocab.json not written yet)")


def load_maps(root=ROOT, extra_dirs=()):
    """{map id: {"spots", "doors", "exits", "blocks", "zones", "source"}} from the map exports: the places files
    (tools/maps/places/*.json) and any .tmj in the given folders or game-v2/data/maps/ (a .tmj wins; the installed
    one last). A name missing from an installed map is an error; from any other export, a warning (a gap)."""
    maps = {}
    for p in sorted(glob.glob(os.path.join(root, "tools", "maps", "places", "*.json"))):
        d = load_json(p)
        m = maps.setdefault(d["id"], {"spots": set(), "doors": set(), "exits": set(), "blocks": set(), "zones": set(),
                                      "source": os.path.relpath(p, root), "tmj": False})
        m["spots"] |= set(d.get("spots", {}))
        m["doors"] |= set(d.get("to", {}))
        if d.get("block"):
            m["blocks"].add(d["block"])
        if d.get("fields"):
            m["zones"].add(d["fields"])
    installed = os.path.join(root, "game-v2", "data", "maps")
    for folder in [*extra_dirs, installed]:
        for p in sorted(glob.glob(os.path.join(folder, "*.tmj"))):
            t = load_json(p)
            mid = next((x["value"] for x in t.get("properties", []) if x["name"] == "id"), None)
            if not mid:
                continue
            m = {"spots": set(), "doors": set(), "exits": set(), "blocks": set(), "zones": set(),
                 "source": os.path.relpath(p, root), "tmj": True,
                 "installed": os.path.abspath(folder) == os.path.abspath(installed)}
            for layer in t.get("layers", []):
                for o in layer.get("objects", []) if layer.get("type") == "objectgroup" else []:
                    key = {"spot": "spots", "door": "doors", "exit": "exits", "block": "blocks", "zone": "zones"}.get(o.get("type"))
                    if key:
                        m[key].add(o["name"])
            maps[mid] = m
    return maps


# --- the emitter ------------------------------------------------------------------------------------------------------

class Emitter:
    def __init__(self, c, sh, chapter, src, maps, flags_registry, root=ROOT):
        self.c, self.sh, self.chapter, self.b = c, sh, chapter, src       # b: sources.Sources
        self.maps, self.flags_registry, self.root = maps, flags_registry, root
        self.st = STAGING.get(chapter)
        if self.st is None:
            raise SystemExit(f"emit_engine: no staging for chapter {chapter} (sheet 3 will make it unnecessary)")
        self.errors, self.warnings, self.gaps = [], [], []
        self.new = [(p, t) for p, t, _ in c.new]          # new texts the compiler listed
        self.fit = []                                    # the old fit model's verdicts (warnings, RD4)
        self.scenes_done = {}                            # scene -> [what it became]
        self.used_events = set()
        self.books = c.model.get("books")
        self.book_by_title = {b["title"]: b["id"] for b in (self.books or {}).get("list", [])}

    def became(self, scene, what):
        self.scenes_done.setdefault(scene, []).append(what)

    # words of the code-only sections (the compiler has already checked each one)
    def text(self, v, path):
        if isinstance(v, str):
            return v
        if isinstance(v, dict) and "new" in v:
            return v["new"]
        self.errors.append(f"{path}: {v!r} is not a text (a quote, or {{\"new\": \"...\"}})")
        return ""

    def narration(self, pages, path):
        """Object and narration pages: every page a {"text"} (no speaker)."""
        out = []
        for i, p in enumerate(pages or []):
            if isinstance(p, dict) and "text" in p:
                out.append({"text": self.text(p["text"], f"{path}[{i}]")})
            else:
                out.append({"text": self.text(p, f"{path}[{i}]")})
        return out

    def spoken(self, pages, path):
        out = []
        for i, p in enumerate(pages or []):
            out.append({"text": self.text(p["text"], f"{path}[{i}]")} if isinstance(p, dict) and "text" in p
                       else self.text(p, f"{path}[{i}]"))
        return out

    def scene_of(self, n):
        return next((s for s in self.sh["scenes"] if s["scene"] == n), None)

    def event(self, scene, name, path="staging"):
        sc = self.scene_of(scene) or {}
        ev = next((e for e in sc.get("events") or [] if e.get("event") == name), None)
        if ev is None:
            self.errors.append(f"{path}: Scene {scene} has no event \"{name}\"")
        else:
            self.used_events.add((scene, name, id(ev)))
        return ev

    def resolve(self, v, path):
        """A staging value with its references into the sheet filled in."""
        if isinstance(v, Ref):
            ev = self.event(v.scene, v.event, path) or {}
            if v.field == "pages":
                pages = ev.get("pages") or []
                pages = pages[v.lo:v.hi] if v.lo is not None else pages
                return (self.spoken if ev.get("who") else self.narration)(pages, f"{path}<{v!r}>")
            return ev.get(v.field)
        if isinstance(v, QuestOn):
            gq = (self.scene_of(v.scene) or {}).get("gives_quest") or {}
            if len(gq) != 1:
                self.errors.append(f"{path}: Scene {v.scene} should give one quest, gives {sorted(gq)}")
                return None
            return next(iter(gq))
        if isinstance(v, dict):
            return {k: self.resolve(x, f"{path}.{k}") for k, x in v.items()}
        if isinstance(v, list):
            return [self.resolve(x, f"{path}[{i}]") for i, x in enumerate(v)]
        return v

    def at(self, prose, path):
        """'rowan's house: the chest at the foot of the bed' -> 'rowan-house#chest' (a spot or door of the export)."""
        if isinstance(prose, str) and re.match(r'^[a-z0-9-]+#[a-z0-9-]+$', prose):
            return prose
        m = re.match(r"^(.+?):\s*(?:the\s+)?(.+)$", str(prose))
        mid = self.st["maps"].get(m.group(1).strip().lower()) if m else None
        if not mid:
            self.errors.append(f"{path}: \"{prose}\" names no map the staging knows")
            return None
        known = self.maps.get(mid, {})
        names = (known.get("spots", set()) | known.get("doors", set()))
        words = re.findall(r"[a-z]+", m.group(2).lower())
        spot = next((w for w in words if w in names), None)
        if spot is None:
            spot = words[0]
            self.gaps.append(f"{path}: \"{prose}\" -> {mid}#{spot}, a spot the map export does not have yet "
                             f"(add it to tools/maps/places/{mid}.json)")
        return f"{mid}#{spot}"

    def span(self, when):
        """Scene objects on the storm night: storm-night -> [storm-night, not:morning]."""
        if isinstance(when, str) and when in self.st["spans"]:
            return [when, "not:" + self.st["spans"][when]]
        return when

    # --- sections -------------------------------------------------------------------------------------------------

    def emit(self):
        st, c, b = self.st, self.c, self.b
        lengths = b.quest_lengths()
        quests_meta = {}
        quest_ids = list(c.model["quests"])
        self.keepsake_rows()
        quest_ids += [q for q in (getattr(self, "_ks_quests", None) or {}) if q not in quest_ids]
        for sc in self.sh["scenes"]:
            for qid in (sc.get("gives_quest") or {}):
                if qid not in quest_ids:
                    quest_ids.append(qid)
        # the record of a quest is written by one pack: the one its declaration names (D16). Those this chapter names come
        # first, in the order it names them; then the pack's other declared quests (one a trigger turns on, say)
        quest_ids += [q for q, d in b.quests.items() if d.get("pack") == self.chapter and q not in quest_ids]
        for qid in quest_ids:
            bq = b.quest(qid)
            if bq is None:
                self.errors.append(f"quests.{qid}: the quest is not declared: add it to story/quests.json (name, kind, chapter, pack)")
                continue
            if bq.get("pack") != self.chapter:
                continue                  # another pack holds its record; this chapter gives it talks, things and journal lines only
            meta = {"name": (c.declared.get(qid) or {}).get("name"), "kind": bq.get("kind"), "chapter": bq.get("chapter"),
                    "giver": bq.get("giver")}
            for sc in self.sh["scenes"]:
                g = (sc.get("gives_quest") or {}).get(qid)
                if g and g.get("giver"):
                    meta["giver"] = g["giver"]
            if bq.get("from"):
                # its name and giver are the draft's (D24): approved words of a draft, listed with the other draft text
                kq = self.draft_quest(bq["from"], qid)
                meta.update(name=kq.get("name"), giver=kq.get("giver"))
                if kq.get("name"):
                    self.new.append((f"quests.{qid}.name", kq["name"]))
            quests_meta[qid] = meta

        talks, things, journal = {}, [], []
        triggers_early = []
        step_talks = {}
        # quest steps: talks for talk steps, objects for fetch steps
        for qid, qm in c.model["quests"].items():
            bq = dict(b.quest(qid) or {})
            bq["steps"] = bq.get("steps") or []
            steps = dict(qm["steps"])
            setf = dict((k, v) for k, v in qm["set"] if not _is_delete(v))
            fetch = [n for n in sorted(steps) if n < len(bq["steps"]) and bq["steps"][n].get("type") == "fetch"]
            # a defeat step needs no words in the sheet: its object is staged (STAGING "defeats")
            fights = {i for i, x in enumerate(bq["steps"]) if x.get("type") == "defeat" and i in self.st.get("defeats", {}).get(qid, {})}
            for n in sorted(set(steps) | fights):
                fields = dict((k, v) for k, v in steps.get(n, []) if not _is_delete(v))
                bstep = bq["steps"][n] if n < len(bq["steps"]) else {}
                if bstep.get("type") == "talk":
                    who = bstep.get("npc")
                    last = n == len(bq["steps"]) - 1
                    do = []
                    if fields.get("gives"):
                        g = {"give": list(fields["gives"])}
                        xp = (bq.get("reward") or {}).get("xp") if last else None
                        gold = (bq.get("reward") or {}).get("gold") if last and qid in self.st.get("pays_gold", ()) else None
                        if gold:
                            g["gold"] = gold
                        if xp:
                            g["xp"] = xp
                        if fields.get("received"):
                            g["line"] = fields["received"]
                        do.append(g)
                    do.append({"quest": qid, "to": "done" if last else "advance"})
                    t = {"when": f"stage:{qid}:{n}", "greet": list(fields.get("pages") or []), "do": do}
                    step_talks.setdefault(who, []).append((qid, n, t))
                    self.became(_scene_of_step(self.sh, qid, n), f"{who}'s talk at stage:{qid}:{n} ({do[-1]['to']})")
                elif bstep.get("type") == "fetch":
                    pass
                elif bstep.get("type") == "defeat":
                    th = self.defeat(qid, n, bstep, fields)
                    if th:
                        things.append(th)
                else:
                    self.errors.append(f"quests.{qid}.steps.{n}: story/quests.json says type {bstep.get('type')!r} for this "
                                       f"step; a sheet gives words to talk, fetch and defeat steps")
            if fetch:
                things += self.finds(qid, fetch, steps, setf, lengths)
            for n in sorted(steps):
                for k, _ in steps[n]:
                    if k in ("name", "log"):
                        self.gaps.append(f"quests.{qid}.steps.{n}.{k}: a field with no place in the pack "
                                         f"(the engine's journal shows notes, not step logs): not written")
        # people
        for pid, ch in c.model["people"].items():
            lst = []
            for qid, n, t in sorted(step_talks.pop(pid, []), key=lambda x: (x[0], -x[1])):
                lst.append(t)
            plain_talk = []
            for e in ch["talk"] or []:
                t = self.talk(e, pid)
                (lst if e.get("when") else plain_talk).append(t)
            for e in ch["after"] or []:
                lst.append(self.lines(e["lines"], e["when"]))
            lst += plain_talk
            if ch["lines"]:
                lst.append(self.lines(ch["lines"], None))
            talks[pid] = lst
        for pid, rest in step_talks.items():
            talks[pid] = [t for _, _, t in sorted(rest, key=lambda x: (x[0], -x[1]))]
        for pid, lst in talks.items():
            self.shadow_check(f"talks.{pid}", lst)
        self.follow_ups_unused()

        # the sheet's own objects (Scene 4's chest, Scene 5's hearth, bookshelf, bed)
        for sc in self.sh["scenes"]:
            for tid, th in (sc.get("things") or {}).items():
                things.append(self.thing(sc["scene"], tid, th))
        # the signs (STAGING "signs": their words from the drafts file)
        things += self.cellar(triggers_early) + self.keepsakes() + self.shelves() + self.signs("library") + self.signs("chapel") + self.chapel_candles() + self.signs("looks") + self.signs("scenery") + self.containers() + self.signs()      # the signs stay last (card V2SG step 811)

        # events: triggers, scenes, journal lines, encounters (the staged triggers first, then the cellar's)
        triggers, scenes, encounters = [json.loads(json.dumps(t)) for t in st.get("triggers", [])], {}, []
        for t in st.get("triggers", []):
            self.became(0, f"the trigger {t['id']} ({t['on']} {t.get('map')} from {t.get('from')}, when {t.get('when')})")
        triggers += triggers_early
        for name, tmpl in st["scenes"].items():
            scenes[name] = self.resolve(tmpl, f"scenes.{name}")
        for sc in self.sh["scenes"]:
            sn = sc["scene"]
            for ei, ev in enumerate(sc.get("events") or []):
                kind, P = ev.get("event"), f"scenes[{sn}].events[{ei}]"
                if kind == "journal":
                    continue
                spec = st["events"].get(kind, {})
                if kind == "storm":
                    triggers.append(dict(spec["trigger"]))
                    self.became(sn, f"the trigger {spec['trigger']['id']} (enter brindlemere from rowan-house) runs "
                                    f"scenes.{spec['trigger']['run']}")
                elif kind == "scene":
                    host = "p5-storm" if ev.get("who") else "p6-night"
                    self.became(sn, f"the pages of scenes.{host} ({'Orwyn at the gate' if ev.get('who') else 'the morning line, by the bed'})")
                elif kind == "night":
                    self.became(sn, f"scenes.{spec['scene']} (fade, rain, the bell three times, Rowan sitting up, "
                                    f"three lines, morning) sets {ev.get('set-flag')}")
                elif kind == "wear-line":
                    t = dict(spec["trigger"])
                    t["do"] = [{"hint": self.text(ev["text"], P + ".text")}]
                    triggers.append(t)
                    self.became(sn, f"the wear trigger {t['id']} with the hint \"{t['do'][0]['hint']}\"")
                elif kind == "encounters":
                    rate = _rate(ev.get("rate"))
                    zone = next(iter(sorted(self.maps.get(spec["map"], {}).get("zones", set()))), None)
                    if rate is None or not zone:
                        self.errors.append(f"{P}: encounters need a rate (\"one in a-b steps\") and the map's fields zone")
                        continue
                    enc = {"map": spec["map"], "zone": zone, "when": "armed", "rate": rate, "foes": list(spec["foes"])}
                    if spec.get("backdrop"):
                        enc["backdrop"] = spec["backdrop"]
                    encounters.append(enc)
                    self.became(sn, f"encounters: {spec['map']} zone {zone}, when armed, rate {rate}, foes {spec['foes']} (stand-in)")
                elif kind == "cover":
                    self.became(sn, f"the cover \"{spec['cover']}\" at the end of the hand-over talk")
                elif kind in st["not_data"]:
                    self.gaps.append(f"Scene {sn}, event {kind}: {st['not_data'][kind]}")
                else:
                    self.errors.append(f"{P}: the engine emitter does not know the event \"{kind}\"")

        # the cover after a hand-over: the giver's step-0 talk of the quest a scene gives
        for sc in self.sh["scenes"]:
            if any(e.get("event") == "cover" for e in sc.get("events") or []):
                for qid, g in (sc.get("gives_quest") or {}).items():
                    tl = next((t for t in talks.get(g["giver"], []) if t.get("when") == f"stage:{qid}:0"), None)
                    if tl is None:
                        self.errors.append(f"scenes[{sc['scene']}].gives_quest.{qid}: {g['giver']} has no stage-0 talk to end with the cover")
                    elif not st["events"]["cover"].get("at"):
                        tl["do"].append({"cover": st["events"]["cover"]["cover"]})
                for qid, g in (sc.get("gives_quest") or {}).items():
                    self.became(sc["scene"], f"{qid} turned on in scenes.p6-night; {g['giver']} hands it over at stage 0")

        journal = self.journal(lengths)
        # a keepsake's quest (29 Nov, Pella's Knight): its journal lines, newest first ahead of the rest
        self.keepsake_rows()
        for qid, kq in (getattr(self, "_ks_quests", None) or {}).items():
            if kq.get("done"):
                journal.append({"when": f"done:{qid}", "quest": qid, "text": kq["done"]})
            if kq.get("journal"):
                journal.append({"when": f"stage:{qid}:1", "quest": qid, "text": kq["journal"]})
                self.new.append((f"journal.{qid}.1", kq["journal"]))
            # asking around (29 Nov, Pella's Knight): someone points to the owner, stage 2
            if kq.get("asked"):
                journal.append({"when": f"stage:{qid}:2", "quest": qid, "text": kq["asked"]})
                self.new.append((f"journal.{qid}.2", kq["asked"]))

        # gates, locks
        gates, staged = [], set()
        for g in c.model["gates"]:
            mid = g["zone"]
            gst = st["gates"].get(mid, {})
            for side, line in g["exits"].items():
                e = {"map": mid, "exit": side}
                # the road's end and its drawn gate belong to the first gate of an exit; a later one (the east road's honest
                # end after the Prologue) only speaks once the first is open (core/story.js gateFor: the first closed gate answers)
                first = (mid, side) not in staged
                staged.add((mid, side))
                if first and gst.get("to", {}).get(side):
                    e["to"] = gst["to"][side]
                if first and gst.get("block", {}).get(side):
                    e["block"] = gst["block"][side]
                e["until"] = g["until"]
                e["line"] = line
                # the roads' lines are Rowan's own thoughts: said as him, with his face (STAGING "thoughts" roads; card V2RV,
                # systems/walk.js passes a gate's who and mood); a later gate of the same exit (the honest end) stays narration
                th = st.get("thoughts") or {}
                if first and th.get("roads"):
                    e["who"], e["mood"] = th["who"], th["mood"]
                gates.append(e)
        cat = (st["events"].get("cover") or {}).get("at")
        if cat:
            idx = [i for i, g in enumerate(gates) if g["map"] == cat["map"] and g["exit"] == cat["exit"]]
            if not idx:
                self.errors.append(f"cover.at: no gate on {cat['map']}#{cat['exit']}")
            else:
                gates[idx[0]]["until"] = cat["after"]
                gates.insert(idx[0] + 1, {"map": cat["map"], "exit": cat["exit"], "until": cat["flag"],
                                          "do": [{"cover": st["events"]["cover"]["cover"]}, {"set-flag": cat["flag"]}]})
                self.became(0, f"the cover \"{st['events']['cover']['cover']}\" on leaving {cat['map']} by the {cat['exit']} road, after {cat['after']}")
        if gates:
            self.became(0, f"gates: {', '.join(g['exit'] + ' until ' + g['until'] for g in gates)}")
        locks = []
        for sc in self.sh["scenes"]:
            for li, lk in enumerate(sc.get("locks") or []):
                P = f"scenes[{sc['scene']}].locks[{li}]"
                starts = [e["set-flag"] for e in sc.get("events") or [] if e.get("set-flag")]
                when = starts + ["not:" + lk["until"]] if lk.get("until") else starts
                locks.append({"door": self.at(lk["door"], P + ".door"), "when": when, "line": self.text(lk["line"], P + ".line")})
                self.became(sc["scene"], f"the lock on {locks[-1]['door']} while {when}")

        for pid, when, greet in self.voice()["reword"]:
            for t in talks.get(pid, []):
                if t.get("when") == when and greet:
                    t["greet"] = list(greet)
                    for i, x in enumerate(greet):
                        self.new.append((f"talks.{pid}.reword[{i}]", x))
        self.deeper(talks)
        self.observations(talks, things)
        start = self.thoughts(talks, things, scenes, st["start"])
        self.tips(triggers, things)

        self.repeats(talks, things)

        # an enter trigger runs before the screen fades in (systems/walk.js), so a line it says first would sit on a black screen
        # (the author, 30 Nov: "There is a black screen after going in the cellar and requires an A to dismiss"): fade in first
        for t in triggers:
            d = t.get("do")
            if t.get("on") == "enter" and d and "say" in d[0]:
                t["do"] = [{"fade": "in"}] + d

        flags_used = set()
        pack_tmp = {"places": st["places"], "talks": talks, "things": things, "scenes": scenes, "triggers": triggers,
                    "journal": journal, "gates": gates, "locks": locks, "lights": st["lights"], "encounters": encounters,
                    "start": start}
        for when in _all_conditions(pack_tmp):
            p = conds.base(conds.parse(when)) if _parses(when) else None
            if p and p[0] == "flag":
                flags_used.add(p[1])
        for cmd in _all_commands(pack_tmp):
            if "set-flag" in cmd:
                flags_used.add(cmd["set-flag"])
        flags = [f for f in self.flags_registry if f in flags_used] + sorted(flags_used - set(self.flags_registry))

        self.places_note(st["places"])
        pack = {
            "pack": 1, "chapter": self.chapter, "title": st["title"],
            "from": {"sheet": f"story/sheets/{self.chapter}.json", "script": self.sh["script"], "vocab": 1},
            "flags": flags,
            "start": [dict(x) for x in start],
            "places": [dict(x) for x in st["places"]],
            "talks": talks,
            "things": things,
            "scenes": scenes,
            "triggers": triggers,
            "quests": {q: {k: v for k, v in m.items() if v is not None} for q, m in quests_meta.items()},
            "journal": journal,
            "gates": gates,
            "locks": locks,
            "doors": json.loads(json.dumps(st["doors"])),
            "lights": [dict(x) for x in st["lights"]],
            "patches": self.patches(st, gates),
            "encounters": encounters,
            "texts": self.reader_books(),
        }
        self.became(0, "the pack's start script: " + json.dumps(st["start"]))
        for d in st["doors"].values():
            if isinstance(d.get("line"), dict) and "new" in d["line"]:
                self.new.append(("doors.*.line", d["line"]["new"]))
        items = self.items()
        self.gaps += [f"deferred by the sheet (Scene {sn}) to {card}: \"{q}\"" for sn, q, card in self.c.defers]
        self.gaps += st.get("known_gaps", [])
        return pack, items

    def defeat(self, qid, n, bstep, fields):
        """A defeat step (story/quests.json: {"type": "defeat", "monster", "as"}): an object at the staged spot, shown while the
        quest is at that stage; A on it starts the fight, and winning it advances the quest."""
        f = self.st.get("defeats", {}).get(qid, {}).get(n)
        if f is None:
            self.errors.append(f"quests.{qid}.steps.{n}: no staging for this defeat (id, spot, sprite)")
            return None
        fight = {"battle": f.get("monster") or bstep.get("monster")}
        if bstep.get("as"):
            # the monster's name here: the declared text, as the compiler resolved it (a quote, or new)
            fight["as"] = ((self.c.declared.get(qid) or {}).get("as") or {}).get(n) or self.text(bstep["as"], f"quests.{qid}.steps.{n}.as")
        if f.get("backdrop"):
            fight["backdrop"] = f["backdrop"]
        fight["win"] = [{"quest": qid, "to": "advance"}]
        e = {"when": f"stage:{qid}:{n}"}
        pages = self.narration(fields.get("pages"), f"quests.{qid}.steps.{n}.pages")
        if pages:
            e["pages"] = pages
        e["do"] = [fight]
        sn = _scene_of_step(self.sh, qid, n) or next((sc["scene"] for sc in self.sh["scenes"] if qid in (sc.get("quests") or {})), None)
        if f.get("search"):
            # hidden in a painted container (three stages, 29 Nov): searching it is the fight, Rowan's look said the first time only;
            # no picture and no `show` (the container stays drawn); a fled fight leaves it to search again, a won one ends the stage
            sec = self.cellar_sections().get(f["search"])
            if not sec or not sec["lines"]:
                self.errors.append(f"defeats.{qid}.{n}: the cellar file has no section \"{f['search']}\" with Rowan's look line")
                return None
            seen = f"searched-{f['id']}"
            self.new += [(f"things.{f['id']}.look[{i}]", x) for i, x in enumerate(sec["lines"])]
            e["do"] = [{"if": ["not:" + seen], "do": [{"say": list(sec["lines"]), "who": "rowan", "mood": sec.get("mood", "worried")},
                                                     {"set-flag": seen}]}, fight]
            self.became(sn, f"the object {f['id']} at {f['at']} (painted): searching it starts the fight with {fight['battle']} "
                            f"({bstep.get('as')}); winning advances {qid}")
            return {"id": f["id"], "at": self.at(f["at"], f"defeats.{qid}.{n}.at"), "says": [e]}
        self.became(sn, f"the object {f['id']} at {f['at']}: A starts the fight with "
                                                      f"{fight['battle']} ({bstep.get('as')}); winning advances {qid}")
        return {"id": f["id"], "at": f["at"], "sprite": f["sprite"], "show": f"stage:{qid}:{n}", "says": [e]}

    def cellar_sections(self):
        """STAGING "cellar": the drafts file's `## <name>` sections as {name: {key: value, "lines": [...]}} (`- key: value`
        fields, `> ` lines); {} with no staging. Read once."""
        cs = self.st.get("cellar")
        if not cs:
            return {}
        if getattr(self, "_cellar", None) is not None:
            return self._cellar
        try:
            with open(os.path.join(self.root, cs["file"]), encoding="utf-8") as fh:
                text = fh.read()
        except FileNotFoundError:
            self.errors.append(f"cellar: {cs['file']} does not exist")
            text = ""
        out = {}
        for block in re.split(r"^## ", text, flags=re.M)[1:]:
            head, _, body = block.partition("\n")
            sec = {"lines": []}
            for ln in body.split("\n"):
                m = re.match(r"^- ([a-z]+): (.*)$", ln)
                if m:
                    sec[m.group(1)] = m.group(2).strip()
                elif ln.startswith("> "):
                    sec["lines"].append(ln[2:].strip())
            out[head.strip()] = sec
        self._cellar = out
        return out

    def cellar(self, triggers):
        """STAGING "cellar" (three stages, 29 Nov): one thing per section of the drafts file at <map>#<section>, id cellar-<section>,
        all but the Ham Thief's (a defeat step's `search`) and `enter`:
          - foe: <monster>, sprite: <folder:name>  a foe in plain sight, shown while the mission is open and it is not beaten; A is
            the fight; winning sets beaten-<id> (a fled one stays where it was)
          - foe: <monster>, no sprite  hidden in a painted container: searching it (while the mission is open) is the fight, its
            `> ` line Rowan's look the first time only; won, it is done (beaten-<id>)
          - title: <TITLE> [items: <item> ...]  a painted container on the loot screen (no once; emptied, it is used): Rowan's look
            the first time; with no items his look is all there is (the loot screen marks it used at once)
        `enter`: Rowan's thought on the first step down while the mission is open, once (`- on: enter <map> from <map>`)."""
        cs = self.st.get("cellar")
        if not cs:
            return []
        secs = self.cellar_sections()
        taken = {f.get("search") for d in self.st.get("defeats", {}).values() for f in d.values()}
        out = []
        for name, sec in secs.items():
            P = f"cellar.{name}"
            if name == "enter":
                on = sec.get("on", "").split()
                if len(on) != 4 or on[0] != "enter" or on[2] != "from" or not sec["lines"]:
                    self.errors.append(f"{P}: needs `- on: enter <map> from <map>` and a `> ` line")
                    continue
                tid = "cellar-enter"
                self.new += [(f"triggers.{tid}[{i}]", x) for i, x in enumerate(sec["lines"])]
                triggers.append({"id": tid, "on": "enter", "map": on[1], "from": on[3], "when": [cs["while"]], "once": True,
                                 "do": [{"say": list(sec["lines"]), "who": "rowan", "mood": sec.get("mood", "worried")}]})
                self.became(0, f"the trigger {tid}: Rowan's thought on entering {on[1]} from {on[3]} while {cs['while']}")
                continue
            if name in taken:
                continue
            tid, at = "cellar-" + name, self.at(f"{cs['map']}#{name}", P + ".at")
            seen, beaten = "searched-" + tid, "beaten-" + tid
            look = list(sec["lines"])
            self.new += [(f"things.{tid}.look[{i}]", x) for i, x in enumerate(look)]
            say = [{"if": ["not:" + seen], "do": [{"say": look, "who": "rowan", "mood": sec.get("mood", "calm")},
                                                  {"set-flag": seen}]}] if look else []
            if sec.get("foe"):
                fight = {"battle": sec["foe"], "backdrop": cs["backdrop"], "win": [{"set-flag": beaten}]}
                th = {"id": tid, "at": at}
                if sec.get("sprite"):
                    th.update(sprite=sec["sprite"], show=[cs["while"], "not:" + beaten])
                th["says"] = [{"when": [cs["while"], "not:" + beaten], "do": say + [fight]}]
                self.became(0, f"the object {tid} at {at}: {'in plain sight' if sec.get('sprite') else 'searched'}, the fight "
                               f"with {sec['foe']}; won, {beaten}")
            elif sec.get("title"):
                items = sec.get("items", "").split()
                self.new.append((f"things.{tid}.loot.title", sec["title"]))
                th = {"id": tid, "at": at, "says": [{"when": ["not:used:" + tid],
                                                     "do": say + [{"open": "loot", "with": {"id": tid, "title": sec["title"],
                                                                                           "items": items}}]}]}
                self.became(0, f"the object {tid} at {at}: the loot screen {sec['title']} ({', '.join(items) or 'empty'})")
            else:
                self.errors.append(f"{P}: a section needs `- foe:` or `- title:`")
                continue
            out.append(th)
        return out

    def finds(self, qid, fetch, steps, setf, lengths):
        """The things of a fetch group: one object per find, any order, a count line after each (A4.3)."""
        a, z = fetch[0], fetch[-1]
        st = self.st["finds"].get(qid, {})
        gen = [g for sc in self.sh["scenes"] for g in sc.get("generated") or []]
        counts = {}                                   # finds left -> page
        for i, g in enumerate(gen):
            counts[len(gen) - i] = {"text": self.text(g["text"], "generated")}
        if setf.get("found_all"):
            counts[0] = {"text": setf["found_all"]}
        out = []
        for n in fetch:
            f = st.get(n)
            if f is None:
                self.errors.append(f"quests.{qid}.steps.{n}: no staging for this find (id, spot, sprite)")
                continue
            fields = dict((k, v) for k, v in steps[n] if not _is_delete(v))
            do = [{"quest": qid, "to": "advance"}]
            if fields.get("journal"):
                do.append({"note": fields["journal"], "quest": qid})
            for left, page in sorted(counts.items(), key=lambda x: -x[0]):
                stage = z + 1 - left
                do.append({"if": f"stage:{qid}:{stage}", "do": [{"say": [page]}]})
            says = [{"when": f"stage:{qid}:{a}-{z}", "once": True,
                     "pages": [{"text": p} if isinstance(p, str) else p for p in fields.get("pages") or []], "do": do}]
            # the author, 29 Nov: "The things should appear only after you talk to Orwyn" (not before the mission is given)
            out.append({"id": f["id"], "at": f["at"], "sprite": f["sprite"],
                        "show": [f"stage:{qid}:{a}-{z}", f"not:used:{f['id']}"], "says": says})
            self.became(_scene_of_step(self.sh, qid, n), f"the object {f['id']} at {f['at']} (advance, note, count line)")
        return out

    def talk(self, e, pid=None):
        t = {}
        if e.get("when"):
            t["when"] = e["when"]
        if e.get("mood"):
            t["mood"] = e["mood"]
        t["greet"] = list(e["greet"])
        reps = []
        for r in e.get("replies") or []:
            x = {"say": r["say"]}
            for k in ("when", "mood"):
                if r.get(k):
                    x[k] = r[k]
            if r.get("pages"):
                x["pages"] = list(r["pages"])
            if r.get("leave"):
                x["leave"] = True
            if r.get("skip"):
                x["skip"] = True
            if r.get("effect"):
                x["do"] = self.effect(r["effect"], f"talks.{pid}: {r['say']}")
            self.follow_up(pid, e, x)
            reps.append(x)
        if reps:
            t["replies"] = reps
        return t

    def follow_ups(self):
        """STAGING "follow-ups": the drafts file's sections, {(person, say, condition or None): {id, once} or {id, then}} (read
        once). Each section writes its reply's id in one `- id:` line (fixed ids: an id is never made from the words); a section
        with none, with two, or with an id that does not start with its person, and an id two sections share, are errors."""
        if hasattr(self, "_fu"):
            return self._fu
        self._fu, self._fu_used, self._fu_new = {}, set(), set()
        fu = self.st.get("follow-ups")
        if not fu:
            return self._fu
        try:
            with open(os.path.join(self.root, fu["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"follow-ups: {fu['file']} does not exist")
            return self._fu
        cur = None
        for ln in lines:
            m = re.match(r"^##\s+([a-z0-9-]+):\s+(.+?)(?:\s+\(([^()]+)\))?\s*$", ln)
            if m:
                cur = {"once": False, "say": None, "mood": None, "pages": [], "id": None, "ids": []}
                self._fu[(m.group(1), m.group(2), m.group(3))] = cur
            elif ln.startswith("## ") or ln.startswith("---"):
                cur = None
            elif cur is not None and re.match(r"^- id:", ln):
                cur["ids"].append(ln[5:].strip())
            elif cur is not None and ln.strip() == "once":
                cur["once"] = True
            elif cur is not None and ln.startswith("then: "):
                cur["say"] = ln[6:].strip()
            elif cur is not None and ln.startswith("mood: "):
                cur["mood"] = ln[6:].strip()
            elif cur is not None and ln.startswith("> ") and ln[2:].strip():
                cur["pages"].append(ln[2:].strip())
        seen = {}
        for (pid, say, cond), f in self._fu.items():
            sec = f"{fu['file']}, section \"{pid}: {say}\"" + (f" ({cond})" if cond else "")
            if len(f["ids"]) != 1:
                self.errors.append(f"follow-ups: {sec} has {'no' if not f['ids'] else len(f['ids'])} `- id:` line"
                                   f"{'s' if f['ids'] else ''}: write exactly one, `- id: {pid}.<name>` (an id is written once, never "
                                   f"made from the words)")
                continue
            fid = f["ids"][0]
            if not re.match(r"^[a-z0-9.-]+$", fid) or not fid.startswith(pid + ".") or fid == pid + ".":
                self.errors.append(f"follow-ups: {sec}: the id \"{fid}\" must start with \"{pid}.\" (letters, digits, - and .)")
                continue
            if fid in seen:
                self.errors.append(f"follow-ups: {sec}: the id \"{fid}\" is also the id of the section {seen[fid]}")
                continue
            seen[fid] = sec.split(", ", 1)[1]
            f["id"] = fid
        self._fu_ids = seen
        return self._fu

    def follow_up(self, pid, talk, x):
        """Give reply *x* of *pid*'s talk its `id` and `once` or `then` from the drafts file. A heading's condition names the
        talk's or the reply's `when`; a heading with it wins over one without."""
        fus = self.follow_ups()
        if not fus or pid is None:
            return
        cw = lambda w: None if w is None else (", ".join(w) if isinstance(w, list) else str(w))
        tries = [(pid, x["say"], c) for c in (cw(x.get("when")), cw(talk.get("when"))) if c] + [(pid, x["say"], None)]
        key = next((k for k in tries if k in fus), None)
        if key is None:
            if not x.get("leave"):
                self.warnings.append(f"follow-ups: {pid}'s reply \"{x['say']}\" has no section: it can be asked again and again")
            return
        self._fu_used.add(key)
        f = fus[key]
        P = f"follow-ups.{pid}: {x['say']}" + (f" ({key[2]})" if key[2] else "")
        if x.get("leave"):
            self.errors.append(f"{P}: the reply ends the talk; an exit is never hidden and has no follow-up")
            return
        if f["once"] == bool(f["say"]):
            self.errors.append(f"{P}: a section is either `once` or `then: ...` with its pages")
            return
        if not f["id"]:
            return                    # the section's id is missing or wrong: follow_ups() has said so
        x["id"] = f["id"]
        if f["once"]:
            x["once"] = True
            return
        if not f["pages"]:
            self.errors.append(f"{P}: the follow-up \"{f['say']}\" has no `> ` pages")
            return
        if not fit.reply_fits(f["say"], self.c.k):
            self.fit.append(f"{P}: by the old game's box the follow-up \"{f['say']}\" is too long ({len(f['say'])} letters, it "
                            f"holds {(248 - fit.REPLY_X) // self.c.k['CW']})")
        x["then"] = {"say": f["say"]}
        if f["mood"]:
            x["then"]["mood"] = f["mood"]
        x["then"]["pages"] = list(f["pages"])
        if x["id"] not in self._fu_new:
            self._fu_new.add(x["id"])
            self.new.append((f"follow-ups.{x['id']}.say", f["say"]))
            for i, t in enumerate(f["pages"]):
                self.new.append((f"follow-ups.{x['id']}.pages[{i}]", t))

    def follow_ups_unused(self):
        for k in self.follow_ups():
            if k not in self._fu_used:
                self.warnings.append(f"follow-ups: the section \"{k[0]}: {k[1]}\"" + (f" ({k[2]})" if k[2] else "")
                                     + " matches no reply: not written")

    def lines(self, lines, when):
        t = {}
        if when:
            t["when"] = when
        if len(lines) > 1:
            t["turn"] = True
        t["greet"] = list(lines)
        return t

    def shadow_check(self, path, entries):
        seen, open_ = set(), False
        for i, e in enumerate(entries):
            w = json.dumps(e.get("when"))
            if open_:
                self.warnings.append(f"{path}[{i}] ({w}) comes after an entry with no condition and is never reached")
            elif w in seen:
                self.warnings.append(f"{path}[{i}] ({w}) repeats an earlier condition and is never reached")
            seen.add(w)
            if e.get("when") is None:
                open_ = True

    def deeper(self, talks):
        """STAGING "talks": the sections of story/drafts/TALKS.md (reply, talk, mark), applied to the pack's talks."""
        tf = self.st.get("talks")
        if not tf:
            return
        try:
            with open(os.path.join(self.root, tf["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"talks: {tf['file']} does not exist")
            return
        secs, cur = [], None
        for ln in lines:
            m = re.match(r"^## (reply|talk|mark) ([a-z0-9-]+) ([a-z0-9-]+)\s*$", ln)
            if m:
                cur = {"kind": m.group(1), "who": m.group(2), "id": m.group(3), "pages": []}
                secs.append(cur)
                continue
            if ln.startswith("#"):
                cur = None
            if not cur:
                continue
            m = re.match(r"^- (in|ask|attach|when|sets|rowan|gets|leave|after|takes|gives|quest|opens):\s*(.+)$", ln)
            if m:
                cur[m.group(1)] = m.group(2).strip()
            elif ln.startswith("> "):
                cur["pages"].append(ln[2:].strip())
        th = self.st.get("thoughts") or {"who": "rowan", "mood": "calm"}
        def person(w, P):
            pid = w if w in talks else next((k for k in talks if k.startswith(w + "-")), None)
            if not pid:
                self.errors.append(f"{P}: no person \"{w}\" with talks in the pack")
            return pid
        def conds(x):
            c = x.split()
            return c[0] if len(c) == 1 else c
        key = lambda w: " ".join(w) if isinstance(w, list) else (w or "")
        made = {}
        for sec in [x for x in secs if x["kind"] == "talk"]:
            P = f"talks-file.talk {sec['who']} {sec['id']}"
            pid = person(sec["who"], P)
            if not pid:
                continue
            t = {"when": conds(sec["when"]), "greet": list(sec["pages"]), "replies": []}
            lst = talks[pid]
            at = next((i + 1 for i, x in enumerate(lst) if key(x.get("when")) == sec.get("after")), None)
            if sec.get("after") and at is None:
                self.errors.append(f"{P}: no talk of {pid} with the conditions \"{sec['after']}\" to come after")
                at = 0
            lst.insert(at or 0, t)
            made[(pid, sec["id"])] = t
            for i, x in enumerate(sec["pages"]):
                self.new.append((f"talks.{pid}.{sec['id']}.greet[{i}]", x))
        for sec in secs:
            P = f"talks-file.{sec['kind']} {sec['who']} {sec['id']}"
            pid = person(sec["who"], P)
            if not pid or sec["kind"] == "talk":
                continue
            if sec["kind"] == "mark":
                continue                  # after the replies, below: a mark names answers by their ids
            where = sec.get("in", "replies")
            if where == "notice":
                # a remark, said unprompted once its condition holds (a keepsake in the bag): a talk before their usual ones,
                # never ahead of a talk that moves a quest (as the observations)
                flag = sec.get("sets") or f"asked-{sec['id']}"
                busy = ["not:" + t["when"] for t in talks[pid] if isinstance(t.get("when"), str) and any("quest" in x for x in t.get("do") or [])]
                w = ([sec["when"]] if " " not in sec.get("when", "") else sec["when"].split()) if sec.get("when") else []
                do = []
                if sec.get("rowan"):
                    mood, _, text = sec["rowan"].partition("|")
                    do.append({"say": [text.strip()], "who": th["who"], "mood": mood.strip()})
                if sec.get("gets"):
                    g = {"give": []}
                    for part in [x.strip() for x in sec["gets"].split(",") if x.strip()]:
                        k, _, v = part.partition(" ")
                        if k == "heal":     # `heal full` or `heal <n>` (Pella's cider, the author 30 Nov)
                            do.append({"heal": int(v) if v.isdigit() else v})
                        else:
                            g[k] = int(v)
                    if len(g) > 1:
                        do.append(g)
                do.append({"set-flag": flag})
                talks[pid].insert(0, {"when": w + ["not:" + flag] + busy, "greet": list(sec["pages"]), "do": do})
                for i, x in enumerate(sec["pages"]):
                    self.new.append((f"talks.{pid}.{sec['id']}[{i}]", x))
                self.became(0, f"{pid}: notices {sec['when']}")
                continue
            hosts = []
            for w1 in [x.strip() for x in where.split(";")]:
                if w1 == "all":
                    # every talk the person has (29 Nov: Mabel's store answers, whatever the story's stage)
                    # (not plain lines, which take no answers, nor a one-off remark or quest step, which has its own do)
                    hosts += [t for t in talks[pid] if t.get("greet") and not t.get("turn") and not t.get("do")]
                elif w1 == "replies":
                    hosts += [t for t in talks[pid] if t.get("replies") and t not in made.values()]
                elif w1.startswith("talk "):
                    hosts += [made[(pid, w1[5:].strip())]] if (pid, w1[5:].strip()) in made else []
                elif w1.startswith("when "):
                    hosts += [t for t in talks[pid] if key(t.get("when")) == w1[5:].strip()]
            if len(sec.get("ask", "")) > 29:
                self.errors.append(f"{P}: the answer \"{sec['ask']}\" is {len(sec['ask'])} letters, the box holds 29")
            if not hosts:
                self.errors.append(f"{P}: no talk for \"in: {where}\"")
                continue
            r = {"say": sec["ask"], "pages": list(sec["pages"])}
            self.new.append((f"talks.{pid}.{sec['id']}.say", sec["ask"]))
            if sec.get("when"):
                r["when"] = conds(sec["when"])
            if sec.get("opens"):
                # a reply that opens a screen (29 Nov: "I'd like to buy" / "I'd like to sell"): asked any number of times; the talk ends
                kind, *rest = sec["opens"].split()
                if kind == "shop" and len(rest) == 2:
                    r["do"], r["leave"] = [{"open": "shop", "with": {"shop": rest[0], "mode": rest[1]}}], True
                    if not r["pages"]:
                        del r["pages"]
                else:
                    self.errors.append(f"{P}.opens: want \"shop <shop id> buy|sell\", got \"{sec['opens']}\"")
            elif sec.get("leave") == "yes":
                r["leave"] = True
            else:
                r["once"], r["id"] = True, f"{pid}.{sec['id']}"
                do = []
                if sec.get("rowan"):
                    mood, _, text = sec["rowan"].partition("|")
                    do.append({"say": [text.strip()], "who": th["who"], "mood": mood.strip()})
                    self.new.append((f"talks.{pid}.{sec['id']}.rowan", text.strip()))
                if sec.get("gets"):
                    g = {"give": []}
                    for part in [x.strip() for x in sec["gets"].split(",") if x.strip()]:
                        k, _, v = part.partition(" ")
                        if k in ("xp", "gold"):
                            g[k] = int(v)
                        else:
                            self.errors.append(f"{P}.gets: unknown \"{part}\"")
                    do.append(g)
                # 29 Nov (Pella's Knight): an answer may take items, give items (with its gets on the same give) and move a quest
                if sec.get("takes"):
                    do.insert(0, {"take": sec["takes"].split()})
                if sec.get("gives"):
                    g = next((x for x in do if "give" in x), None)
                    if g is None:
                        g = {"give": []}
                        do.append(g)
                    g["give"] = g["give"] + sec["gives"].split()
                if sec.get("quest"):
                    qid, _, to = sec["quest"].partition(" ")
                    do.append({"quest": qid, "to": to.strip() or "done"})
                do.append({"set-flag": sec.get("sets") or f"asked-{sec['id']}"})
                r["do"] = do
            for i, x in enumerate(sec["pages"]):
                self.new.append((f"talks.{pid}.{sec['id']}[{i}]", x))
            for t in hosts:
                reps = t.setdefault("replies", [])
                # before the goodbye; the store's answers stay together, in the file's order, ahead of it
                at = next((i for i, x in enumerate(reps) if x.get("leave") and not (x.get("do") and "open" in x["do"][0])), len(reps))
                reps.insert(at, copy.deepcopy(r))
            self.became(0, f"{pid}: the answer [{sec['ask']}]" + (f" (when {sec['when']})" if sec.get("when") else ""))
        # the ids of this file's answers and of the follow-ups file: one id, one answer's section
        fu_ids, own = getattr(self, "_fu_ids", {}), {}
        for sec in [x for x in secs if x["kind"] == "reply"]:
            pid = sec["who"] if sec["who"] in talks else next((k for k in talks if k.startswith(sec["who"] + "-")), None)
            if not pid:
                continue                  # no such person: said above
            rid = f"{pid}.{sec['id']}"
            here = f"{tf['file']}, section \"reply {sec['who']} {sec['id']}\""
            if rid in own:
                self.errors.append(f"talks: {here}: the id \"{rid}\" is also the id of an earlier section of this file")
            elif rid in fu_ids:
                self.errors.append(f"talks: {here}: the id \"{rid}\" is also the id of the follow-ups section {fu_ids[rid]}")
            own[rid] = here
        # `## mark`: answers that also set a flag, named by id (`- attach:`); an id that no answer has is an error
        for sec in [x for x in secs if x["kind"] == "mark"]:
            P = f"talks-file.mark {sec['who']} {sec['id']}"
            here = f"{tf['file']}, section \"mark {sec['who']} {sec['id']}\""
            if "ask" in sec:
                self.errors.append(f"{P}: {here} has `- ask:`; a mark names its answers by id: `- attach: <reply id> [<reply id> ...]`")
                continue
            ids = (sec.get("attach") or "").split()
            if not ids or not sec.get("sets"):
                self.errors.append(f"{P}: {here} needs `- attach: <reply id> [<reply id> ...]` and `- sets: <flag>`")
                continue
            for rid in ids:
                hit = [r for lst in talks.values() for t in lst for r in t.get("replies") or [] if r.get("id") == rid]
                if not hit:
                    self.errors.append(f"{P}: {here}: no answer has the id \"{rid}\"")
                for r in hit:
                    r["do"] = list(r.get("do") or []) + [{"set-flag": sec["sets"]}]

    def voice(self):
        """STAGING "voice": {intro: [pages], before: {find id: line}, reword: [(person, when, [pages])]} from the drafts file."""
        v = {"intro": [], "tutorial": [], "before": {}, "reword": []}
        vf = self.st.get("voice")
        if not vf:
            return v
        try:
            with open(os.path.join(self.root, vf["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"voice: {vf['file']} does not exist")
            return v
        cur = None
        for ln in lines:
            if ln.startswith("## "):
                cur = ln[3:].split()
                if cur[0] == "reword":
                    v["reword"].append((cur[1], cur[2:], []))
                continue
            if not ln.startswith("> ") or not cur:
                continue
            t = ln[2:].strip()
            if cur[0] == "intro":
                v["intro"].append(t)
            elif cur[0] == "tutorial":
                v["tutorial"].append(t)
            elif cur[0] == "before":
                v["before"][cur[1]] = t
            elif cur[0] == "reword":
                v["reword"][-1][2].append(t)
        return v

    def repeats(self, talks, things):
        """No line twice (the author, 28 Nov): a page said by two different things, or by two different people, is an error.
        (The same person's line under two of their own story states is one line, heard once per state, and is allowed.)"""
        seen = {}
        def pages(o):
            if isinstance(o, str):
                yield o
            elif isinstance(o, dict):
                if "if" in o:          # a branch on the story's state (the finds' counter: each line is heard once, by whichever find)
                    return
                if set(o) == {"text"}:
                    yield o["text"]
                for k, v in o.items():
                    if k in ("pages", "greet", "say", "do", "replies", "then", "says"):
                        yield from pages(v)
            elif isinstance(o, list):
                for v in o:
                    yield from pages(v)
        for t in things:
            for x in set(pages(t.get("says") or [])):
                seen.setdefault(x, set()).add("thing " + t["id"])
        for pid, lst in talks.items():
            for x in set(pages(lst)):
                if isinstance(x, str) and " " in x:
                    seen.setdefault(x, set()).add("person " + pid)
        for x, who in sorted(seen.items()):
            if len(who) > 1 and len(x) > 12:
                self.errors.append(f"repeats: \"{x}\" is said by {', '.join(sorted(who))} (the author: never the same line twice)")

    def observations(self, talks, things):
        """STAGING "observations": per `## <id>` section of the drafts file (`- key: value` lines: look, thinks, talk, says, then,
        gets), the thing `look` gets Rowan's thought (his face) and sets looked-<id>; the person `talk` gets a first talk, true once
        looked-<id> is set and got-<id> is not: `says` (pages split by " | "), then `then` as narration, the rewards, got-<id>."""
        ob = self.st.get("observations")
        if not ob:
            return
        path = os.path.join(self.root, ob["file"])
        try:
            with open(path, encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"observations: {ob['file']} does not exist")
            return
        secs, cur = {}, None
        for ln in lines:
            m = re.match(r"^##\s+([a-z0-9-]+)\s*$", ln)
            if m:
                cur = m.group(1); secs[cur] = {}
                continue
            if ln.startswith("#"):
                cur = None
            m = re.match(r"^- (look|thinks|talk|says|then|gets):\s*(.+)$", ln)
            if cur and m:
                secs[cur][m.group(1)] = m.group(2).strip()
        th = self.st.get("thoughts") or {"who": "rowan", "mood": "calm"}
        for oid, o in secs.items():
            P = f"observations.{oid}"
            miss = [k for k in ("look", "thinks", "talk", "says", "gets") if k not in o]
            if miss:
                self.errors.append(f"{P}: {ob['file']} lacks {', '.join(miss)}")
                continue
            thing = next((t for t in things if t["id"] == o["look"]), None)
            if not thing:
                self.errors.append(f"{P}: no thing \"{o['look']}\" in the pack")
                continue
            if o["talk"] not in talks:
                self.errors.append(f"{P}: \"{o['talk']}\" has no talks in the pack")
                continue
            looked, got = "looked-" + oid, "got-" + oid
            # the first look is Rowan's thought alone, not the plain description and then his thought on the same thing (the author's
            # playthrough, 28 Nov: "the well with and without his face"); the description is what later looks show
            first = {"when": "not:" + looked, "do": [{"say": [o["thinks"]], "who": th["who"], "mood": th["mood"]}, {"set-flag": looked}]}
            entry = thing["says"][0]
            if entry.get("pages") and not entry.get("when") and not entry.get("do") and not entry.get("choice"):
                thing["says"].insert(0, first)
            else:
                entry["do"] = list(entry.get("do") or []) + first["do"]
            self.new.append((f"things.{o['look']}.thinks", o["thinks"]))
            do = []
            if o.get("then"):
                do.append({"say": [{"text": o["then"]}]})
                self.new.append((f"{P}.then", o["then"]))
            give = {"give": []}
            for part in [x.strip() for x in o["gets"].split(",") if x.strip()]:
                k, _, v = part.partition(" ")
                if k == "heal":
                    do.append({"heal": int(v) if v.isdigit() else v})
                elif k == "xp":
                    give["xp"] = int(v)
                elif k == "gold":
                    give["gold"] = int(v)
                elif k == "item":
                    give["give"].append(v)
                else:
                    self.errors.append(f"{P}.gets: unknown \"{part}\"")
            if give["give"] or give.get("xp") or give.get("gold"):
                do.append(give)
            do.append({"set-flag": got})
            says = [x.strip() for x in o["says"].split("|") if x.strip()]
            for i, t in enumerate(says):
                self.new.append((f"talks.{o['talk']}.{oid}[{i}]", t))
            # never in the way of a quest: while one of the person's talks that moves a quest is true, that talk comes first
            busy = []
            for t in talks.get(o["talk"], []):
                w = t.get("when")
                if isinstance(w, str) and any("quest" in step for step in t.get("do") or []):
                    busy.append("not:" + w)
            talks.setdefault(o["talk"], []).insert(0, {"when": [looked, "not:" + got] + busy, "greet": says, "do": do})
            self.became(0, f"looking at {o['look']} then talking to {o['talk']}: {oid} (once)")

    def thoughts(self, talks, things, scenes, start):
        """STAGING "thoughts": narration that is Rowan's own (`lines`) is said as him, with his face: a say step whose pages are all
        such lines gets `who`; a thing's entry whose pages are all such lines says them in its `do` instead. And `intro`, his
        reflection, is said after the start script's cover. Returns the start script."""
        th = self.st.get("thoughts")
        if not th:
            return [dict(x) for x in start]
        # 29 Nov (the author: "minimize the world narrator. Anything that we can move to be self-reflections is better"): every line
        # with no speaker is Rowan's, except a game message, which marks its highlighted words with [brackets] (the dark box)
        txt = lambda pg: pg if isinstance(pg, str) else (pg.get("text") if isinstance(pg, dict) and set(pg) == {"text"} else None)
        class _Mine:
            def __contains__(self, t):
                return isinstance(t, str) and "[" not in t
        mine = _Mine()
        def walk(o):
            if isinstance(o, dict):
                if "say" in o and isinstance(o["say"], list) and "who" not in o and o["say"] and all(txt(p) in mine for p in o["say"]):
                    o["say"] = [txt(p) for p in o["say"]]
                    o["who"], o["mood"] = th["who"], th["mood"]
                for v in o.values():
                    walk(v)
            elif isinstance(o, list):
                for v in o:
                    walk(v)
        for t in things:
            for e in t.get("says") or []:
                pg = e.get("pages") or []
                if pg and all(txt(p) is not None for p in pg) and not e.get("choice") and not e.get("ask"):
                    # runs of his lines and of game messages ([bracketed] words), in order: Father's chest is his two thoughts,
                    # then the how-to
                    steps = []
                    for p in pg:
                        t, his = txt(p), txt(p) in mine
                        if steps and ("who" in steps[-1]) == his:
                            steps[-1]["say"].append(t)
                        else:
                            steps.append({"say": [t], "who": th["who"], "mood": th["mood"]} if his else {"say": [t]})
                    del e["pages"]
                    e["do"] = steps + list(e.get("do") or [])
                elif e.get("choice") and all(txt(p) in mine for p in pg) and (e.get("ask") is None or e["ask"] in mine):
                    # a thing's question (the bed's "Sleep now?") is Rowan's too: his pages, then the choice asked by him
                    lines = [txt(p) for p in pg]
                    ask = e.pop("ask", None)
                    if ask is None and lines:
                        ask = lines.pop()
                    do = [{"say": lines, "who": th["who"], "mood": th["mood"]}] if lines else []
                    do.append({"choice": e.pop("choice"), "ask": ask, "who": th["who"], "mood": th["mood"]})
                    e.pop("pages", None)
                    e["do"] = do
        walk(things); walk(scenes); walk(talks)
        out = [dict(x) for x in start]
        intro = self.voice()["intro"]
        if intro:
            out.append({"say": list(intro), "who": th["who"], "mood": th["mood"]})
            for i, t in enumerate(intro):
                self.new.append((f"start.intro[{i}]", t))
        tut = self.voice()["tutorial"]
        if tut:
            out.append({"say": list(tut)})   # no speaker: the game-message box
            for i, t in enumerate(tut):
                self.new.append((f"start.tutorial[{i}]", t))
        return out

    def draft_quest(self, rel, qid):
        """A quest's name and giver from the `## quest <id>` section of a draft (story/quests.json, "from"): {"name", "giver"}."""
        try:
            with open(os.path.join(self.root, rel), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"quests.{qid}: story/quests.json names the draft {rel}, which does not exist")
            return {}
        out, on = {}, False
        for ln in lines:
            if ln.startswith("#"):
                on = re.match(rf"^## quest {re.escape(qid)}\s*$", ln) is not None
                continue
            m = re.match(r"^- (name|giver):\s*(.+)$", ln)
            if on and m:
                out[m.group(1)] = m.group(2).strip()
        if not out.get("name"):
            self.errors.append(f"quests.{qid}: {rel} has no `## quest {qid}` section with a `- name:` (story/quests.json, \"from\")")
        return out

    def keepsake_rows(self):
        """The drafts file's keepsakes table (| # | Name | Where | desc | use_note | Sells | ... | id |) as [(id, name, desc,
        use_note)]; [] with no STAGING "keepsakes" or no file (an error). The id is the table's 11th column (fixed ids: never
        made from the name); a row with none, and an id two rows share, are errors."""
        ks = self.st.get("keepsakes")
        if not ks:
            return []
        if getattr(self, "_ks_rows", None) is not None:
            return self._ks_rows
        path = os.path.join(self.root, ks["file"])
        rows = []
        self._ks_look, self._ks_more, self._ks_quests, self._ks_teach = {}, {}, {}, None
        try:
            with open(path, encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"keepsakes: {ks['file']} does not exist")
            lines = []
        for ln in lines:
            cells = [c.strip() for c in ln.strip().strip("|").split("|")]
            if len(cells) < 6 or not cells[0].isdigit():
                continue
            slug = cells[10] if len(cells) >= 11 else ""
            if not re.match(r"^[a-z0-9][a-z0-9-]*$", slug):
                self.errors.append(f"keepsakes: {ks['file']}, row {cells[0]} ({cells[1]}): no id in the table's 11th column "
                                   f"(`id`: letters, digits and -; written once, never made from the name)")
                continue
            if any(r[0] == slug for r in rows):
                self.errors.append(f"keepsakes: {ks['file']}, row {cells[0]} ({cells[1]}): the id \"{slug}\" is also the id of an earlier row")
                continue
            rows.append((slug, cells[1], cells[3], cells[4]))
            # the 7th column (29 Nov): what Rowan thinks as he picks it up; the card keeps `desc` in the world's voice
            self._ks_look[slug] = cells[6] if len(cells) >= 7 and cells[6] else cells[3]
            # 8th-10th (29 Nov, KEEPSAKES-V2): the container it is found in, its XP, the quest it starts
            self._ks_more[slug] = {"container": cells[7] if len(cells) >= 8 else "", "where": cells[2],
                                   "xp": int(cells[8]) if len(cells) >= 9 and cells[8].isdigit() else 0,
                                   "quest": cells[9] if len(cells) >= 10 else ""}
        # `## quest <id>` sections: a quest a keepsake starts ({name, giver, journal, done}); `## teach <flag>`: the one how-to
        # for containers, a game message after the first search, once (its `> ` line; KEEPSAKES-V2, approved 29 Nov)
        self._ks_quests, q, teach = {}, None, None
        for ln in lines:
            m = re.match(r"^## teach ([a-z0-9-]+)\s*$", ln)
            if m:
                teach = m.group(1)
                continue
            if teach and ln.startswith("> "):
                self._ks_teach = {"flag": teach, "line": ln[2:].strip()}
                teach = None
                continue
            m = re.match(r"^## quest ([a-z0-9-]+)\s*$", ln)
            if m:
                q = self._ks_quests.setdefault(m.group(1), {})
                continue
            if ln.startswith("#"):
                q = None
            m = re.match(r"^- (name|giver|journal|asked|done):\s*(.+)$", ln)
            if q is not None and m:
                q[m.group(1)] = m.group(2).strip()
        self._ks_rows = rows
        return rows

    def keepsake_items(self):
        """One item per keepsake: {id, name, kind: keepsake, icon: keepsakes:<slug>, desc, use_note} (new text: listed)."""
        out = []
        for slug, name, desc, note in self.keepsake_rows():
            self.new.append((f"items.{slug}.name", name))
            self.new.append((f"items.{slug}.desc", desc))
            self.new.append((f"items.{slug}.use_note", note))
            out.append({"id": slug, "name": name, "kind": "keepsake", "icon": "keepsakes:" + slug, "desc": desc, "use_note": note})
        return out

    def tips(self, triggers, things):
        """STAGING "tips": story/drafts/TIPS.md, one `## <id>` per tip: `- on:` enter <map> [from <map>] | wear <item> | win | level |
        hurt | pickup keepsake; `- when:` conditions; `- mood:`; `> ` Rowan's lines; `- message:` a game message after them. A trigger {id: tip-<id>, once, do: [say ...]};
        pickup keepsake: an `if not:used:tip-<id>` step at the end of every keepsake's pick-up (then marked by a flag tip-<id>)."""
        tp = self.st.get("tips")
        if not tp:
            return
        with open(os.path.join(self.root, tp["file"]), encoding="utf-8") as f:
            text = f.read()
        for block in re.split(r"^## ", text, flags=re.M)[1:]:
            head, _, body = block.partition("\n")
            tid, f, lines = "tip-" + head.strip(), {}, []
            for ln in body.split("\n"):
                m = re.match(r"^- (\w+): (.*)$", ln)
                if m:
                    f[m.group(1)] = m.group(2).strip()
                elif ln.startswith("> "):
                    lines.append(ln[2:].strip())
            if not lines or "on" not in f:
                self.errors.append(f"tips.{head.strip()}: a tip needs `- on:` and at least one `> ` line")
                continue
            if f.get("help"):
                self.gaps.append(f"tips.{head.strip()}: its (i) help \"{f['help']}\" waits for the help popup (not wired)")
            for i, x in enumerate(lines):
                self.new.append((f"tips.{tid}[{i}]", x))
            say = {"say": lines, "who": "rowan", "mood": f.get("mood", "calm")}
            when = f.get("when", "").split()
            on = f["on"].split()
            if on[0] == "pickup":
                flag = tid
                step = {"if": ["not:" + flag], "do": [say, {"set-flag": flag}]}
                n = 0
                for t in things:
                    if t["id"].startswith("ks-"):
                        # a container's: on the visit that empties it (its `if used:<id>`), else after the pick-up
                        d0 = t["says"][0]["do"]
                        tgt = next((x["do"] for x in d0 if isinstance(x.get("if"), list) and x["if"] == ["used:" + t["id"]]), d0)
                        tgt.append(json.loads(json.dumps(step)))
                        n += 1
                self.became(0, f"the tip {tid} after the first keepsake picked up ({n} keepsakes)")
                continue
            trig = {"id": tid, "on": on[0]}
            if on[0] == "enter":
                trig["map"] = on[1]
                if len(on) > 3 and on[2] == "from":
                    trig["from"] = on[3]
            elif on[0] == "wear":
                trig["items"] = on[1:]
            # its own flag as well as once: a test set-up can say every tip at once through the hook (actions.setFlag)
            trig["when"] = when + ["not:" + tid]
            do = [say]
            if f.get("message"):     # a game message after his thought (dark box, [yellow] words; the author, 30 Nov)
                self.new.append((f"tips.{tid}.message", f["message"]))
                do.append({"say": [f["message"]]})
            trig.update({"once": True, "do": do + [{"set-flag": tid}]})
            triggers.append(trig)
            self.became(0, f"the tip {tid} on {f['on']}")

    def keepsakes(self):
        """STAGING "keepsakes": one thing per row of the table at its spot <map>#ks-<slug>: {id: ks-<slug>, sprite: keepsakes:<slug>,
        show: [not:used:ks-<slug>], says: [{once, pages: [desc], do: [{give: [<slug>]}]}]}; a spot not yet on the map is a gap."""
        ks = self.st.get("keepsakes")
        out = []
        for slug, name, desc, note in self.keepsake_rows():
            tid = spot = "ks-" + slug
            if spot not in self.maps.get(ks["map"], {}).get("spots", set()):
                self.gaps.append(f"keepsakes.{slug}: the map {ks['map']} has no spot \"{spot}\" yet: not placed")
                continue
            look = self._ks_look.get(slug, desc)
            more = self._ks_more.get(slug, {})
            self.new.append((f"things.{tid}.says[0].pages[0]", look))
            if more.get("container"):
                # 29 Nov (KEEPSAKES-V2): found in a barrel, crate or box, which stays (solid, its opened picture once searched).
                # Since card V2OP it opens on the loot screen (the author: "we need the loot screen to take things from a barrel or
                # crate"): no once, so B loses nothing; pages/loot.js marks the thing used when it is emptied, which ends the entry.
                c = more["container"]
                # its title: the table's Where, its first words ("a feed sack by the barn door" -> THE FEED SACK)
                noun = re.split(r" by | near | in | at | \(", re.sub(r"^(the|a|an) ", "", more.get("where", "").lower()))[0].strip()
                title = ("THE " + noun.upper()) if noun else "THE BARREL"
                self.new.append((f"things.{tid}.loot.title", title))
                seen = f"searched-{tid}"
                found = [{"give": [], "xp": more["xp"]}] if more.get("xp") else []
                if more.get("quest"):
                    found += [{"quest": more["quest"], "to": "on"}, {"quest": more["quest"], "to": "advance"}]
                tch = self._ks_teach
                if tch:
                    found.append({"if": ["not:" + tch["flag"]], "do": [{"say": [tch["line"]]}, {"set-flag": tch["flag"]}]})
                    self.new.append((f"things.{tid}.teach", tch["line"]))
                do = [{"if": ["not:" + seen], "do": [{"say": [look], "who": "rowan", "mood": "calm"}, {"set-flag": seen}]},
                      {"open": "loot", "with": {"id": tid, "title": title, "items": [slug]}}]
                if found:
                    do.append({"if": ["used:" + tid], "do": found})
                self._ks_flags = getattr(self, "_ks_flags", []) + [seen]
                th = {"id": tid, "at": self.at(f"{ks['map']}#{spot}", f"keepsakes.{slug}.at"), "sprite": f"containers:{c}",
                      "sprite_used": f"containers:{c}-open", "says": [{"when": ["not:used:" + tid], "do": do}]}
                if c == "painted":   # a container already drawn on the map (the barrel by Rowan's house): no picture of its own
                    del th["sprite"], th["sprite_used"]
                out.append(th)
                continue
            out.append({"id": tid, "at": self.at(f"{ks['map']}#{spot}", f"keepsakes.{slug}.at"), "sprite": "keepsakes:" + slug,
                        "show": ["not:used:" + tid],
                        "says": [{"once": True, "pages": [{"text": look}], "do": [{"give": [slug]}]}]})
        return out

    def containers(self):
        """STAGING "containers": one thing per `## <id>` of the drafts file at its `at:` spot, {id, at, show: [not:used:<id>],
        says: [{once, do: [{say: [line], who: rowan, mood: calm}]}]}: Rowan says the line once, then the thing is used (no arrow)."""
        cs = self.st.get("containers")
        if not cs:
            return []
        try:
            with open(os.path.join(self.root, cs["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"containers: {cs['file']} does not exist")
            return []
        groups, cur = {}, None
        for ln in lines:
            m = re.match(r"^##\s+([a-z0-9-]+)\s*$", ln)
            if m:
                cur = groups.setdefault(m.group(1), {"at": None, "lines": []})
            elif ln.startswith("#"):
                cur = None
            elif cur is not None and ln.startswith("at:"):
                cur["at"] = ln[3:].strip()
            elif cur is not None and ln.startswith("> ") and ln[2:].strip():
                cur["lines"].append(ln[2:].strip())
        out = []
        for tid, g in groups.items():
            if not g["at"] or len(g["lines"]) != 1:
                self.errors.append(f"containers.{tid}: needs an `at:` and exactly one `> ` line")
                continue
            mid, spot = g["at"].split("#")
            if spot not in self.maps.get(mid, {}).get("spots", set()):
                self.gaps.append(f"containers.{tid}: the map {mid} has no spot \"{spot}\" yet: not placed")
                continue
            self.new.append((f"things.{tid}.says[0].do[0]", g["lines"][0]))
            out.append({"id": tid, "at": self.at(g["at"], f"containers.{tid}.at"), "show": ["not:used:" + tid],
                        "says": [{"once": True, "do": [{"say": [g["lines"][0]], "who": "rowan", "mood": "calm"}]}]})
        return out

    def shelves(self):
        """STAGING "library" shelves: a bookshelf thing per shelf, A opens the book page with its books (as Rowan's shelf)."""
        out = []
        for tid, (at, ids) in ((self.st.get("library") or {}).get("shelves") or {}).items():
            mid, spot = at.split("#")
            if spot not in self.maps.get(mid, {}).get("spots", set()):
                self.gaps.append(f"library.{tid}: the map {mid} has no spot \"{spot}\" yet: not placed")
                continue
            known = {b["id"] for b in (self.books or {}).get("list", [])}
            for b in ids:
                if b not in known:
                    self.errors.append(f"library.{tid}: no book \"{b}\" in the sheet's books")
            out.append({"id": tid, "at": at, "says": [{"do": [{"open": "book", "with": {"shelf": list(ids)}}]}]})
            self.became(0, f"the shelf {tid} at {at}: {', '.join(ids)}")
        return out

    def chapel_candles(self):
        """STAGING "chapel" candles: the candle rack in three states, its pages the `> ` lines under `## chapel-candles-before`,
        `-light` and `-after` of the chapel's drafts file. With the candle stub Rowan lights it: the stub is taken, he is healed fully
        and given the XP (the gain pop-ups show both; no message line), and the flag is set."""
        sg = self.st.get("chapel") or {}
        c = sg.get("candles")
        if not c:
            return []
        try:
            with open(os.path.join(self.root, sg["file"]), encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"chapel: {sg['file']} does not exist")
            return []
        words, cur = {}, None
        for ln in lines:
            m = re.match(r"^##\s+(chapel-candles-(?:before|light|after))\s*$", ln)
            if m:
                cur = m.group(1)
                words.setdefault(cur, [])
            elif ln.startswith("#"):
                cur = None
            elif cur and ln.startswith("> ") and ln[2:].strip():
                words[cur].append(ln[2:].strip())
        for k in ("before", "light", "after"):
            if not words.get("chapel-candles-" + k):
                self.errors.append(f"chapel: {sg['file']} has no `## chapel-candles-{k}` with `> ` lines")
                return []
        mid, spot = c["at"].split("#")
        if spot not in self.maps.get(mid, {}).get("spots", set()):
            self.gaps.append(f"chapel.candles: the map {mid} has no spot \"{spot}\" yet: not placed")
            return []
        say = lambda k: {"say": words["chapel-candles-" + k], "who": "rowan", "mood": "calm"}
        # a say is at most two screens (story/drafts/PAGE-LIMIT.md): longer words go in says of two pages each
        says = lambda k: [{"say": words["chapel-candles-" + k][i:i + 2], "who": "rowan", "mood": "calm"}
                          for i in range(0, len(words["chapel-candles-" + k]), 2)]
        for k in ("before", "light", "after"):
            for i, t in enumerate(words["chapel-candles-" + k]):
                self.new.append((f"things.chapel-candles.{k}[{i}]", t))
        return [{"id": "chapel-candles", "at": self.at(c["at"], "chapel.candles.at"), "says": [
            {"when": c["flag"], "do": [say("after")]},
            {"when": "has:" + c["item"], "do": [*says("light"), {"take": [c["item"]]}, {"heal": "full", "magic": True},
                                               {"give": [], "xp": c["xp"]}, {"set-flag": c["flag"]}]},
            {"do": [say("before")]}]}]

    def signs(self, key="signs"):
        """STAGING "signs" (or "looks"): one thing per sign, {id, at, says: [{pages: [{text}]}]}, its pages the `> ` lines under
        `## <id>` of the drafts file (new text: listed for the author). Lines under any other heading belong to no thing."""
        sg = self.st.get(key)
        if not sg:
            return []
        path = os.path.join(self.root, sg["file"])
        try:
            with open(path, encoding="utf-8") as f:
                lines = f.read().splitlines()
        except FileNotFoundError:
            self.errors.append(f"{key}: {sg['file']} does not exist")
            return []
        words, cur = {}, None
        for ln in lines:
            m = re.match(r"^##\s+([a-z0-9-]+)\s*$", ln)
            if m:
                cur = m.group(1)
                words.setdefault(cur, [])
            elif ln.startswith("#"):
                cur = None
            elif cur and ln.startswith("> ") and ln[2:].strip():
                words[cur].append(ln[2:].strip())
        out = []
        for tid, at in sg["at"].items():
            pages = words.get(tid) or []
            if not pages:
                self.errors.append(f"{key}.{tid}: {sg['file']} has no `## {tid}` with `> ` lines")
                continue
            mid, spot = at.split("#")
            if spot not in self.maps.get(mid, {}).get("spots", set()):
                # the spot comes with the map (card V2SG step 810 adds it to the installed .tmj): until then no sign, not an error
                self.gaps.append(f"{key}.{tid}: the map {mid} has no spot \"{spot}\" yet (card V2SG step 810): the sign is not written")
                continue
            for i, t in enumerate(pages):
                self.new.append((f"things.{tid}.says[0].pages[{i}]", t))
            out.append({"id": tid, "at": self.at(at, f"{key}.{tid}.at"), "says": [{"pages": [{"text": t} for t in pages]}]})
        for tid in words:
            if tid not in sg["at"] and not (sg.get("candles") and tid.startswith("chapel-candles-")):
                self.warnings.append(f"{key}: {sg['file']} has a sign `{tid}` the staging places nowhere: not written")
        return out

    def thing(self, sn, tid, th):
        P = f"scenes[{sn}].things.{tid}"
        out = {"id": tid, "at": self.at(th.get("at"), P + ".at"), "says": []}
        entries = []
        for i, s in enumerate(th.get("says") or []):
            PS = f"{P}.says[{i}]"
            e = {}
            when = s.get("when")
            if th.get("needs"):
                if s.get("effect"):              # the entry that uses the needed item
                    when = ([when] if isinstance(when, str) else list(when or [])) + [f"has:{th['needs']}"]
            when = self.span(when)
            if when:
                e["when"] = when
            pages = self.narration(s.get("pages"), PS + ".pages")
            if pages:
                e["pages"] = pages
            if s.get("choice"):
                ch = s["choice"]
                if ch.get("ask"):
                    e["ask"] = self.text(ch["ask"], PS + ".choice.ask")
                reps = []
                for ri, r in enumerate(ch.get("replies") or []):
                    PR = f"{PS}.choice.replies[{ri}]"
                    x = {"say": self.text(r["say"], PR + ".say")}
                    if r.get("when"):
                        x["when"] = r["when"]
                    do = []
                    rp = self.narration(r.get("pages"), PR + ".pages")
                    if rp:
                        do.append({"say": rp})
                    do += self.effect(r.get("effect"), PR)
                    if tid == "bookshelf" and x["say"] not in self.book_by_title:
                        self.errors.append(f"{PR}: the book \"{x['say']}\" is not in the sheet's books")
                    if do:
                        x["do"] = do
                    reps.append(x)
                e["choice"] = reps
                if tid == "bookshelf":
                    # the reader's own shelf page picks the book (card V2BR): no choice box, the books in the sheet's order
                    e.pop("ask", None)
                    e.pop("choice")
                    e["do"] = [{"open": "book", "with": {"shelf": [self.book_by_title[r["say"]] for r in reps
                                                                  if r["say"] in self.book_by_title]}}]
            do = self.effect(s.get("effect"), PS)
            if do:
                e["do"] = do
            entries.append((e, s.get("effect") or {}))
        # newest state first: an entry whose condition is a flag another entry sets goes before that entry (C2)
        ordered = [e for e, _ in entries]
        for i, (e, eff) in enumerate(entries):
            f = eff.get("set-flag")
            if not f:
                continue
            for j, (e2, _) in enumerate(entries):
                w = e2.get("when")
                if j > i and (w == f or (isinstance(w, list) and f in w)):
                    ordered.remove(e2)
                    ordered.insert(ordered.index(e), e2)
        out["says"] = ordered
        what = {"fathers-chest": "the chest (empty line first; opens with has:brass-key: take the key, give the gear and the note, set chest-opened; the locked line while not:has:brass-key)",
                "hearth": "the hearth (Eat: a line and heal full / Not now) on the storm night",
                "bookshelf": "the bookshelf: the reader's shelf page of the three books (data/books.json; card V2BR)",
                "bed": "the bed: Go to sleep? Yes runs p6-night / Not yet, on the storm night"}.get(tid, f"the object {tid}")
        self.became(sn, f"{what} at {out['at']}")
        return out

    def effect(self, eff, path):
        if not eff:
            return []
        out = []
        for k in eff:
            if k not in ("take", "give", "set-flag", "heal", "event"):
                self.errors.append(f"{path}.effect: unknown effect \"{k}\"")
        if eff.get("take"):
            out.append({"take": list(eff["take"])})
        if eff.get("give"):
            out.append({"give": list(eff["give"])})
        if eff.get("set-flag"):
            out.append({"set-flag": eff["set-flag"]})
        if eff.get("heal"):
            out.append({"heal": eff["heal"]})
        if eff.get("event"):
            name = self.st["events"].get(eff["event"], {}).get("scene")
            if not name:
                self.errors.append(f"{path}.effect: the event \"{eff['event']}\" is no scene")
            else:
                out.append({"run": name})
        return out

    def journal(self, lengths):
        """Newest first: later scene first, within a scene later entry first and higher stage first."""
        rows = []
        for sc in self.sh["scenes"]:
            sn = sc["scene"]
            k = 0
            for qid, pmap in (sc.get("journal") or {}).items():
                full = self.c.model["journal"].get(qid, [])
                for key in pmap:
                    lo, _, hi = str(key).partition('-')
                    lo, hi = int(lo), int(hi or lo)
                    text = full[lo] if lo < len(full) else ""
                    if not text:
                        continue                       # an empty page: the journal stays empty (Scene 0)
                    n = lengths.get(qid)
                    if n is not None and lo == n:
                        when = f"done:{qid}"
                    else:
                        when = f"stage:{qid}:{lo}" + (f"-{hi}" if hi != lo else "")
                    rows.append(((sn, k, lo), {"when": when, "quest": qid, "text": text}))
                    k += 1
            for ei, ev in enumerate(sc.get("events") or []):
                if ev.get("event") != "journal":
                    continue
                P = f"scenes[{sn}].events[{ei}]"
                if ev.get("quest") and ev.get("stage") is not None:
                    e = {"when": f"stage:{ev['quest']}:{ev['stage']}", "quest": ev["quest"]}
                elif _parses(ev.get("when")):
                    e = {"when": ev["when"]}
                else:
                    self.errors.append(f"{P}: a journal entry's when must be a condition or name a quest stage")
                    continue
                e["text"] = self.text(ev["text"], P + ".text")
                rows.append(((sn, 100 + ei, 0), e))
                self.became(sn, f"the journal line when {e['when']}")
        rows.sort(key=lambda r: (-r[0][0], -r[0][1], -r[0][2]))
        return [r[1] for r in rows]

    def items(self):
        out = []
        for iid, fields in self.c.model["items"].items():
            f = dict((k, v) for k, v in fields if not _is_delete(v))
            meta = self.st["items"].get(iid, {})
            it = {"id": iid, "name": f.get("name"), "kind": meta.get("kind"), "icon": meta.get("icon")}
            if f.get("desc"):
                it["desc"] = f["desc"]
            if f.get("read"):
                it["read"] = f["read"]
            # what Rowan thinks on Use, and once it is used (A5; core/itemfacts.js reads use_note): kept since 27 Nov
            if meta.get("quest"):
                it["quest"] = True
            for k in ("use_note", "used_note"):
                if f.get(k):
                    it[k] = f[k]
            # the item's Story (story/drafts/ITEM-STORIES.md, approved 30 Nov; card V2C3 draws it)
            if iid in self._item_stories():
                it["story"] = self._item_stories()[iid]
            for k in f:
                if k not in ("name", "desc", "read", "use_note", "used_note"):
                    self.gaps.append(f"items.{iid}.{k}: \"{f[k]}\" has no field in A5's item shape: not written")
            out.append({k: v for k, v in it.items() if v is not None})
        ks = self.keepsake_items()
        for it in ks:
            if it["id"] in self._item_stories():
                it["story"] = self._item_stories()[it["id"]]
        for it in out + ks:
            if it.get("story"):
                self.new.append((f"items.{it['id']}.story", it["story"]))
        return {"items": 1, "list": out + ks}

    def _item_stories(self):
        if not hasattr(self, "_istories"):
            import item_stories
            self._istories = item_stories.stories(self.root) if os.path.exists(os.path.join(self.root, item_stories.DRAFT)) else {}
            for k, n in item_stories.too_long(self._istories):
                self.errors.append(f"items.{k}.story: {n} rows on the item card, at most {item_stories.MAX_ROWS} (36 letters a row)")
        return self._istories

    def book_pic(self, slug, P):
        """A chapter's picture: game-v2/dev/book-pics/<slug>.png as the game's assets/books/<slug>.png with its size, or None (the
        reader's framed placeholder) while it is not painted (card V2BR)."""
        f = os.path.join(self.root, "game-v2", "dev", "book-pics", slug + ".png")
        if not os.path.exists(f):
            self.gaps.append(f"{P}: the picture {slug} is not painted yet (game-v2/dev/book-pics/{slug}.png): a placeholder")
            return None
        with open(f, "rb") as fh:
            head = fh.read(24)
        return {"src": f"assets/books/{slug}.png", "w": int.from_bytes(head[16:20], "big"), "h": int.from_bytes(head[20:24], "big")}

    def patches(self, st, gates):
        """The map patches (card V2MP): each STAGING patch with `when` = the until of the gate whose block it names."""
        out = []
        for p in st.get("patches") or []:
            g = next((g for g in gates if g["map"] == p["map"] and g.get("block") == p["gate"]), None)
            if not g:
                self.errors.append(f"patches.{p['id']}: no gate with block {p['gate']} on {p['map']}")
                continue
            out.append({"map": p["map"], "id": p["id"], "image": p["image"], "at": list(p["at"]), "when": g["until"]})
            self.became(0, f"the patch {p['id']} on {p['map']} shows while {g['until']}")
        return out

    def reader_books(self):
        """The sheet's books in the reader's shape (card V2BR, pages/reader.js and core/bookpages.js): {id: {title, blurb,
        chapters: [{title, paras, pic?}]}}. The sheet's `note` is the blurb; a chapter's `text` is its one paragraph. A book whose
        sheet gives pictures has `pic` on every chapter ({src, w, h}, or null for a picture still to come); the reader lays it out
        with picture pages."""
        out = {}
        for b in (self.books or {}).get("list", []):
            book = {"title": b["title"]}
            if b.get("note"):
                book["blurb"] = b["note"]
            pics = any("pic" in ch for ch in b["chapters"])
            book["chapters"] = []
            for ci, ch in enumerate(b["chapters"]):
                c = {"title": ch["title"], "paras": list(ch["paras"])}
                if pics:
                    c["pic"] = self.book_pic(ch["pic"], f"books.{b['id']}.chapters[{ci}]") if ch.get("pic") else None
                book["chapters"].append(c)
            out[b["id"]] = book
        return out

    def books_file(self):
        """data/books.json: the books the bookshelf opens, from the sheet's books (each string checked as a quote), in the
        reader's shape (the same books as the pack's `texts`)."""
        if not self.books:
            return None
        out = {"books": 1}
        out.update({k: self.books[k] for k in ("ask", "back", "mark") if k in self.books})
        out["list"] = [dict({"id": i}, **b) for i, b in self.reader_books().items()]
        return out

    def places_note(self, places):
        for p in places:
            if p.get("at"):
                mid = p["at"].split("#")[0]
                if mid not in self.maps:
                    self.gaps.append(f"places: {p['who']} stands at {p['at']}, a room the map machine has not exported yet")


def _is_delete(v):
    return v is DELETE


def _parses(c):
    try:
        conds.parse(c)
        return True
    except ValueError:
        return False


def _rate(prose):
    m = re.search(r'one in (\d+)\s*-\s*(\d+)', str(prose or ""))
    if m:
        return round(2 / (int(m.group(1)) + int(m.group(2))), 2)
    m = re.search(r'one in (\d+)', str(prose or ""))
    return round(1 / int(m.group(1)), 2) if m else None


def _scene_of_step(sh, qid, n):
    for sc in sh["scenes"]:
        if str(n) in ((sc.get("quests") or {}).get(qid, {}).get("steps") or {}):
            return sc["scene"]
    return None


# --- walking a pack ---------------------------------------------------------------------------------------------------

def _scripts(pack):
    """Every script in the pack: (path, list of commands)."""
    out = [("start", pack.get("start") or [])]
    for name, s in (pack.get("scenes") or {}).items():
        out.append((f"scenes.{name}", s))
    for pid, lst in (pack.get("talks") or {}).items():
        for i, t in enumerate(lst):
            if t.get("do"):
                out.append((f"talks.{pid}[{i}].do", t["do"]))
            for j, r in enumerate(t.get("replies") or []):
                if r.get("do"):
                    out.append((f"talks.{pid}[{i}].replies[{j}].do", r["do"]))
                if isinstance(r.get("then"), dict) and r["then"].get("do"):
                    out.append((f"talks.{pid}[{i}].replies[{j}].then.do", r["then"]["do"]))
    for i, th in enumerate(pack.get("things") or []):
        for j, e in enumerate(th.get("says") or []):
            if e.get("do"):
                out.append((f"things[{i}].says[{j}].do", e["do"]))
            for k, r in enumerate(e.get("choice") or []):
                if r.get("do"):
                    out.append((f"things[{i}].says[{j}].choice[{k}].do", r["do"]))
    for i, t in enumerate(pack.get("triggers") or []):
        if t.get("do"):
            out.append((f"triggers[{i}].do", t["do"]))
    return out


def _walk_commands(script, path):
    for i, cmd in enumerate(script):
        yield f"{path}[{i}]", cmd
        for key in ("do", "else", "win", "lose"):
            if isinstance(cmd.get(key), list):
                yield from _walk_commands(cmd[key], f"{path}[{i}].{key}")
        if isinstance(cmd.get("choice"), list):
            for j, r in enumerate(cmd["choice"]):
                if isinstance(r.get("do"), list):
                    yield from _walk_commands(r["do"], f"{path}[{i}].choice[{j}].do")


def _all_commands(pack):
    for path, s in _scripts(pack):
        for _, cmd in _walk_commands(s, path):
            yield cmd


def _all_conditions(pack):
    def norm(w):
        return [] if w is None else ([w] if isinstance(w, str) else list(w))
    for p in pack.get("places") or []:
        yield from norm(p.get("when"))
    for lst in (pack.get("talks") or {}).values():
        for t in lst:
            yield from norm(t.get("when"))
            for r in t.get("replies") or []:
                yield from norm(r.get("when"))
    for th in pack.get("things") or []:
        yield from norm(th.get("show"))
        for e in th.get("says") or []:
            yield from norm(e.get("when"))
            for r in e.get("choice") or []:
                yield from norm(r.get("when"))
    for key in ("triggers", "journal", "locks", "lights", "encounters"):
        for e in pack.get(key) or []:
            yield from norm(e.get("when"))
    for g in pack.get("gates") or []:
        yield from norm(g.get("until"))
    for cmd in _all_commands(pack):
        if "if" in cmd:
            yield from norm(cmd["if"])
        for r in cmd.get("choice") or []:
            yield from norm(r.get("when"))


def player_strings(pack, items=None, books=None):
    """Every string the player reads: (path, text)."""
    out = [("title", pack["title"])]
    for k in ("ask", "back", "mark"):
        if (books or {}).get(k):
            out.append((f"books.{k}", books[k]))
    def book(b, P):
        out.append((f"{P}.title", b["title"]))
        if b.get("blurb"):
            out.append((f"{P}.blurb", b["blurb"]))
        for j, ch in enumerate(b["chapters"]):
            out.append((f"{P}.chapters[{j}].title", ch["title"]))
            for k, pg in enumerate(ch["paras"]):
                out.append((f"{P}.chapters[{j}].paras[{k}]", pg))

    for i, b in enumerate((books or {}).get("list") or []):
        book(b, f"books.list[{i}]")

    def pages(v, path):
        for i, p in enumerate(v or []):
            if isinstance(p, dict):
                out.append((f"{path}[{i}].text", p.get("text")))
            else:
                out.append((f"{path}[{i}]", p))

    for pid, lst in (pack.get("talks") or {}).items():
        for i, t in enumerate(lst):
            pages(t.get("greet"), f"talks.{pid}[{i}].greet")
            for j, r in enumerate(t.get("replies") or []):
                out.append((f"talks.{pid}[{i}].replies[{j}].say", r["say"]))
                pages(r.get("pages"), f"talks.{pid}[{i}].replies[{j}].pages")
                if isinstance(r.get("then"), dict):
                    out.append((f"talks.{pid}[{i}].replies[{j}].then.say", r["then"].get("say")))
                    pages(r["then"].get("pages"), f"talks.{pid}[{i}].replies[{j}].then.pages")
    for i, th in enumerate(pack.get("things") or []):
        for j, e in enumerate(th.get("says") or []):
            pages(e.get("pages"), f"things[{i}].says[{j}].pages")
            if e.get("ask"):
                out.append((f"things[{i}].says[{j}].ask", e["ask"]))
            for k, r in enumerate(e.get("choice") or []):
                out.append((f"things[{i}].says[{j}].choice[{k}].say", r["say"]))
    for path, s in _scripts(pack):
        for p, cmd in _walk_commands(s, path):
            if "say" in cmd:
                pages(cmd["say"], p + ".say")
            for k in ("hint", "note", "line", "ask", "as"):
                if isinstance(cmd.get(k), str):
                    out.append((f"{p}.{k}", cmd[k]))
            for j, r in enumerate(cmd.get("choice") or []):
                out.append((f"{p}.choice[{j}].say", r["say"]))
    for i, e in enumerate(pack.get("journal") or []):
        out.append((f"journal[{i}].text", e["text"]))
    for key in ("gates", "locks"):
        for i, e in enumerate(pack.get(key) or []):
            if e.get("line"):       # a gate that runs commands has none (card V2GD)
                out.append((f"{key}[{i}].line", e["line"]))
    for k, d in (pack.get("doors") or {}).items():
        line = d.get("line")
        out.append((f"doors.{k}.line", line["new"] if isinstance(line, dict) else line))
    for q, m in (pack.get("quests") or {}).items():
        out.append((f"quests.{q}.name", m.get("name")))
    for k, v in (pack.get("texts") or {}).items():
        if isinstance(v, dict) and "chapters" in v:
            book(v, f"texts.{k}")
        else:
            out.append((f"texts.{k}", v if isinstance(v, str) else json.dumps(v)))
    for i, it in enumerate((items or {}).get("list") or []):
        for k in ("name", "desc", "read"):
            if it.get(k):
                out.append((f"items[{i}].{k}", it[k]))
    return out


def quote_check(pack, items, script, new_texts, books=None):
    """Every player string is a quote of the script (or of a quotable text the sheet adds: story/BOOKS.md) or declared
    new (D2). [] = clean."""
    new_texts = set(new_texts)
    errs = []
    for path, s in player_strings(pack, items, books):
        if not isinstance(s, str) or not s:
            errs.append(f"{path}: {s!r} is not a text")
            continue
        if s in new_texts:
            continue
        status, _ = script.find(s)
        if status != "quote":
            close, sc = script.closest(s)
            errs.append(f'{path}: "{s}" is not in the script and not declared new' +
                        (f' (closest: "{close}", Scene {sc})' if close else ''))
    return errs


# --- the A4 check -----------------------------------------------------------------------------------------------------

CMD_FIELDS = {
    "say": ({"say"}, {"who", "mood"}), "choice": ({"choice"}, {"ask", "who", "mood"}), "hint": ({"hint"}, {"ms"}),
    "set-flag": ({"set-flag"}, set()), "quest": ({"quest", "to"}, set()), "note": ({"note", "quest"}, set()),
    "give": ({"give"}, {"gold", "xp", "line"}), "take": ({"take"}, {"gold"}), "heal": ({"heal"}, {"magic"}),
    "if": ({"if", "do"}, {"else"}), "fade": ({"fade"}, {"ms"}), "wait": ({"wait"}, set()),
    "overlay": ({"overlay"}, set()), "place": ({"place", "at"}, {"facing", "pose"}),
    "move": ({"move"}, {"to", "path"}), "face": ({"face", "dir"}, set()), "travel": ({"travel"}, {"facing"}),
    "sound": ({"sound"}, set()), "loop": ({"loop"}, set()), "cover": ({"cover"}, set()), "vista": ({"vista"}, set()),
    "open": ({"open", "with"}, set()), "battle": ({"battle"}, {"as", "boss", "backdrop", "win", "lose"}), "run": ({"run"}, set()),
}
DIRS = {"up", "down", "left", "right"}


class Context:
    """What the pack may name: people, items, covers, monsters, maps, flags, quests (with their step counts)."""
    def __init__(self, people, items, covers, monsters, maps, flags_registry, quest_lengths, vocab=VOCAB_DEFAULT,
                 books=None, backdrops=None):
        self.books = set(books or ())               # the ids of data/books.json
        self.backdrops = None if backdrops is None else set(backdrops)   # data/backdrops.json biomes (None: not checked)
        self.people, self.items, self.covers, self.monsters = set(people), set(items), set(covers), set(monsters)
        self.maps, self.flags_registry, self.quest_lengths, self.vocab = maps, set(flags_registry), dict(quest_lengths), vocab
        self.quests = set(quest_lengths)            # every declared quest: a pack may name another pack's (story/quests.json)
        self.shops = None                           # the ids of game-v2's data/shops.json (None: not checked)
        self.vistas = None                          # the ids of game-v2's data/vistas.json (None: not checked; card V2VS)


def validate(pack, ctx, items=None):
    """(errors, warnings) of the pack against APPENDIX-A A4. Warnings: names in maps that are not exported yet, texts
    the pack names but does not hold yet."""
    E, W = [], []
    if list(pack) != PACK_KEYS:
        E.append(f"pack: keys {list(pack)}, A4 wants {PACK_KEYS}")
    if pack.get("pack") != 1:
        E.append("pack: \"pack\" must be 1")
    for k, t in (("flags", list), ("start", list), ("places", list), ("talks", dict), ("things", list),
                 ("scenes", dict), ("triggers", list), ("quests", dict), ("journal", list), ("gates", list),
                 ("locks", list), ("doors", dict), ("lights", list), ("encounters", list), ("texts", dict)):
        if not isinstance(pack.get(k), t):
            E.append(f"pack.{k}: expected {t.__name__}")
            return E, W
    if set(pack["from"]) != {"sheet", "script", "vocab"}:
        E.append("pack.from: wants sheet, script, vocab")
    flags = set(pack["flags"])
    for f in flags - ctx.flags_registry:
        E.append(f"flags: \"{f}\" is not in story/flags.json")
    new_items = {i["id"] for i in (items or {}).get("list") or []}
    all_items = ctx.items | new_items
    quests = dict(ctx.quest_lengths)
    known_quests = set(pack["quests"]) | ctx.quests          # this pack's records, and the quests other packs hold
    for q in known_quests:
        quests.setdefault(q, 99)
    once_ids = {t["id"] for t in pack["things"] if any(e.get("once") for e in t.get("says") or [])}
    once_ids |= {t["id"] for t in pack["triggers"] if t.get("once")}
    # a container that opens the loot screen is marked used when emptied (pages/loot.js, card V2OP)
    once_ids |= {c["with"]["id"] for c in _all_commands({"things": pack["things"]}) if c.get("open") == "loot" and isinstance(c.get("with"), dict)}
    forms = set(ctx.vocab["conditions"])

    def cond(w, path):
        for c in ([] if w is None else [w] if isinstance(w, str) else w):
            try:
                p = conds.parse(c)
            except ValueError as e:
                E.append(f"{path}: {e}")
                continue
            q = p
            while True:
                if q[0] not in forms:
                    E.append(f"{path}: \"{c}\" needs an engine change: the form {q[0]} is not in the vocabulary")
                if q[0] != "not":
                    break
                q = q[1]
            for e in conds.check(c, quests, flags, all_items, once_ids):
                E.append(f"{path}: {e}")

    def place(ref, path, kinds=("spots", "doors"), null_ok=False):
        if ref is None and null_ok:
            return
        if not isinstance(ref, str) or not re.match(r'^[a-z0-9-]+#[a-z0-9-]+$', ref):
            E.append(f"{path}: \"{ref}\" is not a place map#name")
            return
        mid, name = ref.split("#")
        m = ctx.maps.get(mid)
        if m is None:
            W.append(f"{path}: {ref}: the map {mid} is not exported yet (not checked)")
            return
        if not any(name in m[k] for k in kinds):
            (E if m.get("installed") else W).append(f"{path}: {ref}: no {' or '.join(k[:-1] for k in kinds)} \"{name}\" in "
                                             f"{m['source']}")

    def who(x, path, hero_ok=True):
        if x == "rowan" and hero_ok:
            return
        if x not in ctx.people:
            E.append(f"{path}: \"{x}\" is not in the cast")

    def pages(v, path, allow_empty=False):
        if not isinstance(v, list) or (not v and not allow_empty):
            E.append(f"{path}: expected a list of pages")
            return
        for i, p in enumerate(v):
            if isinstance(p, dict):
                if set(p) != {"text"} or not isinstance(p["text"], str) or not p["text"]:
                    E.append(f"{path}[{i}]: a narration page is {{\"text\": \"...\"}}")
            elif not isinstance(p, str) or not p:
                E.append(f"{path}[{i}]: a page is a string or {{\"text\"}}")

    def script(s, path):
        if not isinstance(s, list):
            E.append(f"{path}: a script is a list of commands")
            return
        for i, cmd in enumerate(s):
            P = f"{path}[{i}]"
            if not isinstance(cmd, dict) or not cmd:
                E.append(f"{P}: a command is an object")
                continue
            word = next(iter(cmd))
            if word not in ctx.vocab["commands"]:
                E.append(f"{P}: \"{word}\" needs an engine change: not a command of the vocabulary")
                continue
            need, opt = CMD_FIELDS[word]
            if not need <= set(cmd) or set(cmd) - need - opt:
                E.append(f"{P}: {word} takes {sorted(need)} and optionally {sorted(opt)}, has {sorted(cmd)}")
            if word == "say":
                pages(cmd["say"], P + ".say")
                if cmd.get("who"):
                    # Rowan may say his own thoughts, with his face (the author, 28 Nov; STAGING "thoughts")
                    who(cmd["who"], P + ".who")
            elif word == "choice":
                choice(cmd["choice"], P + ".choice")
            elif word == "set-flag" and cmd["set-flag"] not in flags:
                E.append(f"{P}: set-flag \"{cmd['set-flag']}\" is not in the pack's flags")
            elif word == "quest":
                if cmd["quest"] not in known_quests:
                    E.append(f"{P}: no quest \"{cmd['quest']}\" in the pack or in story/quests.json")
                if cmd["to"] not in ("on", "advance", "done"):
                    E.append(f"{P}: quest to must be on, advance or done")
            elif word == "note" and cmd["quest"] not in known_quests:
                E.append(f"{P}: no quest \"{cmd['quest']}\" in the pack or in story/quests.json")
            elif word in ("give", "take"):
                for it in cmd[word]:
                    if it not in all_items:
                        E.append(f"{P}: no item \"{it}\"")
            elif word == "heal" and not (cmd["heal"] == "full" or isinstance(cmd["heal"], int)):
                E.append(f"{P}: heal is \"full\" or a number")
            elif word == "if":
                cond(cmd["if"], P + ".if")
                script(cmd["do"], P + ".do")
                if "else" in cmd:
                    script(cmd["else"], P + ".else")
            elif word == "fade" and cmd["fade"] not in ("in", "out"):
                E.append(f"{P}: fade is in or out")
            elif word == "wait" and not isinstance(cmd["wait"], int):
                E.append(f"{P}: wait is milliseconds")
            elif word == "overlay" and cmd["overlay"] is not None and cmd["overlay"] not in OVERLAYS:
                E.append(f"{P}: no overlay \"{cmd['overlay']}\" (A8)")
            elif word == "place":
                who(cmd["place"], P + ".place")
                place(cmd["at"], P + ".at", null_ok=cmd["place"] != "rowan")
                if cmd.get("facing") and cmd["facing"] not in DIRS:
                    E.append(f"{P}: facing {cmd['facing']}")
            elif word == "move":
                who(cmd["move"], P + ".move")
                if ("to" in cmd) == ("path" in cmd):
                    E.append(f"{P}: move takes to or path")
                if "path" in cmd and not all(d in DIRS for d in cmd["path"]):
                    E.append(f"{P}: a path is a list of up/down/left/right")
                if "to" in cmd:
                    place(cmd["to"], P + ".to")
            elif word == "face":
                who(cmd["face"], P + ".face")
                if cmd["dir"] not in DIRS:
                    E.append(f"{P}: dir {cmd['dir']}")
            elif word == "travel":
                place(cmd["travel"], P + ".travel")
            elif word == "sound" and cmd["sound"] not in AUDIO["sounds"]:
                E.append(f"{P}: no sound \"{cmd['sound']}\" (A8)")
            elif word == "loop" and cmd["loop"] is not None and cmd["loop"] not in AUDIO["loops"]:
                E.append(f"{P}: no loop \"{cmd['loop']}\" (A8)")
            elif word == "cover" and cmd["cover"] not in ctx.covers:
                E.append(f"{P}: no cover \"{cmd['cover']}\"")
            elif word == "vista" and ctx.vistas is not None and cmd["vista"] not in ctx.vistas:
                E.append(f"{P}: no vista \"{cmd['vista']}\" (data/vistas.json)")
            elif word == "open":
                if cmd["open"] not in ctx.vocab["pages"]:
                    E.append(f"{P}: \"{cmd['open']}\" is not a page")
                elif cmd["open"] == "shop":
                    # the item screen (cards V2IS, V2IN, V2OP): a shop opens to buy or to sell, never the old list page
                    if cmd["with"].get("mode") not in ("buy", "sell"):
                        E.append(f"{P}: a shop opens with mode buy or sell (got {cmd['with'].get('mode')!r})")
                    if ctx.shops is not None and cmd["with"].get("shop") not in ctx.shops:
                        E.append(f"{P}: no shop \"{cmd['with'].get('shop')}\" (data/shops.json)")
                elif cmd["open"] == "book":
                    for bid in cmd["with"].get("shelf") or [cmd["with"].get("text")]:
                        if bid not in set(pack["texts"]) | ctx.books:
                            E.append(f"{P}: no book \"{bid}\" (data/books.json, the pack's texts)")
            elif word == "battle":
                if cmd["battle"] not in ctx.monsters:
                    E.append(f"{P}: no monster \"{cmd['battle']}\"")
                if "backdrop" in cmd and ctx.backdrops is not None and cmd["backdrop"] not in ctx.backdrops:
                    E.append(f"{P}: no backdrop \"{cmd['backdrop']}\" (data/backdrops.json biomes)")
            elif word == "run" and cmd["run"] not in pack["scenes"]:
                E.append(f"{P}: no scene \"{cmd['run']}\"")

    def choice(reps, path):
        if not isinstance(reps, list) or not reps:
            E.append(f"{path}: a choice is a list of replies")
            return
        for j, r in enumerate(reps):
            if set(r) - {"say", "when", "do"} or not isinstance(r.get("say"), str):
                E.append(f"{path}[{j}]: a reply is say, when, do")
            cond(r.get("when"), f"{path}[{j}].when")
            if "do" in r:
                script(r["do"], f"{path}[{j}].do")

    script(pack["start"], "start")
    for name, s in pack["scenes"].items():
        if not re.match(r'^[a-z0-9-]+$', name):
            E.append(f"scenes: \"{name}\" is not an id")
        script(s, f"scenes.{name}")
    for i, p in enumerate(pack["places"]):
        P = f"places[{i}]"
        if set(p) - {"who", "when", "at", "facing", "pose"} or "who" not in p or "at" not in p:
            E.append(f"{P}: a place is who, when, at, facing, pose")
        who(p.get("who"), P + ".who", hero_ok=False)
        cond(p.get("when"), P + ".when")
        place(p.get("at"), P + ".at", null_ok=True)
    for pid, lst in pack["talks"].items():
        who(pid, f"talks.{pid}", hero_ok=False)
        for i, t in enumerate(lst):
            P = f"talks.{pid}[{i}]"
            if set(t) - {"when", "turn", "mood", "greet", "replies", "do"} or "greet" not in t:
                E.append(f"{P}: a talk is when, turn, mood, greet, replies, do")
            cond(t.get("when"), P + ".when")
            pages(t.get("greet"), P + ".greet")
            if t.get("turn") and t.get("replies"):
                E.append(f"{P}: plain lines (turn) have no replies")
            if t.get("turn") and len(t.get("greet") or []) < 2:
                E.append(f"{P}: turn wants more than one greet page")
            if "do" in t:
                script(t["do"], P + ".do")
            for j, r in enumerate(t.get("replies") or []):
                PR = f"{P}.replies[{j}]"
                if set(r) - {"say", "when", "mood", "pages", "leave", "do", "id", "once", "then", "skip"} or not isinstance(r.get("say"), str):
                    E.append(f"{PR}: a reply is say, when, mood, pages, leave, do, id, once, then, skip")
                # B leaves at any page (card V2PP): only an exit with pages, and true or absent
                if "skip" in r and (r["skip"] is not True or not r.get("leave") or not r.get("pages")):
                    E.append(f"{PR}.skip: true, on a leave reply with pages")
                cond(r.get("when"), PR + ".when")
                if "pages" in r:
                    pages(r["pages"], PR + ".pages")
                if "do" in r:
                    script(r["do"], PR + ".do")
                # asked once (card V2RA): `once` hides it, `then` replaces it; either needs an id; an exit is never hidden
                if "once" in r or "then" in r:
                    if r.get("leave"):
                        E.append(f"{PR}: a leave reply is never hidden (no once, no then)")
                    if "once" in r and "then" in r:
                        E.append(f"{PR}: once or then, not both")
                    if "once" in r and r["once"] is not True:
                        E.append(f"{PR}.once: true or absent")
                    if not isinstance(r.get("id"), str) or not re.match(r"^[a-z0-9.-]+$", r.get("id") or ""):
                        E.append(f"{PR}: once or then wants an id (letters, digits, - and .)")
                elif "id" in r:
                    E.append(f"{PR}: an id without once or then")
                if "then" in r:
                    th = r["then"]
                    if not isinstance(th, dict) or set(th) - {"say", "mood", "pages", "do"} or not isinstance(th.get("say"), str):
                        E.append(f"{PR}.then: a follow-up is say, mood, pages, do")
                    else:
                        if "pages" in th:
                            pages(th["pages"], PR + ".then.pages")
                        if "do" in th:
                            script(th["do"], PR + ".then.do")
    ids = set()
    for i, th in enumerate(pack["things"]):
        P = f"things[{i}]"
        if set(th) - {"id", "at", "sprite", "sprite_used", "show", "solid", "says"} or not {"id", "at", "says"} <= set(th):
            E.append(f"{P}: a thing is id, at, sprite, sprite_used (card V2CN: the opened container), show, solid, says")
        if th.get("id") in ids:
            E.append(f"{P}: id \"{th.get('id')}\" twice")
        ids.add(th.get("id"))
        place(th.get("at"), P + ".at")
        cond(th.get("show"), P + ".show")
        for j, e in enumerate(th.get("says") or []):
            PE = f"{P}.says[{j}]"
            if set(e) - {"when", "once", "pages", "ask", "choice", "do"}:
                E.append(f"{PE}: an entry is when, once, pages, ask, choice, do")
            cond(e.get("when"), PE + ".when")
            if "pages" in e:
                pages(e["pages"], PE + ".pages")
            if "choice" in e:
                choice(e["choice"], PE + ".choice")
            if "do" in e:
                script(e["do"], PE + ".do")
    for i, t in enumerate(pack["triggers"]):
        P = f"triggers[{i}]"
        if not t.get("id") or t.get("on") not in ctx.vocab["triggers"]:
            E.append(f"{P}: a trigger has an id and on: {ctx.vocab['triggers']}")
        if t.get("id") in ids:
            E.append(f"{P}: id \"{t.get('id')}\" is also an object's")
        ids.add(t.get("id"))
        if t.get("on") == "enter" and (not t.get("map") or t["map"] not in ctx.maps):
            W.append(f"{P}: enter map {t.get('map')} is not exported yet")
        if t.get("on") == "wear" and not all(x in all_items for x in t.get("items") or [None]):
            E.append(f"{P}: wear items must be items")
        if ("run" in t) == ("do" in t):
            E.append(f"{P}: a trigger has run or do")
        if "run" in t and t["run"] not in pack["scenes"]:
            E.append(f"{P}: no scene \"{t['run']}\"")
        if "do" in t:
            script(t["do"], P + ".do")
        cond(t.get("when"), P + ".when")
    for q, m in pack["quests"].items():
        if set(m) - {"name", "kind", "chapter", "giver"} or m.get("kind") not in ("main", "side") or not m.get("name"):
            E.append(f"quests.{q}: name, kind (main or side), chapter, giver")
        if m.get("giver"):
            who(m["giver"], f"quests.{q}.giver", hero_ok=False)
    for i, e in enumerate(pack["journal"]):
        if set(e) - {"when", "quest", "text"} or not e.get("text"):
            E.append(f"journal[{i}]: when, quest, text")
        if e.get("quest") and e["quest"] not in known_quests:
            E.append(f"journal[{i}]: no quest \"{e['quest']}\" in the pack or in story/quests.json")
        cond(e.get("when"), f"journal[{i}].when")
    for i, g in enumerate(pack["gates"]):
        P = f"gates[{i}]"
        if set(g) - {"map", "exit", "to", "block", "until", "line", "who", "mood", "do"} or not {"map", "exit", "until"} <= set(g) \
                or not (g.get("line") or g.get("do")):
            E.append(f"{P}: map, exit, to, block, until, and a line or do")
        m = ctx.maps.get(g.get("map"))
        if m and m.get("tmj") and g.get("exit") not in m["exits"]:
            E.append(f"{P}: no exit \"{g.get('exit')}\" on {g.get('map')}")
        if m and g.get("block") and g["block"] not in m["blocks"]:
            E.append(f"{P}: no block \"{g['block']}\" on {g.get('map')}")
        if g.get("to"):
            place(g["to"], P + ".to")
        cond(g.get("until"), P + ".until")
    for i, lk in enumerate(pack["locks"]):
        if set(lk) != {"door", "when", "line"}:
            E.append(f"locks[{i}]: door, when, line")
        place(lk.get("door"), f"locks[{i}].door", kinds=("doors",))
        cond(lk.get("when"), f"locks[{i}].when")
    for k, d in pack["doors"].items():
        if k != "*":
            place(k, f"doors.{k}", kinds=("doors",))
        line = d.get("line")
        if not (isinstance(line, str) or (isinstance(line, dict) and set(line) == {"new"})):
            E.append(f"doors.{k}: line is a text or {{\"new\": text}}")
    for i, l in enumerate(pack["lights"]):
        if set(l) - {"map", "when", "overlay"} or l.get("overlay") not in OVERLAYS:
            E.append(f"lights[{i}]: map, when, overlay (an overlay of A8)")
        cond(l.get("when"), f"lights[{i}].when")
    for i, e in enumerate(pack["encounters"]):
        if set(e) - {"map", "zone", "when", "rate", "foes", "backdrop"} or not (0 < e.get("rate", 0) <= 1):
            E.append(f"encounters[{i}]: map, zone, when, rate (0-1), foes, backdrop?")
        if "backdrop" in e and ctx.backdrops is not None and e["backdrop"] not in ctx.backdrops:
            E.append(f"encounters[{i}]: no backdrop \"{e['backdrop']}\" (data/backdrops.json biomes)")
        m = ctx.maps.get(e.get("map"))
        if m and e.get("zone") not in m["zones"]:
            E.append(f"encounters[{i}]: no zone \"{e.get('zone')}\" on {e.get('map')}")
        for f in e.get("foes") or []:
            if f not in ctx.monsters:
                E.append(f"encounters[{i}]: no monster \"{f}\"")
        cond(e.get("when"), f"encounters[{i}].when")
    used_flags = set()
    for c in _all_conditions(pack):
        if _parses(c) and conds.base(conds.parse(c))[0] == "flag":
            used_flags.add(conds.base(conds.parse(c))[1])
    for cmd in _all_commands(pack):
        if "set-flag" in cmd:
            used_flags.add(cmd["set-flag"])
    for f in used_flags - flags:
        E.append(f"flags: \"{f}\" is used but not in the pack's flags")
    return E, W


def fit_check(pack, src, k):
    """The old game's talk box (fit.py) on the pages the compiler did not measure: objects, follow-ups, scenes, triggers.
    [message]: warnings worded "by the old game's box", never errors (RD4)."""
    out = []

    def check(p, who, replies, path):
        said = p["text"] if isinstance(p, dict) else p
        npc = None if isinstance(p, dict) else src.npc(who)
        name = (npc.get("short") or npc["name"]) if npc else None
        face = (not isinstance(p, dict)) and who in src.portraits
        verdict, m = fit.fit(said, name, face, replies, "v2", k)
        if verdict == "face-dropped":
            out.append(f"{path}: by the old game's box it fits only without the face: \"{said}\"")
        elif verdict == "fail":
            out.append(f"{path}: by the old game's box it is too tall ({len(m['rows'])} rows): \"{said}\"")

    for i, th in enumerate(pack["things"]):
        for j, e in enumerate(th["says"]):
            ps = e.get("pages") or []
            for n, p in enumerate(ps):
                check(p, None, len(e.get("choice") or []) if n == len(ps) - 1 else 0, f"things[{i}].says[{j}].pages[{n}]")
    # the follow-ups (card V2RA), which the compiler never saw: spoken by the talk's person, the replies under the last page
    for pid, lst in (pack.get("talks") or {}).items():
        for i, t in enumerate(lst):
            # a chain (story/drafts/TALKS.md): an answer asked once that opens the next is gone when the next shows, so the next
            # takes its place in the list rather than adding to it
            reps = t.get("replies") or []
            opened = {d["set-flag"]: r for r in reps if r.get("once") for d in r.get("do") or [] if "set-flag" in d}
            def chained(r):
                w = r.get("when") or []
                return any(isinstance(x, str) and x in opened and opened[x] is not r for x in ([w] if isinstance(w, str) else w))
            n = conds.most_at_once([r.get("when") for r in reps if not chained(r)], src.quest_lengths(), t.get("when"))
            for j, r in enumerate(t.get("replies") or []):
                ps = (r.get("then") or {}).get("pages") or []
                for m, p in enumerate(ps):
                    check(p, pid, n if m == len(ps) - 1 else 0, f"talks.{pid}[{i}].replies[{j}].then.pages[{m}]")
    for path, s in _scripts(pack):
        if path.startswith("talks."):
            continue                      # the compiler measured the talks
        for p, cmd in _walk_commands(s, path):
            for n, pg in enumerate(cmd.get("say") or []):
                check(pg, cmd.get("who"), 0, f"{p}.say[{n}]")
    return out


# The page limit (the author, 29 Nov: "Things like posts should have only a single screen ... 2 should be the max"): a sign or
# notice is one screen, any other line two at most. The one exception the author kept long: Old Hollis's tale ("Keep it long").
SIGN_WORDS = ("sign", "notice", "post")
LONG_OK = ("Three hundred years ago",)


def page_limit_check(pack):
    """Every list of screens over its limit: [message]. Signs (a thing whose id names a sign, notice or post) 1, the rest 2."""
    out = []
    things = pack.get("things") or []

    def check(pages, limit, path):
        pages = [p["text"] if isinstance(p, dict) else p for p in pages or []]
        if len(pages) > limit and not (pages and pages[0].startswith(LONG_OK)):
            out.append(f"{path}: {len(pages)} screens, the limit is {limit} (story/drafts/PAGE-LIMIT.md): \"{pages[0][:60]}...\"")

    for i, th in enumerate(things):
        lim = 1 if any(w in th["id"] for w in SIGN_WORDS) else 2
        for j, e in enumerate(th.get("says") or []):
            check(e.get("pages"), lim, f"things[{i}].says[{j}].pages")
    for pid, lst in (pack.get("talks") or {}).items():
        for i, t in enumerate(lst):
            for j, r in enumerate(t.get("replies") or []):
                check((r.get("then") or {}).get("pages"), 2, f"talks.{pid}[{i}].replies[{j}].then.pages")
    for path, sc in _scripts(pack):
        lim = 1 if path.startswith("things[") and any(w in things[int(path[7:path.index("]")])]["id"] for w in SIGN_WORDS) else 2
        for q, cmd in _walk_commands(sc, path):
            check(cmd.get("say"), lim, f"{q}.say")
    return out


def dumps(obj):
    return json.dumps(obj, indent=1, ensure_ascii=False) + "\n"


def context_for(src, maps, flags_registry, root=ROOT, books=None, new_people=()):
    """What a pack may name, from the game folder (sources.Sources) and the sheet's new people."""
    mons = src.monsters()
    covers = src.covers()
    people = src.people() + [p for p in new_people if p not in src.people()]    # the sheet's new people
    items = src.item_ids()
    vocab, _ = load_vocab(root)
    backdrops = (load_json(os.path.join(root, "game-v2", "data", "backdrops.json"), {}) or {}).get("biomes")
    ctx = Context(people, items, covers, mons, maps, flags_registry, src.quest_lengths(), vocab,
                   [b["id"] for b in (books or {}).get("list", [])], backdrops)
    shops = load_json(os.path.join(root, "game-v2", "data", "shops.json"), {}) or {}
    ctx.shops = {k for k, v in shops.items() if isinstance(v, dict)} if shops else None
    vistas = load_json(os.path.join(root, "game-v2", "data", "vistas.json"), {}) or {}   # card V2VS, 30 Nov
    ctx.vistas = set((vistas.get("vistas") or {}).keys()) if vistas else None   # {"shops": 1, "<id>": {...}}
    ctx.quests = set(src.quests)
    return ctx


def emit(c, sh, chapter, src, maps, flags_registry, script, root=ROOT):
    """The pack, the chapter's new items (A5), and the report's parts: {errors, warnings, gaps, fit, ...}."""
    em = Emitter(c, sh, chapter, src, maps, flags_registry, root)
    pack, items = em.emit()
    books = em.books_file()
    ctx = context_for(src, maps, flags_registry, root, books, getattr(c, "new_people", {}))
    v_err, v_warn = validate(pack, ctx, items)
    q_err = quote_check(pack, items, script, [t for _, t in em.new], books)
    return pack, items, {
        "errors": em.errors + v_err + q_err + page_limit_check(pack),
        "warnings": em.warnings + v_warn,
        "fit": em.fit + fit_check(pack, src, c.k),
        "gaps": em.gaps, "became": em.scenes_done, "new": em.new,
        "strings": len(player_strings(pack, items, books)), "maps": maps, "books": books}


def report(chapter, pack, items, res, compiler, vocab_src, root=ROOT):
    L = [f"# Engine emit of chapter {chapter}", "",
         f"- Sheet: `story/sheets/{chapter}.json` (sheet {compiler.sh.get('sheet')}); script: `{compiler.sh['script']}`",
         f"- Game folder (the cast, items, monsters, covers; the packs listed): `{compiler.src.content}`; quests: "
         f"`story/quests.json` ({len(compiler.src.quests)} declared)",
         f"- Vocabulary: {vocab_src}",
         f"- Map exports: " + "; ".join(f"{k}: {v['source']}" for k, v in sorted(res["maps"].items())),
         f"- Outputs: `{chapter}.json` (the pack, A4), `items.{chapter}.json` (the chapter's new items, A5)"
         + (f", `{os.path.relpath(res['books_path'], root)}` (the books, {len(res['books']['list'])})"
            if res.get("books_path") else ""), ""]
    ok = not res["errors"]
    counts = {k: len(v) for k, v in pack.items() if isinstance(v, (list, dict)) and k not in ("from",)}
    nb = len((res.get("books") or {}).get("list") or [])
    L.append(f"**Result: {'emitted' if ok else 'FAILED'}.** " + ", ".join(f"{k} {n}" for k, n in counts.items())
             + (f"; books {nb}, chapters {sum(len(b['chapters']) for b in res['books']['list'])}" if nb else "")
             + f"; {res['strings']} player strings, every one a quote (of the script or "
             + (", ".join(getattr(compiler.script, "sources", [])) or "no other text") + ") or declared new.")

    def section(title, lines):
        L.extend(["", f"## {title}", ""])
        L.extend(lines if lines else ["(none)"])

    section("Errors", [f"- {e}" for e in res["errors"]])
    section("What each scene became", [f"- **Scene {s}**: " + "; ".join(dict.fromkeys(w)) for s, w in
                                       sorted(res["became"].items(), key=lambda x: (x[0] is None, x[0] or 0))])
    section("Assumed (staging until sheet 3; check each)", [f"- {a}" for a in ASSUMED])
    section("Kept saves (the lost-id check)", [f"- {x}" for x in res.get("saves") or []])
    section("Gaps", [f"- {g}" for g in res["gaps"]])
    section("Warnings", [f"- {w}" for w in res["warnings"]])
    section("By the old game's box (warnings only: the engine's box is wider; design compiler-any-game, RD4)",
            [f"- {w}" for w in res.get("fit") or []])
    section("New text (for the author)", [f"- {p}: \"{t}\"" for p, t in res["new"]])
    return "\n".join(L) + "\n"
