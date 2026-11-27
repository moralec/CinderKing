# Engine v2: our own lean engine, a few general systems, everything else data

Draft 2, 27 Nov 2026, for the author's approval. Written by Fable (the Claude model the game agent runs on). Draft 1 was reviewed by a
reader who was not in the sessions (`review-1.md`, 45 findings); every finding is answered in `resolution-1.md` and in this draft. The
design record is `docs/design-records/engine-v2.md` (status in-review). Nothing in this draft is built. Only files in
`docs/designs/engine-v2/` were written.

The author, 27 Nov:

> "If images are gonna be there, locations are just coordinates, all conversations are the same just with different content and image -
> shouldn't the architecture just be a single rendering engine that pulls whatever it needs?"

> "how did developers like Pokémon or Zelda manage to have so many stories and maps with little code? I don't mind continue to run some
> things locally but I think we are not taking the easiest / leanest approach."

> "I don't want to build this on an existing software. I want our own engine."

> "if it's 5,300 lines in 30 files ... If fable did the plan for each file we could do this locally? With a run of deepseek to review
> all?" and then: "Yes let's do this"

Appendices, in this folder: `APPENDIX-A-SCHEMAS.md` (every data format, with Prologue examples), `APPENDIX-B-PACKAGES.md` (the jobs
in order), `APPENDIX-C-PROLOGUE.md` (the Prologue scene by scene as data), `APPENDIX-D-FILES.md` (one spec page per engine file).

## 0. The leanest path

**How Pokémon and Zelda did it.** Those games are a small fixed engine and a great deal of data. The engine knows four things: how to
draw a map from a grid, how to walk on it, how to show a message box, and how to run an **event script**. Everything else is data made
with tools. Each map is a file: the grid, plus a list of objects on it (people, signs, doors), each with a position and the name of a
script. Each script is a short list of commands from a fixed set: show a message, offer a choice, walk a person along a path, set a
flag, check a flag, give an item, warp, fade, play a sound. A new town is a new map file and new scripts. Their programmers wrote the
command set once; their designers wrote thousands of scripts.

**The plan is exactly that, as our own engine:**

1. **Map files with objects on them**: a painted picture, a walk grid, and doors, exits and named spots at coordinates.
2. **One small event script language**, 23 commands (section 5.2), used by every person, every object and every cutscene.
3. **Flags and quest counters**, and one short list of conditions over them (section 5.1).
4. **A few general systems** that read those files (section 4), and nothing in code that belongs to one chapter.
5. **Machines that write the data**: the script compiler writes the scripts, the map machine writes the maps, the art pipeline
   delivers pictures in fixed shapes (section 6).

What makes today's build heavy is not that it is our own. It is 151 patch files with no script language under them.

**How lean: the engine in lines.** Estimates before a line is written, now counted file by file (`APPENDIX-D-FILES.md`):

| Part | Files | Lines (estimate) | What is in it |
|---|---|---|---|
| Story core, pure: conditions, state, bag, script effects, story choices, text fitting | 6 | 840 | tested in Node, no browser |
| Rules, pure: hero, battle, shop, dice, clock | 5 | 600 | the SRD's d20 rules; the numbers are data |
| Data in and out: the Tiled map reader, content loading, saves | 3 | 500 | |
| On the map: map, people and Rowan, walking and the A button, triggers | 4 | 870 | the Pokémon core, with the next row |
| Conversation box and script runner | 2 | 420 | |
| Battle screen and defeat | 2 | 400 | |
| Pages: shared parts, HUD, menus, Items and Gear, sheet, shop, title, reader | 8 | 1,100 | positions and sizes are data; each page is a small plain file |
| Drawing layer, input, sound (the only code that names the rendering library) | 6 | 790 | the drawing layer and input are written by the cloud models (section 9) |
| Coordinator, config, test hook | 3 | 460 | |
| **Total** | **39** | **about 5,980** | today's build: 9,078 lines in 151 files, and it cannot play Scenes 4 to 7 |

Draft 1 said about 5,300 in 30. The count rose because three things became honest files of their own (the Tiled reader, the shared
text-fitting, pages as plain files instead of a layout language) and fell where the review's cuts were taken (three commands, three
trigger kinds, one condition, a second validator).

**Two decisions inside "our own engine".**

