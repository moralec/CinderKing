# Appendix A: the data formats

Part of `DESIGN.md` (engine v2, draft 2, 27 Nov 2026). Every format is a sketch with a Prologue example. The exact schema files
(`game-v2/schema/*.json`, written in job T-00) are made from these and are what the data checker enforces.

Conventions used in every file:

- **A version number** as the first key of our own files (`"pack": 1`, `"save": 2`). Map files are in Tiled's format and carry
  Tiled's `"version"`; the data checker pins it to `"1.10"`.
- **Ids** are lower-case words joined by hyphens (`elder-maren`, `lost-things`). An id is never renamed or reused.
- **A place** is written `map#name`, where the name is a spot or a door of that map (`rowan-house#bed`, `rowan-house#door`). A door's
  name means the cell in front of it (its `out` cell), facing away from the door. Raw coordinates live only in map files.
- **`when`** is one condition or a list of conditions that must all be true (`DESIGN.md` section 5.1). No `when` means always.
- **A page** is a string (the speaker's words) or `{"text": "..."}` (narration: no name, no face).
- **First match wins.** Wherever a list of entries carries `when`, the first entry that is true is used. The compiler writes later
  scenes first, so the newest story state wins (`docs/designs/script-compiler/DESIGN.md`, decision D4: how one person's talks from
  several scenes are ordered).

## A1. The manifest: `data/game.json`

What the loader reads first. It lists every other file, so nothing is found by guessing names.

```json
{"game": 1, "title": "The Cinder King", "save": 2,
 "start": {"at": "brindlemere#rowan", "facing": "down", "home": "rowan-house#bedside", "gold": 15},
 "files": {"cast": "data/cast.json", "items": "data/items.json", "shops": "data/shops.json", "texts": "data/texts.json",
           "layouts": "data/layouts.json", "audio": "data/audio.json", "overlays": "data/overlays.json",
           "covers": "data/covers.json", "backdrops": "data/backdrops.json", "battle": "data/battle.json",
           "defeat": "data/defeat.json",
           "srd": {"rules": "data/srd/rules.json", "items": "data/srd/items.json", "monsters": "data/srd/monsters.json"}},
 "maps": ["brindlemere", "rowan-house", "brass-kettle", "kettle-cellar", "fenn-store"],
 "packs": [{"chapter": "P", "file": "data/story/P.json"}]}
```

`start.home` is where Rowan wakes after a lost fight. The three `data/srd/` files, `battle.json`, `defeat.json`, `backdrops.json` and
`covers.json` keep the shapes they have in the current build.

## A2. A map: `data/maps/<id>.tmj`

A file in the **Tiled map format**, used only as a container (`DESIGN.md` section 0). Written by the map machine's exporter, for
outdoor areas and rooms alike. Rowan's house (run `art/machine/out/rowan-house/r03`, 14 x 11 tiles):

```json
{"type": "map", "version": "1.10", "tiledversion": "1.10.2", "orientation": "orthogonal", "renderorder": "right-down",
 "width": 14, "height": 11, "tilewidth": 16, "tileheight": 16, "infinite": false,
 "properties": [{"name": "id", "type": "string", "value": "rowan-house"}, {"name": "name", "type": "string", "value": "Your house"},
                {"name": "made", "type": "string", "value": "art/machine/out/rowan-house/r03"}],
 "tilesets": [{"firstgid": 1, "name": "walk", "image": "walk.png", "imagewidth": 64, "imageheight": 16,
               "tilewidth": 16, "tileheight": 16, "tilecount": 4, "columns": 4}],
 "layers": [
  {"type": "imagelayer", "name": "ground", "image": "rowan-house.png"},
  {"type": "tilelayer", "name": "walk", "width": 14, "height": 11, "visible": false, "data": [2, 2, 2, 2, "... 154 numbers"]},
  {"type": "objectgroup", "name": "places", "objects": [
    {"name": "door", "type": "door", "x": 96, "y": 160, "width": 16, "height": 16,
     "properties": [{"name": "to", "type": "string", "value": "brindlemere#rowan"}, {"name": "out", "type": "string", "value": "6,9"}]},
    {"name": "bed", "type": "spot", "x": 32, "y": 32, "point": true},
    {"name": "bedside", "type": "spot", "x": 48, "y": 32, "point": true},
    {"name": "chest", "type": "spot", "x": 32, "y": 64, "point": true},
    {"name": "hearth", "type": "spot", "x": 160, "y": 16, "point": true},
    {"name": "bookshelf", "type": "spot", "x": 192, "y": 16, "point": true}]}]}
```

| Part | Meaning |
|---|---|
| image layer `ground` | **the painted picture, whole**: the machine's `result.png`, exactly the map's size in pixels. Never cut into tiles |
| image layer `over` | the machine's `over.png`: what is drawn over people (roofs, tree tops). A room may have none |
| tile layer `walk` | the walk grid, one number a cell: 1 walk, 2 solid, 3 water (solid; kept apart for looks and later fishing), 4 door. Data only, never drawn. The four-tile `walk.png` exists so the Tiled editor can show the grid in colour; the game does not load it |
| object `door` | a door cell. `out`: the cell where Rowan stands when he arrives through it. `to`: `map#name`, where it leads; a door with **no `to`** is a house with no room yet and must have a line in the pack (A4.6). `dir` (optional): the one arrow key that enters it (`up` for the cellar stairs, so pressing down past them never goes in) |
| object `exit` | cells on the map's edge. Where it leads, and whether it is closed, is the pack's (`gates`) |
| object `block` | cells that are solid while a gate that names the block is closed (the drawn gate on the east road, r04's "gate blocking cells") |
| object `zone` | a named rectangle (the wheat fields); several objects may share a name. Used by encounters |
| object `spot` | a named cell. Story data refers to places only by these names |
| object `counter` | cells of a bar or counter (amendment of 27 Nov, below); several objects may share a name (the exporter names them all `counters`, one per row run). The cells stay solid in the walk layer |
| map properties | `id`, `name`, `made` (the machine run it came from) |

**Amendment, 27 Nov (talking across a counter).** The author, on the painted rooms: "we need to make sure that the bars themselves
is something you can activate to talk to the characters". A room's places file lists `counters` (cells, from `art/machine/mark_room.py`);
`tools/maps/export_tmj.py` writes them as `counter` objects (rectangles, one per row run, all named `counters`; each cell must be solid,
2, in the walk layer). `core/tiled.js` reads them into `map.counters` ([{x, y}]) and `counterAt(map, x, y)`; the walk numbers stay 1 to
4, so nothing that reads the walk layer changes, and an older reader is told about the new type by name ("unknown type \"counter\"").
In `systems/walk.js`, A with nothing on the faced cell, when that cell is a counter cell: the person on the counter's far side (the
next cell in the same direction, or the one after when the counter is two cells deep) is talked to exactly as if Rowan faced them. A
thing on the counter cell still takes A first. Tests: `test/review/r41-counter-talk.mjs` (Node), `r42-counter-talk-real.mjs` (the real
game: Pella at the Kettle's bar, Mabel at Fenn's counter).

Object positions are in pixels, as Tiled writes them; our reader divides by the tile size. **Memory:** a picture of 1024x704 is about
3 MB once loaded, so Brindlemere costs about 6 MB with its over picture; only the current map is loaded. A picture is split into
pieces only for a map larger than 2048 px on a side. The spot coordinates above are illustrations, not measured.

## A3. The cast: `data/cast.json`

Who exists and what they look like. Not what they say and not where they stand: that is the chapter's.

```json
{"cast": 1, "frame": {"w": 48, "h": 48, "count": 10},
 "hero": {"id": "rowan", "name": "Rowan", "portrait": "assets/portraits/rowan",
   "sheets": {"rowan-0": "assets/people/rowan-0.png", "rowan-1": "assets/people/rowan-1.png", "...": "... to rowan-7"},
   "outfits": {"armor": {"none": 0, "light": 1, "medium": 2, "heavy": 3}, "shield": 4},
   "poses": {"sit": "assets/people/rowan-sit.png"}, "battle": {"sheet": "rowan", "scale": 2}},
 "people": {
  "orwyn": {"name": "Orwyn", "title": "warden of the pond", "sheet": "assets/people/orwyn.png",
            "portrait": "assets/portraits/orwyn", "moods": ["calm", "happy", "worried"]},
  "pella-thrushcombe": {"name": "Pella Thrushcombe", "short": "Pella", "sheet": "assets/people/pella-thrushcombe.png",
            "portrait": "assets/portraits/pella-thrushcombe", "moods": ["calm", "happy", "worried"]}}}
```

- **Rowan's outfit** is worked out from what he wears: the number for his armour's weight, plus 4 with a shield, gives `rowan-0` to
  `rowan-7` (the eight sheets of the current build's `Outfit.frame()`).
- **Poses** are single pictures named here; a `pose` in a script that is not listed fails the data checker.
- The order of the ten frames in a sheet is copied from the note in the current build's `data/people.json` when this file is first
  written. A portrait path plus `-<mood>.png` is the file (64x64).

## A4. A chapter pack: `data/story/<chapter>.json`

Written whole by the script compiler (`tools/story/emit_engine.py`). Never edited by hand.

```json
{"pack": 1, "chapter": "P", "title": "A Small Place",
 "from": {"sheet": "story/sheets/P.json", "script": "story/PROLOGUE-SCRIPT.md", "vocab": 1},
 "flags": ["chest-opened", "storm-night", "morning", "hollis-tale"],
 "start": [{"quest": "lost-things", "to": "on"}, {"cover": "prologue"}],
 "places": [], "talks": {}, "things": [], "scenes": {}, "triggers": [],
 "quests": {}, "journal": [], "gates": [], "locks": [], "doors": {}, "lights": [], "encounters": [], "texts": {}}
```

`start` is the script run at New game, under black, before Rowan appears.

### A4.1 `places`: who stands where

```json
"places": [
 {"who": "orwyn", "when": ["storm-night", "not:morning"], "at": null},
 {"who": "orwyn", "at": "brindlemere#pond-bench", "facing": "down"},
 {"who": "elder-maren", "at": "brindlemere#maren-door", "facing": "down"},
 {"who": "pella-thrushcombe", "at": "brass-kettle#bar", "facing": "down"},
 {"who": "mabel-fenn", "at": "fenn-store#counter", "facing": "down"}]
```

For each person the first true entry is used; `at: null` means not on any map. A `place` command in a script overrides it until the
script ends. (In the storm scene Orwyn is put at the gate by the scene itself; afterwards he is off the map until morning.)

### A4.2 `talks`: what people say

`talks.<person>` is a list of talks (the example in `DESIGN.md` section 4.3). Each talk: `when`, `greet` (pages), `mood`, `replies`,
`do` (a script run after the greeting when there are no replies). Each reply: `say`, `when`, `mood`, `pages`, `leave` (true ends the
talk), `do` (a script run after the pages). **A talk with no `replies` and more than one `greet` page is plain lines**: one page a
press, in turn (`"turn": true`):

```json
"talks": {"elder-maren": [
  {"when": "done:lost-things", "greet": ["Your father's key? Well. Well, well."]},
  {"when": "stage:lost-things:1-3", "turn": true, "greet": ["Brindlemere has stood by its pond for three hundred years.",
     "Something big and round went rolling past my door in the night. Down towards the water, I think."]},
  {"turn": true, "greet": ["Brindlemere has stood by its pond for three hundred years.", "Orwyn was looking for you, Rowan. Down by the water."]}]}
```

A quest hand-over is a talk like any other. Orwyn starting his mission (Scene 1), listed before his other talks:

```json
{"when": "stage:lost-things:0",
 "greet": ["Rowan, lad. Good, you're up.",
   "I had a bad night of it. The wind took my things clean across the village: my old oak shield, a moonpetal draught, and a little brass key.",
   "The key matters most. It was your father's. He left it with me, for the day you were ready.",
   "Fetch me all three, and we'll see if that day is today."],
 "do": [{"quest": "lost-things", "to": "advance"}]}
```

### A4.3 `things`: objects Rowan can use

```json
{"id": "oak-shield", "at": "brindlemere#reeds", "sprite": "ui:shield", "show": ["stage:lost-things:0-3", "not:used:oak-shield"],
 "says": [
  {"when": "stage:lost-things:1-3", "once": true, "pages": [{"text": "Orwyn's oak shield, half in the reeds."}],
   "do": [{"quest": "lost-things", "to": "advance"}, {"note": "I found the shield.", "quest": "lost-things"},
          {"if": "stage:lost-things:2", "do": [{"say": [{"text": "Two more to find."}]}]},
          {"if": "stage:lost-things:3", "do": [{"say": [{"text": "One more to find."}]}]},
          {"if": "stage:lost-things:4", "do": [{"say": [{"text": "That is all three."}]}]}]},
  {"when": "stage:lost-things:0", "pages": [{"text": "Someone's things. Orwyn will know whose."}]}]}
```

| Key | Meaning |
|---|---|
| `at` | a place. The object answers when Rowan faces that cell and presses A |
| `sprite`, `show` | an optional picture on the map, and when it is shown. Objects that are part of the room's picture (the bed, the chest) have neither |
| `solid` | whether the cell blocks Rowan (default true: he presses it from the side) |
| `says` | entries with `when`, `pages`, `choice`, `do`; `once: true` marks the entry used after it runs (`used:<id>`) and it never answers again |
| `choice` | a list of replies (`say`, `when`, `do`), optionally `ask` (a page shown above them) |

The bed, with the author's line used in Scenes 5 and 6:

```json
{"id": "bed", "at": "rowan-house#bed", "says": [
  {"when": ["storm-night", "not:morning"], "pages": [{"text": "Go to sleep?"}],
   "choice": [{"say": "Yes", "do": [{"run": "p6-night"}]}, {"say": "Not yet"}]}]}
```

The bookshelf is data only: `{"open": "book", "with": {"shelf": ["<book id>", ...]}}` (no choice box: the reader's shelf page picks
the book; card V2BR, 28 Nov). A book is kept under the pack's `texts` (and listed in `data/books.json` `list`), written by the story compiler from the sheet:

```json
"book-aldermoor": {"title": "A Child's History of Aldermoor", "blurb": "A small schoolbook with a cracked spine.",
 "chapters": [{"title": "The Star That Fell", "paras": ["Long ago, ...", "..."], "pic": {"src": "assets/books/star-that-fell.png", "w": 129, "h": 180}}]}
```

A chapter is `{title, paras, pic?}`: `paras` is a list of paragraphs (the sheet may give one `text` instead; the compiler makes it
`paras`); when any chapter of a book has a picture, every chapter has one (`tools/story/emit_engine.py` `book_pic`, the prints in
`game-v2/dev/book-pics/` copied to `assets/books/`).

### A4.4 `scenes` and `triggers`

`scenes.<id>` is a script: a list of commands (`DESIGN.md` section 5.2). Each command is an object whose first key is its word.

| Command | Fields |
|---|---|
| `{"say": [pages], "who": "<person>", "mood": "calm"}` | `who` must be in the cast; without `who` the pages are narration |
| `{"choice": [{"say", "when", "do"}], "ask": "..."}` | |
| `{"hint": "It fits. Almost.", "ms": 2000}` | |
| `{"set-flag": "<flag>"}` | the flag must be in the pack's `flags` and in `story/flags.json` |
| `{"quest": "<id>", "to": "on" \| "advance" \| "done"}` | |
| `{"note": "I found the shield.", "quest": "<id>"}` | |
| `{"give": ["<item>", ...], "gold": 0, "xp": 0, "line": "Rowan received ..."}` / `{"take": [...], "gold": 0}` | `line` replaces the standard received line (a template of `data/texts.json`) |
| `{"heal": "full"}` | or a number |
| `{"if": <when>, "do": [...], "else": [...]}` | |
| `{"fade": "out" \| "in", "ms": 600}` | |
| `{"wait": 1200}` | milliseconds, by the clock |
| `{"overlay": "night"}` / `{"overlay": null}` | an id of `data/overlays.json`; holds until the script ends or `null` |
| `{"place": "<who>", "at": "map#name" \| null, "facing": "up", "pose": "sit"}` | `rowan` is the hero; `at: null` takes a person off the map; `pose` must be in the cast |
| `{"move": "<who>", "to": "map#name"}` or `"path": ["up", "up", "left"]` | waits until the walk ends |
| `{"face": "<who>", "dir": "up"}` | |
| `{"travel": "map#name", "facing": "up"}` | Rowan to another map, with the usual short fade |
| `{"sound": "<id>"}`, `{"loop": "<id>" \| null}` | ids of `data/audio.json` |
| `{"cover": "<id>"}` | an id of `data/covers.json` |
| `{"open": "shop" \| "book", "with": {...}}` | waits until the page closes: `{"shop": "<shop id>"}`, `{"shelf": ["<book id>", ...]}` (the shelf page, then the book) or `{"text": "<book id>"}` (one book) |
| `{"battle": "<monster>", "as": "the Ham Thief", "boss": true, "backdrop": "cellar", "win": [...], "lose": [...]}` | `backdrop`: a biome of `data/backdrops.json` |
| `{"run": "<scene>"}` | |

```json
"triggers": [
 {"id": "p5-storm", "on": "enter", "map": "brindlemere", "from": "rowan-house", "when": ["chest-opened", "not:storm-night"],
  "once": true, "run": "p5-storm"},
 {"id": "p4-fits", "on": "wear", "items": ["rapier", "leather-armor", "shield"], "once": true, "do": [{"hint": "It fits. Almost."}]}]
```

| Trigger key | Meaning |
|---|---|
| `id` | required; a `once` trigger is remembered as `used:<id>` in the save |
| `on` | `enter` (with `map`, and optionally `from`: the map he came from) or `wear` (with `items`: any of these) |
| `when` | a condition, as everywhere |
| `once` | fires one time only |
| `run` or `do` | a scene id, or a script written in place |

**Timing.** An `enter` trigger's script starts while the screen is still black after the map change; the screen fades in when the
script reaches `{"fade": "in"}` or ends. A `wear` trigger waits until Rowan is back on the map. Triggers never interrupt a script.

### A4.5 `quests` and `journal`

```json
"quests": {
 "lost-things": {"name": "Lost Things", "kind": "side", "chapter": "P", "giver": "orwyn"},
 "the-restless-crypt": {"name": "The Restless Crypt", "kind": "main", "chapter": 1, "giver": "elder-maren"}},
"journal": [
 {"when": "morning", "text": "I heard a bell in the night, from Thornwood. Orwyn said we would go fishing this morning."},
 {"when": "storm-night", "text": "A storm. Orwyn sent me home to get some rest. We are going fishing in the morning."},
 {"when": "chest-opened", "text": "My father's gear was in the chest, and a note: \"For the road. Come home when you can.\" I should show Orwyn."},
 {"when": "stage:lost-things:4", "quest": "lost-things", "text": "I have all three of Orwyn's things. He is waiting by the pond."},
 {"when": "stage:lost-things:1-3", "quest": "lost-things", "text": "The wind scattered three of Orwyn's things across the village: his oak shield, a moonpetal draught and a little brass key. The key was my father's."}]
```

**The journal page** shows, for the chapter, the first entry that is true ("where Rowan is now", card CK-80). **A quest's page** shows
the first true entry carrying that quest, and under it the quest's **notes** in the order they were added by `note` commands: found
in the order shield, key, draught, the page reads "I found the shield. I found the key. I found the draught." A quest's stages: off;
on at 0; one higher with each `advance`; done (`DESIGN.md` section 5.1). A reward is a `give` in the script that ends the quest.

### A4.6 `gates`, `locks`, `doors`, `lights`, `encounters`

```json
"gates": [
 {"map": "brindlemere", "exit": "east", "to": "thornwood#west", "block": "east-gate", "until": "chapter-1",
  "line": "Hmm... the Thornwood road. Brother Tobin's graveyard is in there, and the old crypt. Not a place to wander on my own."},
 {"map": "brindlemere", "exit": "north", "until": "chapter-2",
  "line": "The north road. Father took this way, two winters ago. Days of walking, and I've nothing packed."}],
"locks": [
 {"door": "rowan-house#door", "when": ["storm-night", "not:morning"],
  "line": "Listen to it out there. Orwyn's right: no one's going anywhere tonight."}],
"doors": {"*": {"line": {"new": "Nobody home."}}},
"lights": [
 {"map": "brindlemere", "when": ["storm-night", "not:morning"], "overlay": "storm"},
 {"map": "rowan-house", "when": ["storm-night", "not:morning"], "overlay": "storm-indoor"}],
"encounters": [
 {"map": "brindlemere", "zone": "wheat", "when": "armed", "rate": 0.11, "foes": ["rat"]}]
```

- **A gate** is closed until its condition. While closed, its exit turns Rowan back with the line, and the cells of its `block` (if it
  names one) are solid, so the drawn gate stops him where it stands. When open, the exit leads to `to`. An exit with no gate must
  have a `to` somewhere; the checker says so. An exit may have more than one gate (card V2GT, 28 Nov): the first **closed** one
  answers, an open one lets the next speak. The Prologue's east road: until `chapter-1` Rowan's line (with `to` and the drawn gate),
  then, with no `block`, until `chapter-2` the honest end ("The road to Thornwood: Chapter 1. ..."), because Thornwood is not made yet.
- **A lock** is closed while its condition is true.
- **`doors`** gives the line for doors that lead nowhere yet: `"*"` for all of them, or one by its `map#door` name. The line shown is
  new text, not in the script, so it is listed for the author (open question 11); the one above is a stand-in.
- **`lights`**: the first true entry for a map is its light; no entry means none. Light is worked out, never saved.
- **`rate`** is the chance of a fight on each step in the zone (the sheet says "about one in 8 to 10 steps"). The foe list is an
  illustration; the Prologue's is decided on its Encounters piece. An encounter, and a `battle` command, may name the fight's
  `backdrop` (a biome of `data/backdrops.json`; card V2BL: the wheat field's rats `town`, the Ham Thief `cellar`); none gives the
  default.

## A5. Items, shops, the engine's own words

`data/items.json` holds the story's items (today in `data/world.json` `quest_items`); the SRD's weapons, armour and potions stay in
`data/srd/items.json`. The engine reads both as one table.

```json
{"items": 1, "list": [
 {"id": "fathers-note", "name": "Father's Note", "kind": "note", "icon": "ui:note",
  "desc": "A folded note in my father's hand.", "read": "For the road. Come home when you can. - D."},
 {"id": "brass-key", "name": "Brass Key", "kind": "key", "icon": "ui:key", "desc": "..."}]}
```

```json
// data/shops.json
{"shops": 1, "fenn-store": {"keeper": "mabel-fenn", "wares": ["rope", "rations", "dagger", "potion-of-healing"]}}

// data/texts.json: every word the engine itself says
{"texts": 1, "received": "Rowan received {items}.", "quest_added": "Quest added: {name}", "level_up": "Rowan is now level {level}.",
 "menu": {"items": "Items", "gear": "Gear", "journal": "Journal", "save": "Save"}, "saved": "Game saved.",
 "shop": {"ask": "Buy {name} for {price} gp?", "poor": "Not enough gold."}, "credits": ["..."]}
```

(The `//` lines are labels for this document; JSON files have no comments.) An inn's paid bed is not a shop: it is a reply in the innkeeper's talk with `{"if": "gold:5", "do": [{"take": [], "gold": 5},
{"heal": "full"}], "else": [...]}`. The ware list and the wordings are
illustrations: the real ones are copied from the current build's data and screens in job T-30, and any wording that is new is listed
for the author.

## A6. The layout numbers: `data/layouts.json`

One file of positions and sizes, read off the approved pictures (`DESIGN.md` section 9.5). Pages are plain code files that draw their
parts at these numbers; there is no layout language. A rectangle is `[x, y, w, h]`, a point `[x, y]`, on the 320x240 screen.

```json
{"layouts": 1,
 "hud": {"hp": {"icon": [4, 4], "bar": [14, 5, 48, 5]}, "level": {"icon": [4, 14], "text": [14, 14], "bar": [26, 15, 36, 5]},
         "place": {"right": 4, "y": 4}, "gold": {"right": 4, "y": 14}},
 "talk": {"box": {"x": 4, "w": 312, "bottom": 236, "top_min": 4}, "face": [10, 6, 64, 64], "text_x": 82, "wide_x": 12,
          "measure": {"cols_beside": 28, "cols_wide": 37, "rows_beside": 6, "row": 11, "reply": 14, "replies_max": 4, "reply_cols": 36}},
 "menu": {"panel": [216, 8, 96, 120], "list": [224, 16, 80, 104], "entries": ["items", "gear", "sheet", "journal", "save"]},
 "sheet": {"panel": [8, 8, 304, 224], "portrait": [16, 16], "name": [88, 16], "rows": [88, 32, 216, 120], "gold": {"right": 16, "y": 212}},
 "battle": {"backdrop": [0, 0, 320, 120], "hero": [56, 72], "foe": [208, 40], "menu": [8, 168, 96, 64], "log": [112, 168, 200, 64]}}
```

`book` (card V2BR, 28 Nov) is the approved open-book mock-up (`game-v2/dev/book-mock.js`) as numbers: `colours` (the inks), `covers`
(each book's `[cover, dark]`), `shelf` and `icon` (the shelf page), the open book (`cover`, `pages`, `page_y`, `page_h`, `text_y`,
`rows`, `gap`, `foot_y`, `margin`, `cols`, `cap_cols`, `indent`, `cap_scale`, `shade_w`, `edges`, `spine`, `title_y`, `ornament`,
`ornament_dy`, `pic`, `hint`) and the page turn (`turn_ms`, `turn_w`, `shadow_alpha`); `texts.book` holds its words. `core/bookpages.js`
and `pages/reader.js` read it; the reader's tests compare its screens with the mock-up's at every pixel. `battle.shadows` (card
V2BL) are the two shadows of the approved battle picture: `{ink, alpha, hero: {y, rows: [[x, w], ...]}, foe: {...}}`, one rect a row.

`talk.measure` is what `tools/story/fit.py` and `core/textfit.js` both read. **Every number above is a placeholder** until it is read
off its picture.

## A7. A save

```json
{"save": 2, "saved": "2026-12-03T19:20:11Z", "playtime": 1840,
 "at": {"map": "rowan-house", "x": 5, "y": 2, "facing": "down"},
 "hero": {"level": 1, "xp": 25, "hp": 11, "stats": {"str": 10, "dex": 16, "con": 14, "int": 10, "wis": 13, "cha": 8},
          "worn": {"weapon": "rapier", "armor": "leather-armor", "shield": "shield"}},
 "bag": {"healing-draught": 1, "moonpetal-draught": 1, "fathers-note": 1}, "gold": 15,
 "flags": ["chest-opened", "storm-night"],
 "quests": {"lost-things": {"stage": 4, "done": true}},
 "notes": {"lost-things": ["I found the shield.", "I found the key.", "I found the draught."]},
 "used": ["oak-shield", "moonpetal-bottle", "brass-key-nest", "p4-fits", "p5-storm"],
 "seen": {"covers": ["prologue"], "lines": {"elder-maren": 1}},
 "rng": 123456789}
```

The hero's numbers are an illustration. Derived numbers (AC, attack, max HP), the light, and who stands where are not saved.

## A8. Small files

```json
// data/audio.json
{"audio": 1, "sounds": {"thunder": "assets/sfx/thunder.ogg", "bell": "assets/sfx/bell.ogg", "door": "assets/sfx/door.ogg"},
 "loops": {"rain": "assets/sfx/rain.ogg", "birdsong": "assets/sfx/birdsong.ogg"}}

// data/overlays.json
{"overlays": 1,
 "storm":        {"tint": "#28324a", "alpha": 0.45, "rain": {"drops": 60, "angle": 20}, "flash": {"every": [3000, 6000], "ms": 90, "sound": "thunder"}},
 "storm-indoor": {"tint": "#28324a", "alpha": 0.25, "flash": {"every": [4000, 8000], "ms": 90, "sound": "thunder"}, "loop": "rain"},
 "night":        {"tint": "#101a40", "alpha": 0.6}}

// data/covers.json: the current build's shape, kept; the picture is 256x192, drawn framed in the middle of the screen
{"covers": [{"id": "prologue", "label": "PROLOGUE", "title": "A Small Place", "line": "Every road begins at home.",
   "image": "assets/covers/prologue.png", "chronicle": ["...", "..."]}]}
```

Tints and timings are placeholders until the storm is mocked up (card CK-150).

## A9. The vocabulary file: `src/core/vocab.json`

The one list both the engine and the compiler read.

```json
{"vocab": 1,
 "conditions": ["flag", "done", "active", "stage", "chapter", "not", "has", "used", "armed", "gold"],
 "commands": ["say", "choice", "hint", "set-flag", "quest", "note", "give", "take", "heal", "if", "fade", "wait", "overlay",
              "place", "move", "face", "travel", "sound", "loop", "cover", "open", "battle", "run"],
 "triggers": ["enter", "wear"],
 "objects": ["door", "exit", "block", "zone", "spot"],
 "pages": ["shop", "book"]}
```

## A10. The hook: `window.__game`

Kept from the current build because the suite uses them (`tests/`): `player` (`x`, `y`, `map`, `facing`), `party`, `inventory`,
`gold`, `battle` (`active`, `log`, `lastRoll`, `result`), `menuOpen`, `menuOptions`, `dialogueOpen`, `lastMessage`, `shop`, `won`,
`quests`, `npcs`, `maps`, `landmarks`, `doors`, `chests`, `blocked(x, y)`, `credits`, and `actions`: `move`, `pressA`, `pressB`,
`pressStart`, `travel`, `addItem`, `addGold`, `grantXp`, `forceBattle`, `startBattle`, `winBattle`, `setEncounters`, `equip`, `save`,
`load`.

New in v2, so the harness never reaches inside the game (job T-01):

| Name | What |
|---|---|
| `ready` | true once content is loaded and the first screen is drawn |
| `idle` | true when the game waits for a key and nothing is moving |
| `mode` | the name of the top mode (`walk`, `script`, `page:items`, `battle`, `title`) |
| `screen` | `{w, h, scale}` |
| `drawn()` | every text on the screen now: `{text, rows, x, y, w, h, layer}`; and every picture part: `{kind, id, x, y, w, h, layer}` |
| `start`, `places`, `flags` | the manifest's start; who stands where now; the set flags (all read only) |
| `actions.setFlag`, `actions.setQuest`, `actions.forceDefeat` | set-ups for tests (never the thing a test passes on) |

`world.zones` and `quests.main[i]` belong to the old data layout; the tests that read them are re-pointed in job T-01.