- **Maps are kept in the Tiled map format (`.tmj`), used only as a container.** It is a file format, not software we build on:
  plain JSON that our own 120-line reader parses, and nothing of Tiled ships with the game. A map is **the painted picture as one
  image layer** (exactly what the map machine makes, for example r04's `result.png`), **the over picture** (roofs and tree tops) as a
  second image layer, and data layers: the walk grid, and an object layer for doors, exits, blocks, zones and named spots. **The
  picture is never cut into reusable tiles.** Chosen over a format of our own because the data is the same either way and this way a
  free editor can open any of our maps to look at it or move a spot.
- **Phaser 3 is kept, as a rendering and sound library only.** It draws pictures and text, loads files and plays sounds, the way a
  graphics library sits under any engine; the engine (maps, scripts, state, pages, rules) is all ours, and only six files name
  Phaser. This is open question 1: if the author means no library at all, the drawing layer is written on the plain browser canvas
  instead.

**Looked at for ideas, and ruled out by the author** ("I want our own engine"): RPG Maker MZ and Godot 4. What is worth copying from
them is already above: events as lists of commands, switches and variables (our flags and counters), maps as layers plus an object
layer, and built-in weather, tint and flash commands (our `overlay`). Neither is an option in this plan.

**The one-day spike** comes before anything else and is described in section 10.

## 1. The plan in one page

1. **Our own engine in the Pokémon model** (section 0): map files with objects, one event script language, flags; about 6,000 lines
   in 39 small files. A chapter is a set of data files. A new chapter needs no new code.
2. **The systems**: the **map**, the **conversation box**, the **script runner**, **objects**, **story state**, and **pages**
   (menus, sheet, items, shop, battle). Services under them: input, save, sound, and the screen with its HUD.
3. **One mechanism does the story work: "when this is true, run this script".** A person's talk, a chest, the storm, a locked door and
   a quest hand-over are the same thing with different content. The conditions and the commands are two short, closed lists.
4. **Technology**: Phaser 3.90 as the drawing and sound library behind six files (open question 1). Plain JavaScript modules as the
   source. **One bundled file is what ships**, on the web and on the handheld, because the handheld's runtime cannot load modules
   (section 7.2). Text from a bitmap font. Saves with a version number.
5. **A clean rewrite in this repo**, in a new folder `game-v2/`, file by file. Today's build is 151 files held together by 191
   patches; its behaviour is carried over through the test suite and the data, not the code (section 8).
6. **The test suite stays the contract, after honest work on it.** Its harness cannot load a v2 build today; a job before any engine
   code fixes that. About 35 of the 45 screen tests ask their question of the old data file and are re-pointed; the old chapters'
   tests wait for their chapters; the benchmark's tests retire (section 8.1).
7. **Who writes the code** (the author's decision, section 9): Claude writes **one spec page per file** and its tests first. The
   **local model** (Qwen3.6-35B on our GPUs, through the existing card pipeline) writes each file in small steps. A **DeepSeek** run
   reviews every file against its spec and fixes small things. DeepSeek and Claude write the eight files everything depends on and
   the spike. A file that fails twice locally goes to DeepSeek.
8. **Milestones** from a one-day spike to "the author plays the whole Prologue at 320x240 on the web, then on the handheld". The
   Prologue is the only customer until then: every scene of `story/sheets/P.json` must play from data alone.

## 2. Words used here

**The builds.** Three copies of the game are named in this document:

| Name here | Where | Role |
|---|---|---|
| **the current build** (CK148C) | `~/Work/localAI/bench/coding-semi/runs/CK148C/qwen3635ba3b/work` | the newest: 151 script files, draws at 256x192. The source of behaviour, numbers and data for v2. It is not changed again. |
| **v0.7** | `game/` in this repo (commit `4c6ed06`, tag `v0.7-systems`), 73 script files | the last published game. `tests/run.mjs` runs it by default. Replaced by v2 at the cutover. |
| **CK96A** | a run folder of 26 Nov in localAI | the build that passed the Powerboat test on the PC ("Phase A", below). |

**The engine's words.**

- **Engine**: the JavaScript that runs any chapter. **Content**: the JSON and pictures it loads. The engine holds no story text.
- **System**: one part of the engine that owns one job. **Coordinator**: the one file (`main.js`) that starts the systems and connects them.
- **Mode**: who has the keys right now (walking, a script, a page, a battle, the title). One mode is on top at any moment.
- **Condition**: a short text that is true or false about the story, e.g. `done:lost-things`. **Command** (or step): one thing the
  game does, e.g. `say`, `fade`, `give`. A **script** is a list of commands.
- **Spot**: a named coordinate on a map (`bed`, `chest`, `pond-bench`), so story data never holds raw numbers.
- **Pack**: one chapter's story data in one file, written by the script compiler (`data/story/P.json`).
- **Script** (the author's): a chapter's approved text, scene by scene (`story/PROLOGUE-SCRIPT.md`). **Sheet**: the same chapter as
  structured data written by the game agent (`story/sheets/P.json`). "Sheet 2" is today's format; "sheet 3" is the format this
  design needs (Appendix C). The **script compiler** (`tools/story/`) checks a sheet against the script and writes game data.
- **Hook**: `window.__game`, the object the test suite uses to read the game and set up a state.
- **Suite**: the game's tests in `tests/` (a headless Chromium browser, real key presses). The brief for this design counted about
  125 tests; 83 ids are written out in the six files and the rest are made from the data, one per chapter, boss and quest.
- **Tiled**: a free map editor; `.tmj` is its JSON file format.

**People and machines.**

- **The author**: Carlos, who approves story, looks and decisions. **The game agent**: Claude, who plans, writes specs and tests,
  reviews and verifies. **Fable**: the Claude model that wrote this plan.
- **The local model**: Qwen3.6-35B on the Mac Pro's GPUs, run by localAI's runner. **The card pipeline**: how it is given work today:
  a **card** is one change, made of numbered **steps**; each step is a page of exact instructions with one test; the runner feeds
  the steps one at a time and a step lands only if its test passes (`sprints/cards/`, `sprints/queue.json`). The **card machine** is
  the planned tool that writes those step pages.
- **DeepSeek**: the cloud model `opencode/deepseek-v4-pro`, run through the `opencode` command line tool.
- **The map machine** (`art/machine/`): turns a painting and a plan into a pixel map; a **run** is one output folder, e.g. **r04** =
  `art/machine/out/brindlemere/r04/`. The **size rule**: everything is sized relative to Rowan (he is 37 px tall; house doors 12x24).
- **The board**: the author's page of work (`board/`). Its columns are worked out from events: **My work** (the game agent is on
  it), **Built** (done, with evidence), and others (`board/RULES.md`). A **piece** is a fixed heading on it, e.g. "Game systems / Battle".

**The platform.**

- **The handheld**: the ANBERNIC RG40XXV (4 ARM cores, 1 GB of memory, a 640x480 screen). **PortMaster**: the handheld's way of
  installing games that are not emulated. **gptokeyb**: its tool that turns pad buttons into key presses.
- **Powerboat**: the small runtime that runs web games on such handhelds (`docs/designs/platform/RESEARCH.md`). **Phase A**: our game
  run in Powerboat on the PC, passed 26 Nov with build CK96A. **Phase B**: the same on the device, packaged, not yet run.
- **The SRD**: the open rules document of Dungeons & Dragons 5th edition; the game's fights and numbers follow it (`data/srd/`).

**Cards cited** (each is a card on the board; what it holds, in a few words):

| Card | Holds |
|---|---|
| CK-13 | the Prologue's people sheets, approved |
| CK-38 | music and sound, Game Boy style: not decided |
| CK-68 | Old Hollis and his tale: later |
| CK-80 | the journal reads as Rowan's own summary, not a task list |
| CK-96 | the conversation box: faces, sentence rows, replies |
| CK-144 | covers and chronicle lines |
| CK-150 to CK-153 | the Prologue's Scenes 5 to 7 as build cards |
| CK-151 | the books' chapters |
| CK-155 | the Prologue's sounds |
| CK-157 | Rowan looks the same on every screen |
| CK-160 | ship to PC and the handheld; the Powerboat tests |
| CK-161 | the 320x240 screen, layout B, the HUD |
| CK-162 | the world sized to Rowan |

## 3. What exists today, and why it cannot carry the game

Read for this design: in the current build, `index.html` (the script order), `js/state.js`, `main.js`, `closed.js`, `talkbox.js`,
`prologue.js`, `save.js`, `saveversion.js` in full; the other files by name, size and first lines; every file in `data/` by its keys.

| What | Count |
|---|---|
| Script files loaded by `index.html`, in an order that matters | 151 (9,078 lines) |
| `wrap(obj, name, make)` calls (a patch that replaces a function with a new one that calls the old one) | 191, in 95 files |
| Files that register through the `SETUP` / `UI_BUILD` hook lists | 69 |
| Patches on the same function | `BootScene.preload` 16, `Menu.draw` 9, `Hud.on` 9, `Ctl.pressA` 8, `Ctl.step` 7, `Battle.start` 7, `Menu.close` 7, `MapScreen.draw` 7 |
| Phaser Scene classes | 8 |
| Data | `data/world.json` 113 KB (people, 36 zones, quests, items, gates in one file), 13 smaller JSON files and the SRD folder |

**What systems are in there**, by file name and header comment (each is spread over many files):

| System today | Files (examples) | How it grew |
|---|---|---|
| Core | `data.js`, `state.js` (`G`, `Ctl`), `scenes.js`, `ui.js`, `main.js`, `db.js` | the first round's small game; everything later patches `Ctl.step`, `Ctl.pressA`, `Ctl.pressB` |
| World | `zoneplan.js`, `zonegen.js`, `realm.js`, `zonescene.js`, `travel.js`, `exits.js`, `paint.js`, `brindlemere.js`, `crypt.js`, `highmarrow.js`, `rooms.js`, `moves.js`, `buildings.js` | 36 generated zones of 16x9 tiles; painted maps laid over them; `data/brindlemere.json` holds a `move` table from old coordinates to new; three areas have their own code file |
| People and talk | `folk.js`, `folktalk.js`, `folklines.js`, `talkbox.js`, `telling.js`, `portraits.js`, `people.js` | `talkbox.js` defines `Talk.rows` and `Talk.draw` twice; the second replaces the first |
| Quests and gates | `quest.js`, `tales.js`, `questspots.js`, `questtalk.js`, `questfinish.js`, `fetchgroup.js`, `treasures.js`, `closed.js`, `locks.js`, `journal*.js` | conditions live in `closed.js`, a file written for closed roads |
| Hero, items, gear | `hero.js`, `gear.js`, `gearrules.js`, `itemfacts.js` (447 lines), `itemtable.js`, `pack*.js`, `outfit.js` | the SRD rules; the most valuable code to carry over, by reading |
| Battle | `battle.js`, `battleview.js`, `fight.js`, `swing.js`, `battlecmd.js`, `battlerules.js`, `battlebg.js`, `defeat*.js`, `spoils.js` | about 20 files |
| Menus and pages | `menu.js`, `pages.js`, `startmenu.js`, `party*.js`, `gear*.js`, `savepage.js`, `map*.js` (8), `shop*.js` (11) | each page draws itself with its own numbers |
| Opening | `title.js`, `cover.js`, `prologue.js`, `openfix.js`, `credits.js` | `prologue.js` builds its screen in code with 256x192 numbers |
| Input, save, screen | `modes.js`, `save.js`, `saveversion.js`, `keep.js`, `statusbar.js`, `fit.js` | saving is `Save.save` patched 5 times |

`lib/rexuiplugin.min.js` is loaded but no file in `js/` uses it.

**Why it grew this way.** Each card was one small step for a small local model, and a step could not safely edit earlier files. So
every step added a file that patched the ones before it. That suited the experiment. It leaves a game where:

- The order of 151 script tags is the architecture.
- A key press runs through up to eight layers of patches; nobody can say in one place what A does.
- Screen sizes are numbers in about 35 files (card CK-161): the current build still draws at 256x192, and moving it to 320x240 would
  need the 23 steps that card wrote.
- Scenes 4 to 7 cannot be played: the script compiler lists objects, events, locks, places by flag and quest-giving as **needs code**
  (`tools/story/capabilities.json`: `things`, `events`, `locks`, `place`, `gives_quest` all have `detect: null`).

**What is good and stays:** the data-first habit; the suite and its rules (`tests/README.md`); the script, the sheet and the
compiler's checks; the map machine; the art; the approved screens; the rules of the hero and the fights as numbers; and the local
model's proven way of working, one small exact step at a time, now aimed at clean files instead of patches.

## 4. The engine

### 4.1 Rules of the engine (checked in review, every file)

1. **Content is data.** No story text, no coordinate of a place, no name of a person, quest or item in code. The engine's own words
   ("Rowan received ...", "Quest added", the level-up line) are templates in `data/texts.json`.
2. **One owner per thing.** Each file owns its job. Other files use only its exported functions, listed on its spec page.
3. **No patching.** No `wrap`, no replacing another file's function.
4. **One screen file.** Every size and position comes from `config.js` (`SCREEN`) or a layout file of numbers (`data/layouts.json`).
5. **Closed vocabularies.** Conditions, commands and triggers are short lists in `src/core/vocab.json`. The script compiler reads the
   same file, so the story tools and the engine cannot disagree about what exists.
6. **Only six files name Phaser**: `src/gfx/` (four files), `src/audio.js`, `src/input.js`. Map files are parsed by our own reader in
   `core/`, not by Phaser.
7. **Rules are pure functions.** Conditions, quest counters, the hero's numbers and the battle maths take data in and give data out, so
   they are tested in Node in milliseconds.
8. **Bad data is reported, never guessed.** The data checker (section 6.4) checks every file's shape before the game is opened. The
   game itself checks only versions and that the ids it is about to use exist, and stops with one clear line naming the file.
9. **One reset.** A single function makes a fresh game state (new game, load).
10. **Timers use the clock.** Waits and fades measure real time, so a slow frame on the handheld does not stretch a scene.

### 4.2 The picture

```
                 data/ (JSON, Tiled maps) + assets/ (pictures, sounds)
                              |
                        content loader
                              |
   keys/pad -> input -> [ mode stack: walk | script | page | battle | title ]
                              |
        +---------+-----------+-----------+-----------+----------+
        |         |           |           |           |          |
       map     people and  script      conversation  pages    story core
   (picture,   objects on  runner         box        (small    (pure: flags,
    grid,      spots                                  files)    quests, bag,
    doors)                                                      conditions)
        |         |           |           |           |          |
        +---------+-----------+-----+-----+-----------+----------+
                                    |
                     gfx (Phaser): layers, sprites, bitmap text, fades
                     sound, save (localStorage), hook (window.__game)
```

A key press goes to the top mode only. A step on the map asks the story core "is this exit closed?"; pressing A on a person or a spot
asks "which of its entries is true now?" and hands that entry's script to the runner; the runner shows text through the conversation
box, changes the state, moves people and opens pages. That is the whole loop.

### 4.3 The systems

Full formats are in `APPENDIX-A-SCHEMAS.md`; each file's exact functions in `APPENDIX-D-FILES.md`. The examples are the Prologue's.

**1. The map.** Draws the painted picture and the over picture, keeps the walk grid of 16 px tiles, and knows the map's doors, exits,
blocks, zones and spots. It does not know why a door is locked or what a person says. The file is a Tiled map used as a container:

```json
{"type": "map", "version": "1.10", "orientation": "orthogonal", "width": 64, "height": 44, "tilewidth": 16, "tileheight": 16,
 "properties": [{"name": "id", "type": "string", "value": "brindlemere"}, {"name": "name", "type": "string", "value": "Brindlemere"}],
 "layers": [
  {"type": "imagelayer", "name": "ground", "image": "brindlemere.png"},
  {"type": "tilelayer", "name": "walk", "width": 64, "height": 44, "visible": false, "data": [2, 2, 2, "..."]},
  {"type": "imagelayer", "name": "over", "image": "brindlemere-over.png"},
  {"type": "objectgroup", "name": "places", "objects": [
    {"name": "rowan", "type": "door", "x": 688, "y": 512, "width": 16, "height": 16,
     "properties": [{"name": "to", "type": "string", "value": "rowan-house#door"}, {"name": "out", "type": "string", "value": "43,33"}]},
    {"name": "barn", "type": "door", "x": 112, "y": 128, "width": 16, "height": 16,
     "properties": [{"name": "out", "type": "string", "value": "7,9"}]},
    {"name": "east", "type": "exit", "x": 1008, "y": 48, "width": 16, "height": 32},
    {"name": "east-gate", "type": "block", "x": 912, "y": 176, "width": 32, "height": 16},
    {"name": "wheat", "type": "zone", "x": 576, "y": 32, "width": 240, "height": 112},
    {"name": "rowan-gate", "type": "spot", "x": 688, "y": 560, "point": true}]}]}
```

- **The picture is one picture.** `ground` is the map machine's `result.png` as it is (Brindlemere r04: 1024x704), `over` its
  `over.png`. Nothing is cut into tiles. In memory a 1024x704 picture is about 3 MB, so a map costs about 6 MB; only the map Rowan is
  on is loaded. Cutting a picture into pieces happens only if a map is larger than 2048 px on a side (128 tiles), which no planned
  area is (the largest, Highmarrow, is 64x48 tiles).
- **The walk layer** is data, never drawn: one number a cell (1 walk, 2 solid, 3 water, 4 door).
- **Objects**: `door` (leads to `to`; one with no `to` is a house with no room yet and answers with a line from the pack), `exit`
  (the map's edge), `block` (cells that are solid while a gate in the pack is closed: the drawn gate on the east road), `zone` (a
  named rectangle: the wheat), `spot` (a named cell).
- **People and objects stand on spots.** The spot is in the map; who or what is on it, and its script, is in the chapter's pack,
  because that changes with the story.

The doors, the cell in front of each, the exits, the gate's cells and the field rectangles are what r04 already holds (`plan.json`,
`layers.json`: 11 doors). Only three of the eleven have rooms in the Prologue. The zone and spot positions above are placeholders.

**2. Conversations.** One box for everyone: the speaker's name, the whole 64x64 portrait in the mood of the line, each sentence on its
own row, then Rowan's replies with a cursor (cards CK-96, CK-161). Which talk a person gives is data: a list of talks, the first whose
`when` is true is used; replies can have their own `when`; an answer returns to the replies unless the reply is marked `leave`. A
talk with no replies is plain lines (one line a press, in turn).

```json
"talks": {"pella-thrushcombe": [
  {"when": "done:lost-things", "greet": ["A key? To what? ...Go on, then, don't keep a girl guessing."], "replies": ["..."]},
  {"greet": ["Morning, Rowan. Up early, for once."], "replies": [
    {"say": "What's that noise downstairs?", "mood": "worried",
     "pages": ["Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with it."]},
    {"say": "Anything to eat?", "mood": "happy",
     "pages": ["Bread and a heel of cheese. On the house... this once.", {"text": "You eat at the bar. It's good."}]},
    {"say": "Seen anything of Orwyn's?", "when": "stage:lost-things:1-3",
     "pages": ["A little bottle? There was something glinting in the grass across the road this morning. North side."]},
    {"say": "See you, Pella", "leave": true, "pages": ["Orwyn was in early, grumbling about the wind. He'll want you."]}]}]}
```

This is the shape `story/sheets/P.json` already uses. A talk or a reply may carry `do` (a script): how a person hands over a quest.

**3. The script runner.** Runs a script: a list of commands from the fixed set of section 5.2. While a script runs the player cannot
walk; A only turns a page. Scenes 5 and 6 of the Prologue:

```json
"scenes": {
 "p5-storm": [
  {"overlay": "storm"}, {"place": "orwyn", "at": "brindlemere#rowan-gate", "facing": "up"},
  {"fade": "in"}, {"sound": "thunder"},
  {"say": ["There you are. Look at you: your father to the life.", "Feel that wind? A big storm is coming, lad.",
     "I'd get some rest if I were you. We can go fishing in the morning.", "Go on. Inside with you."], "who": "orwyn"},
  {"face": "rowan", "dir": "up"}, {"move": "rowan", "path": ["up"]}, {"sound": "door"},
  {"set-flag": "storm-night"}, {"travel": "rowan-house#door"}],
 "p6-night": [
  {"fade": "out"}, {"loop": "rain"}, {"say": [{"text": "You fall asleep to the sound of the rain."}]},
  {"loop": null}, {"wait": 1200}, {"sound": "bell"}, {"wait": 1800}, {"sound": "bell"}, {"wait": 1800}, {"sound": "bell"},
  {"overlay": "night"}, {"place": "rowan", "at": "rowan-house#bed", "pose": "sit"}, {"fade": "in"},
  {"say": [{"text": "A bell. Far off, towards Thornwood."}, {"text": "The rain has stopped. The bell has stopped."},
     {"text": "You lie awake for a long time. Then you sleep."}]},
  {"fade": "out"}, {"set-flag": "morning"}, {"quest": "the-restless-crypt", "to": "on"},
  {"overlay": null}, {"place": "rowan", "at": "rowan-house#bedside", "facing": "down"}, {"fade": "in"}, {"loop": "birdsong"},
  {"say": [{"text": "Morning. The storm has gone. The village smells of wet grass."}]}]},
"triggers": [
  {"id": "p5-storm", "on": "enter", "map": "brindlemere", "from": "rowan-house", "when": ["chest-opened", "not:storm-night"],
   "once": true, "run": "p5-storm"}]
```

A **trigger** starts a script without a key press. There are two kinds: `enter` (Rowan arrives on a map) and `wear` (he puts on
gear). **Order on arriving:** the map is loaded and people placed while the screen is black; an `enter` trigger's script starts
there, still under black, and the screen fades in when the script says `{"fade": "in"}` or ends. So Orwyn is at the gate and the
storm is on before the player sees anything. A `wear` trigger waits until the Gear page is closed and Rowan is back on the map.

**4. Objects Rowan can use.** A chest, a hearth, a bed, a bookshelf, a sign, a thing lying in the reeds: a spot with a list of
entries, the first whose `when` is true answers. An entry is pages, a choice, or a script. Scene 4's chest and Scene 5's hearth:

```json
"things": [
 {"id": "fathers-chest", "at": "rowan-house#chest", "says": [
   {"when": "chest-opened", "pages": [{"text": "Empty, but for the smell of cedar and old leather."}]},
   {"when": ["done:lost-things", "has:brass-key"], "pages": [
      {"text": "The key turns stiffly. Inside, wrapped in an old cloak: a rapier, a leather jerkin, a round wooden shield, and a healing draught."},
      {"text": "Under them, a note in your father's hand: \"For the road. Come home when you can. - D.\""},
      {"text": "Wear them: START, then Gear."}],
    "do": [{"take": ["brass-key"]},
           {"give": ["rapier", "leather-armor", "shield", "healing-draught", "fathers-note"]},
           {"set-flag": "chest-opened"}]}]},
 {"id": "hearth", "at": "rowan-house#hearth", "says": [
   {"when": ["storm-night", "not:morning"], "pages": [{"text": "The stew from yesterday, still warm in the pot."}],
    "choice": [{"say": "Eat", "do": [{"say": [{"text": "You eat by the fire. You feel better."}]}, {"heal": "full"}]},
               {"say": "Not now"}]}]}]
```

**5. Story state.** The one place that holds what has happened: flags, each quest's stage, journal notes, the bag, gold, the hero,
which one-time things were used. It answers conditions and applies the state-changing commands. Gates (a road or a block closed until
a condition, with Rowan's line), locks (a door closed while a condition holds) and lights (which light a map has now) are lists the
story core answers from.

A quest is only **a counter with a name**. It is `off`, then on at stage 0, 1, 2 ..., then `done`: the numbering the sheet and the
compiler already use (`tools/story/conds.py`). What moves it is a `quest` command in a talk, an object or a script. The engine has no
"fetch quest" code. **The journal** has two parts, as the script asks: the line for where Rowan is now (the first true entry), and
under it the notes he has collected, in the order they happened (a `note` command adds one: "I found the shield.").

```json
"quests": {"lost-things": {"name": "Lost Things", "kind": "side", "chapter": "P", "giver": "orwyn"}},
"journal": [
  {"when": "stage:lost-things:4", "quest": "lost-things", "text": "I have all three of Orwyn's things. He is waiting by the pond."},
  {"when": "stage:lost-things:1-3", "quest": "lost-things", "text": "The wind scattered three of Orwyn's things across the village: ..."}],
"gates": [{"map": "brindlemere", "exit": "east", "block": "east-gate", "until": "chapter-1",
  "line": "Hmm... the Thornwood road. Brother Tobin's graveyard is in there, and the old crypt. Not a place to wander on my own."}],
"locks": [{"door": "rowan-house#door", "when": ["storm-night", "not:morning"],
  "line": "Listen to it out there. Orwyn's right: no one's going anywhere tonight."}],
"lights": [{"map": "brindlemere", "when": ["storm-night", "not:morning"], "overlay": "storm"},
           {"map": "rowan-house", "when": ["storm-night", "not:morning"], "overlay": "storm-indoor"}]
```

Light is worked out, not saved: the first true `lights` entry for the map, else none. The `overlay` command only overrides it until
the script ends (the night scene's dark blue).

**6. Pages.** The Start menu, the character sheet with Rowan's portrait, Items, Gear, Journal, Save, the shop, the battle screen, the
title and the HUD. **Each page is a small plain file** that draws with shared parts (a panel, a list with a cursor, a bar, an icon, a
portrait) at positions read from one layout file of numbers (`data/layouts.json`). Draft 1 proposed a layout language with value
bindings; the review judged it the riskiest data format in the design for little gain, and this draft drops it. What stays data: every
position and size, every word, every number of the rules. What is code: the order in which a page draws its parts, about 100 lines a
page. The HUD of card CK-161:

```json
"hud": {"hp": {"icon": [4, 4], "bar": [14, 5, 48, 5]}, "level": {"icon": [4, 14], "text": [14, 14], "bar": [26, 15, 36, 5]},
        "place": {"right": 4, "y": 4}, "gold": {"right": 4, "y": 14}}
```

The numbers are placeholders; the real ones are read off the approved pictures (section 9.5).

**The honest limit:** rules are code. The battle's turns and dice, the shop's prices and what gear does to the hero's numbers are
small pure files with their own tests. Their numbers (monsters, items and tables in `data/srd/`, the battle's wording in
`data/battle.json`, the defeat outcomes in `data/defeat.json`) stay data, as today.

### 4.4 The services

| Service | What it does | Notes |
|---|---|---|
| **Input** | Turns the keyboard and a game pad into seven actions (up, down, left, right, A, B, START) and gives them to the top mode. Key repeat for held directions. | Replaces the 20 patches on `Ctl.step`, `pressA`, `pressB`. On the handheld the pad arrives as keys; the browser Gamepad API covers a pad on PC. Keys: arrows; A = Z or Space; B = X or Escape; START = Enter (the suite sends Space, Escape, Enter). |
| **Save** | Writes and reads one versioned JSON through one storage file. | Section 7.4. Powerboat keeps `localStorage` in a file (Phase A). |
| **Sound** | Plays a sound or a loop (rain) by id from `data/audio.json`; one volume. | Sounds are commands, so thunder, rain, the bell and birdsong (card CK-155) are data. Music waits for card CK-38. |
| **Screen and HUD** | `SCREEN = {W: 320, H: 240}`; scaling in whole steps only (2x on the handheld, 4x on a 1080p screen); the drawing layers; fades and light overlays. | Card CK-161. |

### 4.5 The folder

```
game-v2/                       (becomes game/ at the cutover, section 8)
  index.html   fonts and one <script type="module" src="src/main.js"> (development); dist/ holds the bundled game that ships
  lib/phaser.min.js
  src/main.js  config.js  hook.js  input.js  audio.js
      core/    vocab.json  cond.js  state.js  bag.js  effects.js  story.js  textfit.js
               hero.js  battle-rules.js  shop-rules.js  rng.js  clock.js   tiled.js  content.js  store.js
      gfx/     screen.js  text.js  draw.js  fx.js
      systems/ map.js  actors.js  walk.js  triggers.js  talk.js  runner.js  battle.js  defeat.js
      pages/   parts.js  hud.js  menu.js  items.js  sheet.js  shop.js  title.js  reader.js
  data/  game.json (the list of files, the start, the save version)   cast.json   items.json   shops.json   texts.json
         layouts.json   audio.json   overlays.json   covers.json   backdrops.json   battle.json   defeat.json   srd/
         maps/<id>.tmj   story/<chapter>.json
  assets/ maps/  people/  portraits/  covers/  ui/  sfx/  fonts/
  test/   unit tests run by Node (no browser)
```

## 5. The two vocabularies

Both live in `src/core/vocab.json`. The compiler refuses a sheet that uses anything else. Adding an entry is an engine change with
its own spec and test. Following the review, everything no Prologue scene uses was cut.

### 5.1 Conditions

A `when` is one condition or a list (all must be true). Today's five forms are kept exactly, with today's numbering
(`tools/story/conds.py`); five are added because Scenes 4 to 7 need them.

| Form | True when | Status |
|---|---|---|
| `<flag>` e.g. `storm-night` | a command has set this flag. Flags are only ever set, never cleared, and every flag is in `story/flags.json` with what sets it | kept |
| `done:<quest>` | the quest is finished | kept |
| `active:<quest>` | the quest is on and not finished | kept |
| `stage:<quest>:<n>` and `stage:<quest>:<a>-<b>` | the quest is on, not finished, and its stage is n (or between a and b) | kept |
| `chapter-<N>` | chapter N's main quest is past stage 0 (or finished) | kept |
| `not:<condition>` | the condition is false | new: "the chest, not yet opened"; "the storm night, before the morning" |
| `has:<item>` | the item is in the bag or worn | new: the chest needs the brass key |
| `used:<id>` | that object's or trigger's one-time entry has run | new: a found thing does not show again |
| `armed` | Rowan wears a weapon | new: Scene 4, no fights while Rowan has no weapon |
| `gold:<n>` | Rowan has at least n gold | new: the inn's bed costs gold |

A quest is turned on at stage 0 by `{"quest": id, "to": "on"}` and goes up by one with each `"to": "advance"`. So for Orwyn's
mission: on at 0 from the start; his hand-over talk makes it 1; the three finds make it 2, 3, 4; his last talk makes it done. That
is what the sheet already means by `stage:lost-things:1-3` and `:4`, so no sheet key moves.

One file of cases (`tools/story/tests/cond-vectors.json`, to be written first: a state, a condition, the expected answer) is run by
both `core/cond.js` (Node) and `tools/story/conds.py` (Python), so the engine and the compiler cannot drift apart.

### 5.2 Commands: the event script language

This is the game's whole command set, the counterpart of Pokémon's event commands. A script is a list of these and nothing else.

| Command | Does |
|---|---|
| `say` (pages, who, mood) | pages in the conversation box. With `who`: the speaker's name and portrait. Without: narration, no name and no face (the script's italic lines; Rowan's own thoughts) |
| `choice` (ask, replies each with `say`, `when`, `do`) | Rowan's replies with a cursor; B picks the last one |
| `hint` (text) | a short line over the map with no box, gone after a moment ("It fits. Almost.") |
| `set-flag` (flag) | sets a story flag |
| `quest` (id, to: `on` / `advance` / `done`) | moves a quest's counter; shows "Quest added" on its first advance |
| `note` (quest, text) | adds a line to the quest's journal page ("I found the shield.") |
| `give` / `take` (items, gold, xp) | changes the bag, the gold or the experience; shows the received line. A quest's reward is a `give` |
| `heal` (`full` or a number) | restores HP |
| `if` (when, do, else) | runs one script or the other ("Two more to find." after the first find) |
| `fade` (`out` / `in`, ms) | the whole screen to black and back |
| `wait` (ms) | a pause |
| `overlay` (id or null) | the light and weather over the map until the script ends, from `data/overlays.json` |
| `place` (who, at, facing, pose) | puts a person or Rowan on a spot at once; `at: null` takes a person off the map |
| `move` (who, to or path) | walks a person or Rowan there, step by step |
| `face` (who, dir) | turns a person or Rowan |
| `travel` (map#place) | moves Rowan to another map |
| `sound` (id) / `loop` (id or null) | plays a sound once; starts or stops a loop |
| `cover` (id) | a chapter cover and its chronicle (`data/covers.json`), then back to play |
| `open` (page, with) | opens a page: the shop, a book |
| `battle` (foe, win, lose) | a fight, then one script or the other |
| `run` (scene) | runs another script |

Twenty-three command words (`give` and `take`, and `sound` and `loop`, counted apart). Triggers have two kinds, `enter` and `wear`.

## 6. Contracts between the machines and the engine

Machines and the engine meet in files. No machine calls the engine; the engine never reads a machine's working folder.

### 6.1 The script compiler emits engine data

Today `tools/story/emit_phaser.py` writes line-by-line edits to one build's `data/world.json` and `data/journal.json`, and lists what
that build cannot do. For engine v2 it gets a second, simpler emitter:

- **`tools/story/emit_engine.py` (to be written by Claude)** writes the whole pack `game-v2/data/story/<chapter>.json` in one go, in a
  fixed key order so two compiles of the same sheet are the same bytes.
- **Capabilities come from the engine itself.** The compiler reads `game-v2/src/core/vocab.json`. A sheet that needs something not in
  it fails with "needs an engine change: ...". After the Prologue that list should be empty for most chapters: that is the test of
  "chapters need no new code".
- **The words stay guaranteed** by the compiler's existing checks: every string in a sheet is a quote of the approved script, a string
  kept from the build, or declared new text listed for the author; every line of the script is placed
  (`docs/designs/script-compiler/DESIGN.md`, decision D2).
- **The box measure is one piece of code and one set of numbers.** Today `tools/story/fit.py` copies the arithmetic of the current
  build's `js/talkbox.js`. In v2 the numbers (letters per row, rows, reply spacing) are in `data/layouts.json`, and the golden test
  (`tools/story/tests/golden_pages.json`) is run against both `fit.py` and the engine's `core/textfit.js`.
- **`expect.json` becomes a test.** The compiler already writes the chapter as a play ("while Orwyn's mission is on, A on Pella:
  ..."). A new suite part, `story.play.<chapter>`, plays it (section 8.1 says exactly how).
- **The sheet moves to version 3.** Scenes 4 to 7 of today's sheet describe some things in prose (`"when": "the first time Rowan steps
  out of his house after opening the chest"`, `"at": "rowan's house: the chest at the foot of the bed"`). In sheet 3 these become
  spots, conditions and commands (Appendix C). The author keeps approving the script and the play report, not the JSON.

### 6.2 The map machine exports the maps, rooms included

Today a run hands over `result.png`, `over.png`, `maps-rows.json` and `paint-fragment.json` for a game card to merge into a build. For
v2 stage 8 of `art/machine/build.py` (the hand-over files) writes one more file, **`<area>.tmj`**, in the shape of section 4.3, from
what the run already knows: the size and rows become the walk layer; the doors and the cell in front of each (`layers.json` `doors`,
`access`), the exits, the gate's blocking cells (`layers.json` `checks`) and the field rectangles (`plan.json` `fields`) become
objects; the two pictures become the image layers, whole.

**Rooms come from the machine too.** It already makes interiors (stage 2b, `room_fill`): `art/machine/out/rowan-house/r03` (14x11),
`brass-kettle/r02` (18x14) and `fenn-store/r02` (16x12), all of 25 Nov. The same exporter covers them. Only the Kettle's cellar has no
run yet. Which run of each room goes in is the author's choice (open question 9).

Handing a map to the game is a copy of three files into `data/maps/` and `assets/maps/`, done by a small script
(`tools/maps/install.py`, to be written) that also runs the data checker. The game agent adds the story's named spots, in the Tiled
editor or in the file; a spot the pack names and the map lacks fails the check.

### 6.3 The art pipeline delivers files in fixed shapes

| What | Shape | Where it comes from today |
|---|---|---|
| Map pictures | PNG, 16 px a tile, the map's exact size, plus an over PNG of the same size; never cut into tiles | the map machine |
| People | one row of 10 frames of 48x48 (the order in the note of the current build's `data/people.json`), people about 37 px tall | `art/characters/`, card CK-13 |
| Rowan's outfits | eight sheets, `rowan-0` to `rowan-7`: armour none, light, medium, heavy, and the same four with a shield, as the current build has; the rule from what he wears to the sheet is data (`cast.json`). A sitting-up pose for Scene 6 | `art/characters/rowan/`, card CK-157 |
| Portraits | 64x64 PNG per person and mood: `<id>-calm`, `-happy`, `-worried` | `art/characters/portraits/` |
| Battle pictures | Rowan's own sprite at 2x; a foe portrait per monster; a backdrop per kind of land (`data/backdrops.json`) | the current build |
| Covers | 256x192 PNG per chapter, shown framed in the middle of the 320x240 screen (the approved `cover.png` mock-up; repainting them at 320x240 is a later art job) | `art/library/covers/` |
| Icons and UI | one small sheet: HUD icons (heart, star, pin, coin), item icons, the cursor | drawn once |
| Font | one bitmap font (a PNG of letters and a small table) made once from Press Start 2P | section 7.3 |
| Sounds | short OGG files by id | card CK-155 |

A picture that is listed and missing, or the wrong size, fails the data checker before anyone opens the game.

### 6.4 One data checker, the only validator

`tools/data/check.py` (to be written by Claude) checks the whole `data/` folder: every file against its schema; every id used
somewhere exists (person, item, quest, spot, scene, sound, picture, pose); every spot is on or next to a walkable cell; every door
with a `to` leads to a door, and every door without one has a line in the pack; every flag is in `story/flags.json`; every picture
has the right size; every map is in the pinned Tiled format version. It takes over most of today's `tests/data.mjs`, runs in seconds,
and runs in the compiler, in the map install and in every file's check. The game does not validate shapes a second time (rule 8).

## 7. Technology

### 7.1 Phaser 3 as the drawing library, behind a thin layer

**Recommendation: keep Phaser 3.90 (the exact file the current build ships), drop rexUI, and let only six files use it.**

What the game needs from a library is small: draw one large picture with a camera, draw sprites from sheets, text, boxes, fades, play
sounds, read keys.

| | Keep Phaser 3.90 | Write our own drawing (plain browser canvas) |
|---|---|---|
| Proof on Powerboat | **Passed** on the PC (Phase A, card CK-160: cover, map, walking, menu, save, Continue, no errors). Powerboat's README lists "Phaser 2 to 4" | Not tested. Powerboat draws the plain canvas in software; a 320x240 picture is small, so it is probably fast, but nobody has measured it |
| Proof on the handheld | Not yet run (Phase B is packaged, waiting for the device) | Not yet run |
| Work | None for loading, cameras, sound, pads | About 500 to 800 more lines: loader, sprite sheets, camera, sound |
| Weight | 1.2 MB of script; most of it unused | None |

The deciding fact is that Phase A passed with Phaser and nothing has been measured without it. The cost of being wrong is kept low by
rule 6: the replacement is six files, and no system changes.

**The gate on the device:** a steady 30 frames a second or better walking in Brindlemere, and under 300 MB of memory as the device's
own `log.txt` reports it (free memory before and after; `~/Work/powerboat-test/portmaster/INSTALL.md`). Where those numbers come from:
the other games measured in Powerboat on this chip ran at about 30 frames a second, with a JavaScript heap of 163 to 205 MB and a
picture pool of 32 to 256 MB, on a device with 1 GB (`docs/designs/platform/RESEARCH.md`). Our game is far smaller than those, so 300
MB leaves room. On a fail: Phaser's Canvas renderer (one line in `config.js`), then our own canvas layer.

### 7.2 Modules in the source, one bundled file to ship

**Known, not open:** Powerboat cannot load ES modules. Its source says so
(`~/Work/powerboat-test/powerboat/powerboat/js/80_construct.js`: module scripts are handled only for one other engine, only for
imports with no names, and "real ES module loading is not wired up").

**Decision:**

- **The source is plain JavaScript in standard modules** (`import` / `export`), no TypeScript. Each file says what it uses; the pure
  files are imported straight into Node tests, which is what gives a coding model a test loop of seconds.
- **What ships is one bundled file**, `dist/game.js`, made by esbuild (a single program; it is a tool on the build machine, nothing of
  it is in the game). **The same bundle ships on the web and on the handheld**: one thing tested, one thing shipped. It also means
  the shipped web game is one script request and opens from a plain folder.
- **Development and the suite's everyday run load the modules directly**, with no build. The suite runs against the bundle at every
  milestone and before every release. The bundle step is part of the first job (T-00), so every milestone build can go on Powerboat.

### 7.3 Text from a bitmap font

All text is drawn from one bitmap font (the letters of Press Start 2P as a picture). Every letter is the same pixels in every
browser, in Powerboat and in the tests; Phase A found that Powerboat ignores the font rule written inside `index.html`, which a
bitmap font never meets; and it is the cheapest text for the handheld. The spike uses Phaser's ordinary text; the font is made in the
first milestone.

The suite reads the screen by walking Phaser's text objects (`tests/lib/harness.mjs`, `T.texts`). In v2 `gfx/text.js` keeps the list
of what it has drawn (text, rows as wrapped, box, layer) and the hook returns it as `window.__game.drawn()`.

### 7.4 Saves that stay compatible

One JSON, one key (`cinderking.save`), format in Appendix A. The rules:

1. **Only what happened is saved**: flags, quest stages, journal notes, the bag, gold, the hero, used one-time things, where Rowan
   stands, play time. Nothing that can be worked out from data (who stands where, which talk is next, the light) is saved.
2. **Ids are forever.** A person, item, quest, flag, map, spot or trigger id is never renamed or reused.
3. **A version number and a list of small upgrade functions** (`core/store.js`).
4. **Unknown things are dropped with a log line, never a crash.**
5. **Golden saves.** `tests/saves/` keeps one save from every released version; a test loads each one and plays ten steps.
6. **No save in the middle of a script.** Saving is offered only while walking. Each script sets its flag at its end.

Saves of today's builds (key `brindlemere`) are not read: open question 4.

### 7.5 The handheld: 1 GB and four slow cores

| Budget | Rule |
|---|---|
| Memory | Only the current map's two pictures are loaded (about 6 MB for Brindlemere), plus the people on it, the font, the UI sheet and the hero; leaving a map frees its pictures. Portraits and covers load when first shown. |
| Per frame | Nothing is created in the per-frame loop. Text and boxes are built when a page opens. |
| Effects | An overlay is one tinted rectangle; rain is a fixed pool of small sprites; no shaders. |
| Data | All JSON together stays under 1 MB. |
| Start | No work at boot beyond the font, the UI sheet, `game.json` and the save. |

**What the PC can tell us and what only the device can:**

| The PC (browser, and Powerboat on the Phase A harness) | Only the device |
|---|---|
| The bundle loads and runs with no errors; keys arrive; saves survive a restart; the bitmap font draws; sounds decode; every screen is correct | Frames per second (the PC harness draws with a software renderer, so its timings mean nothing for the handheld's chip) |
| Relative cost: a `perf` test in Chromium with the processor slowed four times catches a change that doubles the frame time | Memory in use; boot time; the pad's buttons through gptokeyb; the device's own graphics driver |

## 8. Rewrite, not refactor

**Recommendation: write engine v2 clean, in this repo, in `game-v2/`, file by file. The current build is not changed again.**

| | Refactor the current build | Rewrite as engine v2 |
|---|---|---|
| Start | 151 files, 191 patches; the first job is to find out what each patch chain does | An empty folder and a spec page per file |
| Each step | Unwinding a patch chain can break any file above it; the suite takes about 6 minutes a run to find out | A file with its own tests in seconds |
| For a small model | It must hold the whole patch order in mind; the work the build's shape makes hard | One file, stated inputs and outputs: the work the local model has done well |
| What is kept | The code | The behaviour (through tests), the data, the rules as numbers, the art, the screens |
| Risk | Slow, and the end state still carries the old core (`G`, `Ctl`, eight Scene classes, generated 16x9 zones) | Behaviour nobody wrote down gets lost; Chapters 1 to 8 are not playable in v2 until rebuilt |

**The risks of the rewrite, and what is done about each:**

1. **Lost behaviour.** Before each file's spec, Claude reads the old files of that system and writes their behaviours into the file's
   tests (the conversation box: sentence rows, the face dropped on a page too tall, B picks the last reply). The author's decisions on
   the board are the other source.
2. **The old chapters.** Today's build plays from Chapter 1 to the dragon on generated zones. v2 plays the Prologue, then each chapter
   as it is rebuilt from its script (the author's order of 25 Nov: "sprints by chapter"). The old game stays playable at the
   `v0.7-systems` tag and in localAI's run folders. Open question 3.
3. **Second-system bloat.** The vocabularies are closed, the Prologue is the only customer, and what no Prologue scene needs was cut.
4. **The suite does not carry over by itself** (section 8.1): fixed by a job before any engine file.
5. **The handheld**: unknown until the device runs it; contained by the drawing layer.

**The folder.** v2 is built in `game-v2/`. At the cutover the old `game/` (v0.7) is deleted (it stays in git history and at its tag),
`game-v2/` is renamed `game/`, and the README's account of who wrote the code is brought up to date. No period with two live games.

### 8.1 What happens to the suite

The suite's rules stay (`tests/README.md`): a player's fingers do the thing under test; the hook only sets up and reads; the data is
the truth; what is drawn counts.

**Today the suite cannot load a v2 build.** `tests/lib/harness.mjs` reads `data/world.json` and the SRD files by name (`loadData`);
it reaches into the game for `window.game.scene`, `window.game.scale`, the global `SCREEN`, the scene named `UI`, and `Tales`,
`Closed`, `G.quest`; and 35 of the 45 screen tests in `ui.mjs` take their facts from `D.world` (the start zone, the zones, the
people, the sites). None of that exists in v2.

**Job T-01, "the suite on v2", comes before any engine file and is part of the spike:**

- `loadData` reads `data/game.json` and the files it lists when that file exists, and the old files otherwise, and gives the tests one
  shape for both: the start, the maps with their doors, the people and where they stand, the shops, items, monsters, quests.
- The hook publishes what the harness took from inside the game: `ready`, `idle`, `mode`, `screen {w, h, scale}`, `drawn()`,
  `start`, `places`, `flags`. The harness stops naming `window.game`, `SCREEN`, `Tales`, `Closed` and `G` on a v2 build.
- A file `tests/v2-status.json` lists **every** test id as **kept** (runs unchanged on v2), **re-pointed** (same question, asked of the
  new data; the new source is written beside it), **waiting** (with the milestone or chapter that brings it back) or **retired**
  (with the reason). The runner refuses a v2 run if an id is missing from the file.

| Part | Tests (ids written out) | In v2 |
|---|---|---|
| `ui.mjs` | 45 | The contract for lists, Items, Gear, shop, rest, battle, running, defeat, title and layout. **About 35 are re-pointed** from `D.world` to the new data; that is mechanical but it is most of the file, not a handful. Every one of the 45 is assigned to a file's check in Appendix B. Three wait for content the Prologue lacks: `ui.chests.loot`, `ui.doors.houses`, `ui.map.foes`. |
| `credits.mjs` | 8 | Kept; they read the Credits page. |
| `balance.mjs` | 6, plus one per boss | The hero tests are kept. The fight simulation runs in Node against `core/battle-rules.js`, the code the game uses. Boss tests wait for each boss's chapter. |
| `data.mjs` | 13 | Replaced by the data checker, asking the same questions of the new files; "reachable on foot" stays a browser test. |
| `story.mjs` | 8, plus one per chapter and side quest | The per-chapter plays are replaced by `story.play.<chapter>`. Page-fit, whole pages and "quest added" are kept as general rules; boss intro and the three ending tests wait. |
| `engine.mjs` | `engine.replay.*`, `engine.drawn`, `engine.zones`, `engine.r4` | `engine.drawn` ("the map is not blank") is kept. The rounds 1 to 3 replay and the round 4 checker measured the local-model benchmark's contract and are retired; `engine.zones` is about the 36 generated zones and is retired with them. |
| New | | Node unit tests per file (`game-v2/test/`); browser tests of the new engine under the prefix **`v2.`** (so `--only engine` keeps one meaning); `story.play.P`; screenshot comparison; `perf`; golden saves. |

**How `story.play` plays.** Two kinds of check, said plainly because the suite's rules care about the difference:

1. **One full run with keys only**, in a fixed order, from New game to the Chapter 1 cover (the list in Appendix C4). The harness walks
   by finding a path on the walk grid (`blocked(x, y)` on the hook; the harness already has `reach` and `standBy`) and pressing the
   arrows. This is the test that says the Prologue can be played.
2. **Per-state checks**: "at `stage:lost-things:2`, Pella offers the fourth reply". The state is set up with the hook
   (`actions.setQuest`, `actions.setFlag`, `actions.travel`), then the talk is done with keys and the words are read from the screen.
   The set-up is never what the test passes on.

A test is never deleted to make a file pass.

## 9. Who writes what, and how

The author's decision, 27 Nov: Fable writes the plan for each file; the local model writes the files; a DeepSeek run reviews all.

### 9.1 One spec page per file

`APPENDIX-D-FILES.md` has one page for each of the 39 files:

- what the file does, and what it must not do;
- its exports, with exact names, arguments and return values;
- the data it reads and writes (by section of Appendix A);
- which other files it uses, and only through their exports;
- its tests, written first by Claude;
- who writes it, and its size estimate.

The spec pages are the contract between files. Because every file only uses other files' listed exports, a file can be written and
tested before the files it calls exist: its tests give it fakes with the same exports.

### 9.2 The three writers

| Writer | Writes | Why |
|---|---|---|
| **The local model** (Qwen3.6-35B, the card pipeline) | 31 files: all of `core/`, `systems/`, `pages/`, and `audio.js` | Each is one file with exact exports and tests: the kind of work it has done well. It costs nothing a run and keeps the local line going |
| **DeepSeek with Claude** | 8 files: `main.js`, `config.js`, `hook.js`, `input.js` and the four files of `gfx/`; and the spike | Everything else depends on these, they touch the rendering library, and they are hard to test without a browser. They come first, so the local model always builds on a base that works |
| **DeepSeek** | A review of every file against its spec page; small fixes; any file that failed twice locally | A second, stronger reader for every line, at the price of reading rather than writing |
| **Claude** | The spec pages, all tests, the data, the tools (the compiler's emitter, the map export, the data checker, the bundle step, the suite work), the final check of every file | |

### 9.3 A file through the local pipeline

One card per file (`sprints/cards/v2-<file>/`), in the pipeline the game already has:

1. **Claude writes the card from the spec page**: the file's tests first (run on an empty stub and seen to fail for the right
   reason), then the steps. A step is **one exported function or one behaviour**, with its exact signature, the rule it must follow in
   words, an example of the data, and **one test** that passes when it is right. The author's rule of 27 Nov holds: steps of about
   five GPU minutes; more steps, never bigger ones. A 150-line file is about 5 to 8 steps.
2. **The local model writes the file step by step.** A step lands only if its test passes and the earlier steps' tests still pass.
3. **The file's check** (`check.sh`): all its Node tests, the lint (`tools/engine/lint.py`: no `wrap`, no Phaser outside the six
   files, no screen number, no import the spec page does not list, and the file's exported names equal to the spec page's list), the
   data checker, and the named suite tests when the file draws.
4. **Two failures and it moves.** If a step cannot land after its repair, or the file fails its check twice, the whole file goes to
   DeepSeek with the spec page and the tests. The failure is recorded; the step that broke it is the first thing Claude looks at,
   because a spec that is not exact enough is the usual cause.

**One thing to check first** (in job T-00): today the runner's gate is the browser suite on a build folder; these cards gate on Node
tests inside `game-v2/`. Whether the runner takes that as it is, or needs a small change on localAI's side, is settled by running
one throw-away card. A change there is asked of localAI through its inbox, as always.

### 9.4 The DeepSeek review

After a file passes its check, one DeepSeek run (`opencode`, model `opencode/deepseek-v4-pro`, in a git worktree: a second checked-out
copy of the repo holding only tracked files, so the game agent's private folder and its keys are never in front of it) gets the spec
page, the file and its tests, and is asked three things: does the file do everything the page says and nothing it forbids; is there a
case the tests miss; is anything fragile. It writes `REVIEW.md` with findings. It may fix **small things itself** (a wrong edge case,
a missing guard: up to about 20 changed lines, exports untouched, tests still green). Anything larger goes back as a new step for the
local model, or, on the second time, DeepSeek rewrites the file.

Files with no dependency on each other are reviewed in one batch, each in its own run.

### 9.5 Claude's final check, and the pictures

For every file: run `check.sh` itself (a model's word is not the result); read the diff and the review; for files that draw, capture
the screens at 320x240 and put each beside its approved picture. A difference is fixed or put to the author on the board.

**The approved pictures** (card CK-161: layout B, the map fills the screen; all in `board/designs/screen-320/`):

| Screen | File to match | Approved after that file was made |
|---|---|---|
| The map with the HUD | `ref-map.png` and `ref-hud-top.png` | the HUD as the author revised it on 27 Nov: top left a heart with the HP bar and a star with the level and XP bar; top right a pin with the place's name and a coin with the gold; no banner |
| The conversation box | `ref-talk.png` | the whole 64x64 portrait; replies as in `board/designs/choice-box/D-pella-greet.png` (card CK-96), laid out for 320 px |
| The Start menu | `ref-menu.png` | |
| The character sheet | `ref-party.png` | Rowan's portrait, even margins, the coin |
| The battle | `ref-battle.png` | Rowan's own sprite at 2x |
| The title | `title.png` | |
| A chapter cover | `cover.png` | the 256x192 painting framed in the middle |

Items, Gear, Journal, Save and the shop have no 320x240 picture yet; Claude makes a mock-up of each from the current screens and the
author approves it before that page's card is written.

After a file is accepted it is one commit on the branch `engine-v2`, with a row in `PROVENANCE.md` saying who wrote it (the local
model, or DeepSeek) and who reviewed it. Nothing is pushed without the author (open question 6). After every milestone the whole
suite runs, on the modules and on the bundle.

### 9.6 On the board

Each file is one work item under the piece it serves (`board/structure.json`), recorded with `python3 board/card.py doing|done`. A
local card shows on the board as a GPU run does today; a DeepSeek-written file shows as My work until its `done` event.

| Piece | Files and jobs (Appendix B) |
|---|---|
| Game systems / Screen & HUD | `config.js`, `main.js`, `gfx/*`, `content.js`, `tiled.js`, `map.js`, `actors.js`, `pages/parts.js`, `pages/hud.js` |
| Game systems / Controls | `input.js`, `walk.js` |
| Game systems / Conversations | `textfit.js`, `talk.js`, `runner.js` |
| Game systems / World rules | `cond.js`, `state.js`, `effects.js`, `story.js`, `triggers.js`, `defeat.js`, `clock.js`, `rng.js` |
| Game systems / Quests & journal | the journal part of `story.js`, `pages/menu.js` |
| Game systems / Items & gear rules | `bag.js`, `hero.js`, `pages/items.js`, `pages/sheet.js` |
| Game systems / Menus | `store.js`, `pages/menu.js`, `pages/shop.js`, `shop-rules.js`, `pages/reader.js` |
| Game systems / Battle | `battle-rules.js`, `systems/battle.js` |
| Game systems / Sound engine | `audio.js` |
| Game systems / Title, opening & ending | `pages/title.js`, `pages/reader.js` |
| Tools / Script compiler | the engine emitter, sheet 3, `story.play` |
| Tools / Map machine | the Tiled export, rooms included; the install script |
| Tools / Card machine | the spec pages and the cards made from them, the lint, the data checker, the suite on v2 |
| Ship it / 320x240, The handheld | the bundle, the Powerboat checks, the package script, `hook.js` |
| Prologue / Scene builds, Interiors, Playtest | the Prologue's data, the room maps, the playtest |

## 10. The spike, and the milestones

### 10.1 The one-day spike

Before any card. Written by DeepSeek with Claude, in a scratch folder, time-boxed to one day, thrown away afterwards. It tests the
four things that could sink the plan, each a plain pass or fail:

| | Check | Passes when | Risk it settles |
|---|---|---|---|
| **a** | The suite drives a v2 build | the harness, with the first cut of job T-01, starts a module build, waits on `ready` and `idle`, reads `drawn()`, and runs one screen test end to end with real keys (`ui.title.new`) | the suite as the contract, which is the rewrite's safety net and fails at load today |
| **b** | The bundle runs in Powerboat | esbuild makes one file from the modules; the Phase A harness (`~/Work/powerboat-test/phase-a/run.sh`) runs it with no errors, keys arrive, a save survives a restart | "modules in the source, a bundle to ship" |
| **c** | A painted map from a Tiled file | r04 converted to `.tmj` by a small script (the picture whole, as an image layer); our own reader parses it; Rowan walks with the keys, behind roofs, the camera follows at 320x240 in whole-step scaling; one door into Rowan's house (run r03) and out | maps as a container around a picture; the walk grid; doors |
| **d** | One script from JSON | Elder Maren's opening lines in a box with her face, Pella's talk with its replies, and a script of `place`, `say`, `set-flag` run from a data file, with Phaser's ordinary text (the bitmap font comes later) | the script runner and the box as one mechanism |

**What the spike does not claim.** Frame rate and memory: the PC harness cannot say (section 7.5); those wait for the device. How good
the local model and DeepSeek are at this: that is measured on the first three real files (CHK-B), not on throw-away code. The line
estimates: checked against the real files as they land.

**If a check fails:** (a) the harness work is larger than thought and T-01 is re-planned before anything else; (b) the bundle's format
is adjusted or the problem is reported to Powerboat's author, and the handheld waits while the web goes on; (c) or (d) the design of
that part is corrected in this document before its spec page is used.

### 10.2 Milestones

Sizes are counts of files and jobs. **How long each takes is not known**: the local model has never been run on Node-gated cards of
this kind and DeepSeek has written none of this game. The first three files are timed (CHK-B) and the table is redone from that.

| | The author can | Files and jobs |
|---|---|---|
| **M0. Spike and base** | see the spike run on the web and in Powerboat; then open a 320x240 window in the pixel font | the spike; T-00, T-01; the 8 base files; `cond.js`, `state.js`, `rng.js`, `clock.js` |
| **M1. Walk** | walk Rowan around the new Brindlemere (r04), behind roofs, in and out of his house, past people standing where the Prologue puts them, with the HUD | the map export (T-10), golden numbers (T-30a); `tiled.js`, `content.js`, `bag.js`, `hero.js`, `story.js`, `map.js`, `actors.js`, `walk.js`, `parts.js`, `hud.js` |
| **M2. Talk and story** | play Scenes 0 to 3 from the compiled pack: talk with faces and replies, find Orwyn's three things, get the key, read the journal, save and continue | the emitter (T-20); `textfit.js`, `talk.js`, `effects.js`, `runner.js`, `store.js`, `menu.js`, `title.js` |
| **M3. Hero, pages and battle** | open the chest (Scene 4), wear the gear, see the sheet, buy from Mabel, fight in the wheat, lose and wake at home | rules data (T-30b); `items.js`, `sheet.js`, `shop-rules.js`, `shop.js`, `battle-rules.js`, `battle.js`, `defeat.js` |
| **M4. Scenes** | play Scenes 5 to 7: the storm, the night at home with the hearth, the books and the bed, the bell, the morning, Maren's mission and the Chapter 1 cover, with sound | sheet 3 for Scenes 4 to 7 (T-40); `triggers.js`, `audio.js`, `reader.js`; the moving commands and overlays in `runner.js` and `gfx/fx.js` |
| **M5. The Prologue on the web** | play the whole Prologue from New game to "The Prologue ends" at 320x240 in a browser. `story.play.P` passes; every screen has been compared with its picture; the author's notes are fixed | fixes |
| **M6. The Prologue on the handheld; cutover** | play the same on the RG40XXV, with frame rate and memory measured on the device; `game-v2/` becomes `game/` | the package script; fixes |

M1 is also the handheld gate of section 7.1: if the device is here by then, the M1 bundle goes on it before M2 starts.

**What M5 needs that is not engine work** (each has its own piece on the board): the room runs chosen and the cellar made; the four
sounds (card CK-155); the books' text as data (`story/BOOKS.md`, card CK-151); the HUD and item icons; the storm, night and morning
looks mocked up and approved (card CK-150); mock-ups for the five pages that have none.

## 11. Open questions for the author

Each starts with the recommendation.

1. **Phaser as the drawing and sound library.** *Recommended: keep it, behind six files.* You said "our own engine", not built on
   existing software. I read that as the engine (maps, scripts, state, pages, rules), which is all ours, with Phaser only drawing and
   playing sound, as a graphics library sits under any engine. It is the only option that has passed a Powerboat test. If you mean no
   library at all, say so: the drawing layer is then written on the plain browser canvas (500 to 800 more lines, by DeepSeek, and a
   fresh Powerboat test), and nothing else in this plan changes.
2. **Rewrite, not refactor.** *Recommended: yes.* A clean engine in `game-v2/`, the current build left as it is, the suite carried
   over by job T-01 (section 8).
3. **The old chapters wait.** *Recommended: accept it.* v2 plays the Prologue only at first; Chapters 1 to 8 come back one by one as
   each is rebuilt from its script, and the generated 36-zone world is not carried over (areas come from the map machine). The whole
   old game stays playable at the `v0.7-systems` tag.
4. **Old saves are not carried over.** *Recommended: start fresh.* From v2 on, saves stay compatible by the rules of section 7.4.
5. **All text from a bitmap font.** *Recommended: yes.* The same pixels everywhere and no font trouble on Powerboat. The cost: only
   the letters in the font picture can be shown (English letters, digits, punctuation, the HUD's symbols).
6. **Commits.** *Recommended: one commit per accepted file on a branch `engine-v2`, by Claude, nothing pushed until you say.* The
   standing rule is "never commit unless asked", so this needs your word once.
7. **A playable checkpoint at every milestone.** *Recommended: yes.* A note at M1 is much cheaper than at M5.
8. **Pages: positions as data, drawing as small code files.** *Recommended: yes.* Your first direction said pages as "layouts filled
   from data". The review found a full layout language the riskiest part of draft 1; this draft keeps every position, size and word
   as data but lets each page be about 100 lines of plain code. The price: a new kind of page is a new small file, not only data.
9. **The Prologue's rooms.** *Recommended: install the latest machine runs (Rowan's house r03, the Brass Kettle r02, Fenn's Store
   r02) and make the cellar with the same machine.* The question is whether those runs are the rooms you want to play in, or whether
   they are redone to the new size rule first; the engine does not care, a swap is a file copy.
10. **"Rats in the Kettle" in the Prologue.** *Recommended: in, as data, in M4.* The script's Scene 7 keeps Pella's mission "as today".
    It needs the cellar map, the rat as a `battle` command and its lines moved into the sheet; no engine work. If you would rather
    the Prologue's done-line stop at the Chapter 1 cover, it moves to Chapter 1.
11. **Houses with no room, and the gate on the east road.** *Recommended: one shared line for a closed house door until a house gets
    its own, and the gate drawn shut until Chapter 1.* Eight of Brindlemere's eleven doors lead nowhere in the Prologue. The line is
    new text and so yours to give (for example Rowan's thought, "Nobody home."). The drawn gate needs a shut and an open picture.
12. **The Prologue's sounds.** *Recommended: short recorded files now (thunder, rain, bell, birdsong, a door); the Game Boy style
    question (card CK-38) decided separately with the music.*
13. **Frame rate on the handheld.** *Recommended: aim for 60, accept a steady 30*, for the reasons in section 7.1.

A spending cap for DeepSeek is no longer a design question: its share fell to eight files, the reviews and the spike. I have no
price or measured use to give a figure; CHK-B reports the first real numbers.

## 12. Not in this design

- The content of Chapters 1 to 8, the world map page, fishing, music, Old Hollis's tale (card CK-68; its long text that B can leave at
  any page will need one small addition to `say`): each returns with its own piece on the board.
- Commands and triggers cut because no Prologue scene uses them: `music`; triggers on a flag, a zone or a quest; the SELECT button;
  a tall-grass tile (fights come from zones). Each is a small addition when a chapter needs it.
- A character machine; an item and monster machine (pieces under Tools). The PC wrapper and the release (Ship it).
- A change to how the author approves story: the script stays his, scene by scene, word for word.
