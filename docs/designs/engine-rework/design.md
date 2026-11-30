# Engine and game apart: the engine-style rework

*   **Author:** Claude, for the author (Carlos)
*   **Status:** Draft. Not reviewed, not approved. No code or data was changed to write it.
*   **Date:** 2026-11-30
*   **Brief:** [brainstorm.md](./brainstorm.md) (the evidence, the four shapes, the author's eight answers)
*   **Builds on:** [systems-before-ch1/design.md](../systems-before-ch1/design.md) (approved 29 Nov) and
    [engine-content-picks.md](../systems-before-ch1/engine-content-picks.md) (the author's picks, 30 Nov)

**How this draft was made.** The drafting skill stops after each section for the author's OK. He was not in the session, so
every point that needed him is written under "Open Questions" (N1 to N8) instead of being decided. Where a choice had one
defensible answer it was made here and said so. File and line references were opened and read; guesses are marked "(guess)".

--------------------------------------------------------------------------------

## Overview

The author wants to stop writing code for CinderKing, build the rest of it from content, and use the same engine for a second,
similar game ("Stop coding for this game, focus on content reusing the pieces we got. Use for another game that is similar.",
30 Nov).

The engine is close. It holds almost no story. What it lacks is: one way to say "this is placed on that map", a way to define
a barrel once and place it many times, a way to add a mechanic without editing the middle of the engine, and a clean edge
where the engine ends and CinderKing begins.

This design adds those four things, and nothing else. It is one project with the pack refactor the author already ordered
("2. Refactor into packs"). The work happens on its own branch. The current version stays frozen and playable. The two are
merged once, when the author is happy. The proof is "same game, better code": the Prologue plays and looks the same and old
saves load, and a small sample game runs on the same engine code.

## The Problem

**1. A map's contents are spread over eight lists.** People, things, gates, locks, lights, patches and encounters are seven
lists in the chapter pack (`game-v2/data/story/P.json`); the animal herds are an eighth, in `game-v2/data/animals.json`. Each
has its own lookup in `game-v2/core/story.js` (:82, :110, :159, :186, :213, :245, :261, :329).

**2. Every new world feature is threaded through the same crowded files.** Map patches (card V2MP) touched `core/story.js`,
`systems/map.js`, `systems/walk.js`, and three places in `tools/story/emit_engine.py` (:33, :148-150, :1882). Its step in
`walk.js` broke ten older tests, because each card's tests carry a copy of a stand-in map; a second card added a guard
(`systems/walk.js:67-68`; `sprints/cards/v2-first-xp/00-OVERVIEW.md:9`). `walk.js` is 567 lines with 21 commits. Two cards
on one file cannot be queued together (memory: cards-same-file), so world features land one at a time.

**3. Nothing is defined once and placed many times.** Each of the pack's 60 things carries its own picture, its own "solid"
and its own lines. The author said Yes to kinds (pick 14); they are not built.

**4. The engine still carries CinderKing's names, and the game does not say what it is made of.**

| Where | What |
|---|---|
| `systems/walk.js` (9), `actors.js` (11), `reach.js` (2), `animals.js`, `hint.js`, `gains.js` (1 each) | the hero's id `'rowan'`, 25 times |
| `core/store.js:4` | the save's name, `cinderking.save` |
| `hook.js:76` | the hero's name as a fallback |
| `core/bag.js:88-89`, `pages/items.js:172-175` | a bag section named `keepsake` |
| `game-v2/index.html`, `game-v2/package.json` | the page title; the bundle's name |
| `core/content.js:25` | the list of data files, fixed in code |
| `main.js:284-304` | four newer systems switched on by hand, two of them loading their own data |

**5. The compiler knows one chapter of one game.** The Prologue's setup is a Python block (`emit_engine.py:68`); any other
chapter is refused (:363). The word list that engine and compiler are meant to share is not a file: the compiler falls back
to a default (:316-318). The approved design's Piece 3 fixes the first of these and has not landed. Also not landed, as far
as the tree shows: the manifest of ids (no `manifest.json` under `game-v2/data/story/`), the kept-saves folder (no
`tests/saves/`) and the play report (no `tools/playlog/`). Pack merging has landed (`core/content.js:120`).

**What we propose.** One list of entities per pack, each of a kind, each kind made of parts; a short list of moments that
systems listen to; every game name moved into the game's own data; a compiler that takes any game; and a sample game that
proves it.

**What is wrong with this proposal, said first.**

*   It refactors working code just before the first new chapter. The approved design's own lesson is that late changes cost
    most.
*   The second game does not exist. Building for an unknown game is how wrong abstractions get built. The defence is a rule:
    nothing goes in unless the sample game needs it to run.
*   "Stop coding for this game" cannot be promised in full. A chapter that brings a new kind of play (the chapter process
    already names group fights and bump fights, `docs/CHAPTER-PROCESS.md`, layer 2) needs engine code. What can be promised:
    no code for content, and each new mechanic is built once, as a part or a system, for every game.

## Goals

*   **Same game.** Measure: on the rework branch the Prologue's keys-only play-through passes unchanged; the world snapshots
    and the checkpoint screenshots match those taken from the frozen version; every kept save loads with nothing dropped.
*   **No game name in the engine.** Measure: the boundary check passes: no id from CinderKing's data (person, map, item,
    quest, flag) and no title appears in engine code or tools.
*   **A second game runs on the same code.** Measure: the sample game (another hero id, another save name, one map, one
    person, one quest, one fight, one kind CinderKing does not have) plays through by keys, with no change to engine or
    compiler code.
*   **A new placed thing is data.** Measure: a throwaway Chapter 1 scene places a new kind on a new map with no code change
    (the approved design's final gate, plus the new kind).
*   **A new mechanic is one new file.** Measure: map patches, re-done as a part, is one file under `systems/parts/` and one
    line in the word list; `walk.js`, `map.js` and `story.js` are not opened for it.
*   **The handheld is unchanged.** Measure: 60 fps on the RG40XXV and one press per press, checked on the device.

## Non-Goals

*   **An editor.** "In the future" (the author). The data stays plain lists, and positions stay in the Tiled map files, so an
    editor could read and write both later.
*   **Live preview** (pick 10, No) and **a content browser** (pick 11, Later).
*   **Rewriting `walk.js` and `main.js`** around a controller, a hero's body and chapter rules. They get shorter as parts and
    moments take work from them; they are not redesigned.
*   **An entity-component system that runs every frame.** A map holds tens of entities on a grid. They are worked out when a
    map is entered and after a script, as today.
*   **Other screen sizes, tile sizes, rule systems, or a party of several heroes.** "Similar" is read as the same 320 x 240
    screen, 16-pixel grid, d20 rules and one hero (open question N1).
*   **A separate repository or package for the engine** (open question N3).
*   **Changing the script words, the conditions, the talk box, the battle or the screens.**
*   **Chapter 1 content.**
*   **Pieces 5 to 7 of the approved design** (play report, screen parts, live log). They keep their own track.

## Open Questions

New questions for the author. Each changes the design.

*   **N1. What is the second game?** The draft assumes: same screen and grid, same d20 rules, one hero, top-down walking,
    talk, quests, books, turn fights. If it has a party, real-time fights or another rule system, the line moves and the cost
    rises. One sentence about it is enough.
*   **N2. Do the rule numbers belong to the engine or to each game?** `data/srd/` (rules, items, monsters) is data today.
    (a) Each game has its own copy and may change it. (b) One shared set ships with the engine and a game only adds to it.
    The draft assumes (a): it needs no new mechanism.
*   **N3. Where does the engine live?** (a) Where it is, `game-v2/`, with the game's `data/` and `assets/` beside it and the
    boundary check keeping them apart; a second game is another data-and-assets folder handed to the build. (b) Renamed in
    this repository at the end: `engine/` and `games/cinderking/`. (c) Its own repository. The draft assumes (a) during the
    work, because every test, tool, card page and the handheld port name `game-v2/` paths; (b) is one mechanical commit
    before the merge if he wants the folders to show the line.
*   **N4. What is "master"?** He said "only merge to master once we are happy". The repository's `main` is 212 commits behind
    `engine-v2`, and `engine-v2` has never been pushed (his rule: push only when the Prologue is done, with his go). The
    draft assumes: the rework merges into `engine-v2`; moving `engine-v2` to `main` and pushing stay a separate go.
*   **N5. The working folder is not clean.** 167 entries are uncommitted, most of them card folders under `sprints/cards/`,
    plus two changed files. They must be committed (staged by name) or set aside before the branches are cut. His go is
    needed for that commit.
*   **N6. Fixes to the frozen version while the rework runs.** The draft assumes: word and data fixes from his play-through
    are made in `story/`, compiled, and merged forward; engine fixes go to the rework branch only, unless the frozen game
    cannot be played without one.
*   **N7. Which mechanics do the eight chapters need?** "Stop coding" holds only if the engine has them. Nobody has listed
    them yet (not checked: `story/CHAPTERS.md` was searched for a few words only). The draft proposes a one-page list from
    the chapter outlines before Phase 3, so parts are shaped with them in mind. It builds none of them.
*   **N8. Chapter 1 waits for the merge.** His order was packs, then Chapter 1 "when we have all working in the new system".
    The beat sheet and the words can be written meanwhile; only wiring waits. Confirm.

**The author's answers (30 Nov), as said:**

*   **N1:** "Yes another story within the same rules base and world. Also similar style." The draft's assumption holds.
*   **N2:** "Each game is ok." (a): each game has its own copy of `data/srd/`.
*   **N3:** "Fine." (a) during the work; (b) stays optional.
*   **N4:** "We need to do a commit to master now, then do the two branches." Done 30 Nov: the working folder committed on
    `engine-v2`, `main` fast-forwarded to it (local only, nothing pushed), then `prologue-frozen` and `engine-rework` cut
    from it. The rework merges back into `main` when he is happy.
*   **N5:** "Yes commit." Done with N4. Local-only pictures and sounds under `board/` were left out (docs/WHERE.md).
*   **N6:** "We wait until the rework." No fixes to the frozen version meanwhile; the November review
    (`feedback/november-review.md`) waits for the rework.
*   **N7:** "Ok." The one-page mechanics list is made before Phase 3.
*   **N8:** "We do not do more game work until the engine is done." Stronger than the draft: Chapter 1's beat sheet and words
    wait too.

Technical points still to check, for the review rather than the author:

*   How many of the 234 step tests under `sprints/cards/*/tests/` must keep running on the rework branch. 69 build a stand-in
    engine or map. The draft proposes: those whose subject is deleted are retired with a note, as the suite already does
    (`tests/RETIRED-PINS.md`).
*   Whether `systems/reach.js` and `systems/hint.js`, which decide what A points at, fit the parts contract unchanged.
*   Whether any screen in `pages/` holds a CinderKing idea in code beyond the `keepsake` section. A name search found none;
    the screens were not read line by line.
*   Whether the card pipeline (`sprints/v2pipe.sh:4`, which names the working folder) can point at a second working copy
    with one changed line.

## Critical User Journeys (CUJs)

### CUJ 1: The author plays the Prologue after the rework

*   **Given**: the rework branch, built; his save from the frozen version.
*   **When**: he continues the save and plays to the east road.
*   **Then**: everything stands where it stood, says what it said and looks as it looked; nothing in the save is dropped.

### CUJ 2: Claude places a new barrel in a Chapter 1 cellar

*   **Given**: the kind `barrel` in the core pack; a spot named in the cellar's map file.
*   **When**: one entity is added to the chapter's source and the chapter is compiled.
*   **Then**: the barrel shows, blocks the way, and opens its loot on A. No engine or compiler file changed.

### CUJ 3: A chapter needs something the engine cannot do

*   **Given**: Chapter 1's beat sheet asks for a lever that opens a gate.
*   **When**: Claude writes one card: a new part file to the parts contract, its test on the sample game, one line in the
    word list.
*   **Then**: Qwen writes one new file. `walk.js` is not opened. The card can be queued beside another part's card. The
    lever is then available to every game.

### CUJ 4: A second game starts

*   **Given**: the engine at the merge; a new folder with its own `game.json`, data, maps, pictures and story sources.
*   **When**: the build is run with that folder.
*   **Then**: it starts under its own title and save name, with its own hero. The boundary check and the engine's tests pass
    with no engine change.

### CUJ 5: The author finds a wrong line in the frozen version

*   **Given**: the rework is half done.
*   **When**: the line is fixed in `story/` on the frozen branch and compiled there.
*   **Then**: he sees the fix at once in the frozen game; the same commit is merged forward and compiled on the rework branch.

## Technical Plan (Architecture)

### The line between engine and game

| Engine: no game name in it | Game: CinderKing, or the next one |
|---|---|
| Code: `main.js`, `core/`, `systems/`, `pages/`, `gfx/`, `input.js`, `audio.js`, `hook.js`, `config.js`, `vendor/` | `game.json`: title, save name, start, the hero's id, the files and packs it is made of |
| The word lists (one file): conditions, commands, moments, parts | The data files: cast, items, shops, texts, layouts, audio, overlays, covers, backdrops, battle, defeat, vistas, the animals' kinds |
| The rule code: battle, the hero's numbers, shop, bag | The rule numbers, `data/srd/` (N2) |
| The screens | Which screens the menu lists; their looks (`layouts.json`) and words (`texts.json`) |
| The data checker and the shapes it checks | The packs: a core pack (kinds, shared things) and one pack per chapter |
| The tools: story compiler, map tools, the card kit, the play-through runner | The maps (paintings and Tiled files), pictures, sounds |
| The engine's tests and the sample game | `story/`, `art/`, the game's play-through, snapshots, screenshots, kept saves; the handheld port's name and cover |

Two rules keep the line:

1.  **The boundary check.** A test collects every id in a game's data and fails if one appears in engine code or tools.
2.  **The sample game.** The engine's tests run on it, not on CinderKing. If an engine change needs CinderKing's data to pass
    its test, it is on the wrong side.

### The picture

```text
 story/ (sources)        maps (.tmj: spots, doors,        game.json  data/*.json
        |                 exits, zones, blocks)                |          |
   story compiler  <---- reads spot names ---+                 |          |
        |                                    |                 v          v
        v                                    |          +-------------------+
 packs: core (kinds) + one per chapter       +--------> |   content loader  |  reads what game.json lists
   entities, talks, scenes, quests, books               +---------+---------+
                                                                  |
                                                     world: entities by map (index)
                                                                  |
        keys -> input -> walk --- asks "who is here now?" --------+
                           |                                      |
                           |  moments: enter, refresh, act,       v
                           |  step, frame                 +---------------+
                           +----------------------------> |  parts        |  one small file each:
                                                          |  sprite solid |  what it shows, whether it
                                                          |  person look  |  blocks, what A does,
                                                          |  talk loot    |  what walking into it does
                                                          |  gate lock    |
                                                          |  light patch  |
                                                          |  herd fight   |
                                                          +-------+-------+
                                                                  |
                              runner, talk box, pages, battle, gfx (unchanged)
```

### Words used here

*   **Entity:** one thing placed in the world: a person, a barrel, a gate, a light, a herd. It has an id, a kind, a place
    and, if needed, a condition.
*   **Kind:** a named recipe defined once: which parts an entity of this kind has, and their default values.
*   **Part:** one behaviour, in one engine file. A kind is a set of parts.
*   **Moment:** a point in play the engine announces: a map was entered, the world was worked out again, A was pressed on
    something, a step was taken, a frame passed.
*   **Core pack:** the pack of things shared by all chapters (pick 6).
*   **Sample game:** the tiny second game kept with the engine's tests.
*   **Frozen branch / rework branch:** the current version kept as it is; the branch where this work happens.

### Entities

A pack gets one list, `entities`, in place of `places`, `things`, `gates`, `locks`, `lights`, `patches`, `encounters`, and
of `herds` in `animals.json`. Shape (a sketch, not final):

```text
{ "id": "east-gate",  "kind": "gate",   "at": "brindlemere#east",  "until": "stage:the-restless-crypt:1-5", ... }
{ "id": "kettle-barrel-1", "kind": "barrel", "at": "kettle-cellar#barrel-1", "loot": [...] }
{ "id": "orwyn", "kind": "person", "stands": [ { "when": [...], "at": null },
                                               { "at": "brindlemere#pond-bench", "facing": "down" } ] }
{ "id": "pond-ducks", "kind": "duck", "in": "brindlemere#pond", "count": 3, "seed": 11 }
```

*   **`at` is always `map#name`**, a name in that map's Tiled file, as things and people use today. No pixel or cell
    numbers in a pack: the patch's pixel position (`emit_engine.py:150`) and the herds' cell boxes (`animals.json`) become a
    spot and zones in the map files.
*   **One list per pack, not one file per map.** The brief sketched a section per map. A person can stand on only one map
    at a time, chosen by the first true entry of an ordered list that crosses maps (`core/story.js:110-136`). Splitting by
    map would break that order. So the list is stored once and the loader builds an index by map. "Everything on this map"
    is that index; a future editor or map sheet reads it.
*   **Ids are today's ids.** An entity that was a thing keeps the thing's id; a person keeps the person's. Saves hold those
    ids (`used`, `asked`), so no save version changes.
*   **Order is kept.** Where today's lookups take "the first true entry", the entity's own lists keep that order.

### Kinds and parts

Kinds live in the core pack. A kind names its parts and their defaults; an entity may override a default.

| Part | Does | Replaces today |
|---|---|---|
| `sprite`, `solid` | draws a picture on its spot; blocks or not | `thingsOn` (`story.js:82`) |
| `person` | a walker from the cast, with facing and pose | `placesOn` (:110) |
| `look` | the first true entry of its lines, on A | `entryFor` (:141) and `walk.js:349-384` |
| `talk` | the person's talk, on A | `walk.js:271-347` (the talk rules in `story.js` stay) |
| `loot` | opens the loot screen | things whose script is `open: loot` |
| `gate` | closes a block or an exit until a condition; a line or commands when walked into | `gateAt`, `closedBlocks` (:159, :186); `walk.js:447-490` |
| `lock` | a door's line while locked | `lockFor` (:213) |
| `light` | the map's overlay | `lightFor` (:245) |
| `patch` | a picture over the ground while a condition holds | `patchesOn` (:261), `map.setPatches` |
| `herd` | animals wandering in a zone | `animals.json` herds |
| `fight` | random fights in a zone | `encounterFor` (:329); `walk.js:506-524` |

The built-in kinds `person`, `gate`, `lock`, `light`, `patch` and `fight` have one part each. Kinds a game defines (`barrel`,
`sign`, `chest`, `bookshelf`, `duck`) combine parts.

**The parts contract** (what every part file offers; each is optional):

```text
show(entity, world)   -> what to draw and whether it blocks      (called at the "refresh" moment)
act(entity, world)    -> a script to run, or nothing             (A pressed on it)
step(entity, world)   -> a script, "blocked", or nothing         (the hero walks into or onto it)
frame(entity, world)  ->                                          (only herd uses it today)
```

A part returns scripts in the existing command words. It never draws text or opens a screen itself; the runner does. So
"content runs no code" still holds: parts are engine code, entities are data.

### Moments

Systems and parts listen to a short, fixed list instead of being called by name from `walk.js` and `main.js`:

| Moment | When | Listeners after the rework |
|---|---|---|
| `enter` | a map was entered | triggers (as today, `walk.js:181`) |
| `refresh` | the world must be worked out again (after enter, after a script) | every part's `show`; the HUD |
| `act` | A on what the arrow points at | the entity's parts |
| `step` | the hero tried or took a step | `gate`, `lock`, `fight` |
| `frame` | every frame | `herd`, the hint arrow, the gain pop-ups |

The story triggers the content already uses (`enter`, `win`, `level`, `hurt`, `wear`) are unchanged. The full list of
moments is written into the word list (pick 7). A system that is not in a game's `game.json` is not created, so `main.js`
needs no guards.

### The game says what it is made of

`game.json` gains: `save_key` (CinderKing's stays `cinderking.save`, so saves need no move), the full list of data files
(the loader no longer has its own list), and which optional systems are on (`animals`, `vistas`, `gains`, `hint`). The hero's
id is read from the cast, as `main.js:79` already does. The title in the page and the bundle's name come from `game.json` at
build time. The bag's sections come from the items data.

### The compiler

*   The Prologue's setup moves out of Python into the chapter's sheet (Piece 3 of the approved design, unchanged in aim). Its
    target is now the `entities` list.
*   The compiler takes a game folder; nothing in `tools/story/` names CinderKing's people or places.
*   The word list (conditions, commands, moments, parts) becomes one file that engine, compiler and data checker all read
    (engine rule 5, `docs/designs/engine-v2/DESIGN.md:226`).
*   The pack's version goes from 1 to 2 (pick 3). The engine reads version 2 only after the merge; there is no long-lived
    reader for both.

### Guards

| Guard | Catches | Taken from |
|---|---|---|
| World snapshots: per map, at fixed moments, what `refresh` works out (people, things, closed blocks, patches, light, herds) | an entity placed, shown or blocked differently | the frozen version, once |
| Checkpoint screenshots, compared pixel for pixel | anything that looks different | the frozen version, once |
| The keys-only play-through (`tests/play.mjs`, `story.play.P`) | a broken path through the Prologue | existing |
| Kept saves: every save in the folder loads with nothing dropped | lost progress | saves made on the frozen version |
| The data checker (`game-v2/test/data-check.mjs`) | a pack of the wrong shape | existing, extended for entities and kinds |
| The boundary check | a game name in the engine | new |
| The sample game's play-through | the engine needing CinderKing to run | new |

Animals wander by a seeded random number, so their screenshots are taken with herds stilled, and their snapshot records
kind, count and zone only.

### Branches and working copies

```text
 main (= engine-v2, 30 Nov) --+--> prologue-frozen: the version the author plays; no fixes meanwhile (N6)
                              |
                              +--> engine-rework, in a second working copy: every card of this design
                                       |
                                       +--> one merge into main, when the author is happy (N4)
```

The frozen game keeps being served and deployed to the handheld from the first working copy. The card pipeline and the
suite run in the second. Nothing is pushed.

## Alternatives Considered

### Alternative A: finish the approved pack refactor and stop

*   **Pros**: already budgeted; lowest risk to the Prologue.
*   **Cons**: the eight lists, the hub file and the game names in the engine all stay.
*   **Reason for Rejection**: it does not meet the author's reuse goal, and each Chapter 1 mechanic would again be a card
    through `walk.js`.

### Alternative B: the full gameplay framework (controller, hero's body, chapter rules)

*   **Pros**: the closest to Unreal's own layout; `walk.js` and `main.js` would be redesigned, not thinned.
*   **Cons**: rewrites the two most-changed files (21 and 17 commits); most stand-in tests know their shape; it changes
    timing (fades, when triggers run), where tests are weakest.
*   **Reason for Rejection**: a similar second game does not need it. The sample-game test passes without it.

### Alternative C: one data file per map

*   **Pros**: "everything on this map" is one file; the natural shape for an editor.
*   **Cons**: a person's place is the first true entry of a list that crosses maps; per-map files would split that list and
    need an order rule between files.
*   **Reason for Rejection**: the index by map gives the same view without the order problem. An editor can still write to
    the one list.

### Alternative D: an existing engine or entity library

*   **Pros**: less of our own code.
*   **Cons**: the engine was written to be lean and to run on a 1 GB handheld (`DESIGN.md` §7.5); the card machine, the
    compiler and several hundred tests are built on its shapes.
*   **Reason for Rejection**: it would be a rewrite, and the author asked for the same game with better code.

### Alternative E: a pilot map first, on the working branch

*   **Reason for Rejection**: the author chose a frozen branch and one merge instead ("Not necessary").

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **The handheld.** No new work per frame beyond today's (herds, hint, pop-ups). Entities are indexed once at load and
    worked out at `refresh`. Nothing is created in the frame loop (`DESIGN.md` §7.5). All JSON is 316 KB today against a
    1 MB budget; kinds shrink the packs. Only the device can confirm the frame rate.
*   **Saves.** No id a save holds changes. `SAVE_VERSION` stays 2. The save's name stays `cinderking.save`.
*   **Rollback.** The frozen branch is the rollback. Until the merge nothing the author plays depends on the rework.
*   **Who writes what.** Every line of engine code is written by the local model through cards (the hybrid rule). Claude
    writes the cards, tests, tools, data and this design. Each part is a card of one new file.
*   **Privacy.** Nothing is pushed. A scan for private paths comes before any push, as always.

--------------------------------------------------------------------------------

### Additional Resources

*   [brainstorm.md](./brainstorm.md): the evidence with file and line, the four shapes, the author's answers.
*   [systems-before-ch1/design.md](../systems-before-ch1/design.md): Pieces 1 to 7; this design carries Piece 3 and leaves 5 to 7.
*   [engine-content-picks.md](../systems-before-ch1/engine-content-picks.md): picks 3, 6, 7, 14, 21 are built here; pick 25
    moves from Later to now by the author's answer 1.
*   [engine-v2/DESIGN.md](../engine-v2/DESIGN.md): the engine's ten rules (§4.1) and the handheld's budgets (§7.5).
*   `docs/CHAPTER-PROCESS.md`, `docs/WHERE.md`, `docs/BACKLOG.md`.

### Future Improvements

*   **A map sheet:** one picture per map with every entity labelled, made by a script from the index by map.
*   **An editor** that reads and writes the entities list and the Tiled files.
*   **The engine in its own folder or repository** (N3), once a second game exists.
*   **Shared rule packs** (pick 18, Later).

--------------------------------------------------------------------------------

## Detailed Implementation Plan

Seven phases. Engine files are changed by Qwen cards, one card per file where the table says so; cards on the same file are
queued one after another. Paths are from the repository root. Card counts are guesses. New engine file names are proposals.

### Phase 0. Branches and guards (Claude; no engine code)

| File | Change | Why |
|---|---|---|
| (git) | Commit or set aside the 167 pending entries (N5); cut the frozen branch and the rework branch; add a second working copy | the author's answer 7 |
| `sprints/v2pipe.sh` | Modify (on the rework branch): the working folder it names (:4) becomes the second working copy | cards must land on the rework branch |
| `tests/world-snap.mjs` | Create: writes and compares the world snapshot per map and moment | the main guard once the pack's shape changes |
| `tests/snap/*.json` | Create: golden snapshots from the frozen version | same |
| `tests/shots.mjs`, `tests/shots/` | Create: checkpoint screenshots of the play-through and their comparison | "looks the same" |
| `tests/saves/*.json`, `tests/saves.mjs` | Create: kept saves from the frozen version and the test that loads each | pick 21; "saves load" |
| `tests/boundary.mjs` | Create: no id of a game's data in engine code or tools | keeps the line |
| `game-v2/test/sample/` | Create: the sample game (its `game.json`, data, one small map, a few pictures, its play-through script) | the proof of reuse; the shared stand-in for step tests |
| `tests/run.mjs`, `tests/README.md` | Modify: add the new tests; a `--game` folder | the suite runs on either game |

The boundary check and the sample game fail at this point. Their failures are the work list for Phases 1 and 2.

### Phase 1. Names out (about 6 cards)

| File | Change | Why |
|---|---|---|
| `game-v2/systems/walk.js` | Modify: the hero's id from the cast, not `'rowan'` | Problem 4 |
| `game-v2/systems/actors.js` | Modify: same; the hero's sheet looked up by the cast's hero id | same |
| `game-v2/systems/reach.js`, `hint.js`, `gains.js`, `animals.js` | Modify: same (one card for the four, one line or two each) | same |
| `game-v2/core/store.js` | Modify: the save's name from `game.json` | same |
| `game-v2/hook.js` | Modify: no name fallback | same |
| `game-v2/core/bag.js`, `game-v2/pages/items.js` | Modify: bag sections from the items data, not the word `keepsake` | same |
| `game-v2/data/game.json`, `game-v2/data/items.json` | Modify (Claude): `save_key`; the sections | the data the cards read |
| `game-v2/package.json`, `game-v2/index.html`, `game-v2/index-bundle.html` | Modify (Claude): title and bundle name from `game.json` at build; the build takes a game folder | CUJ 4 |

After this phase the sample game starts under its own name with its own hero.

### Phase 2. Moments, and the game lists its files (about 3 cards)

| File | Change | Why |
|---|---|---|
| `game-v2/core/content.js` | Modify: read the files `game.json` lists; no fixed list; load the optional ones (animals, vistas) here | Problem 4 |
| `game-v2/systems/moments.js` | Create: register a listener for a moment; announce a moment | the hub stops calling systems by name |
| `game-v2/main.js` | Modify: create the systems `game.json` names; no guards; no data loading; the frame list becomes the `frame` moment | Problem 4 |
| `game-v2/systems/walk.js` | Modify: `refresh` announces `refresh`; no direct calls to patches or light | Problem 2 |
| `game-v2/test/data-check.mjs` | Modify (Claude): the new `game.json` fields | bad data is reported, never guessed |

### Phase 3. Entities behind an adapter (about 9 cards)

| File | Change | Why |
|---|---|---|
| `game-v2/core/world.js` | Create: pure functions. Build the entities list from today's pack lists (the adapter); index by map; "the entities on this map that are true now" | Problem 1; the pack on disk does not change yet |
| `game-v2/systems/parts/patch.js`, `light.js`, `herd.js`, `sprite.js` (with `solid`), `look.js`, `loot.js`, `person.js`, `talk.js`, `lock.js`, `gate.js`, `fight.js` | Create, one card each, in this order (least risk first) | each replaces one lookup and one branch |
| `game-v2/systems/walk.js` | Modify, after each part: the matching branch goes; A and the arrows ask the entity's parts | the hub gets thinner |
| `game-v2/core/story.js` | Modify: the eight placement lookups are deleted as their parts land; the talk, reply, journal and trigger rules stay | one owner per thing |
| `game-v2/systems/map.js`, `actors.js`, `animals.js` | Modify: they draw what parts ask for; `animals.js` reads herds from entities | same |
| `sprints/cards/*/tests/` | Retire, with a note in `tests/RETIRED-PINS.md`, the step tests whose subject was deleted; the rest move to the sample game's kit as they are touched | Problem 2 |

After every card: snapshots identical, play-through green.

### Phase 4. Kinds and the core pack (about 3 cards)

| File | Change | Why |
|---|---|---|
| `game-v2/data/story/core.json` | Create (Claude): the kinds (barrel, crate, sign, chest, bookshelf, the animals' kinds) | picks 6 and 14 |
| `game-v2/data/game.json` | Modify (Claude): the core pack listed first | loading |
| `game-v2/core/world.js` | Modify: an entity takes its kind's parts and defaults | Problem 3 |
| `game-v2/core/content.js` | Modify: merge the core pack; an unknown kind stops the game with one clear line | engine rule 8 |
| `game-v2/test/data-check.mjs` | Modify (Claude): every entity's kind exists; every part is in the word list | same |

### Phase 5. The compiler writes entities, for any game (Claude; no cards but one)

| File | Change | Why |
|---|---|---|
| `game-v2/core/vocab.json` | Create: conditions, commands, moments, parts | engine rule 5; today a default in Python |
| `story/sheets/P.json` | Modify: gains the chapter's setup, written as entities, moved out of Python | Piece 3 |
| `tools/story/emit_engine.py` | Modify: the `STAGING` block and the chapter check go; emits `entities`; reads the word list file | Problem 5 |
| `tools/story/compile.py`, `sheet.py`, `conds.py` and their tests under `tools/story/tests/` | Modify: a game folder argument; the setup's reader; golden tests first | any game, any chapter |
| `game-v2/data/maps/brindlemere.tmj` and the other maps with herds | Modify: a spot for the gate's patch; zones for the herds | no positions in packs |
| `game-v2/data/animals.json` | Modify: `herds` removed (kinds stay) | one list |
| `game-v2/data/story/P.json` | Regenerated: pack version 2, `entities` in place of the eight lists | the new shape |
| `game-v2/core/world.js`, `game-v2/core/content.js` | Modify (one card): the adapter is deleted; pack version 2 is required | no second path left behind |

Guard for this phase: snapshots, screenshots, kept saves and the play-through all match. This is the only phase where the
files the game loads change shape.

### Phase 6. The proof and the merge

| File | Change | Why |
|---|---|---|
| `game-v2/test/sample/` | Modify (Claude): a kind CinderKing lacks, placed on its map; the play-through reaches it | goal "a second game runs" |
| (scratch, then deleted) | A throwaway Chapter 1 scene with a new kind on a new map | goal "a new placed thing is data" |
| `docs/ENGINE.md` | Create: the line, the parts contract, the list of moments, how to start a second game | one page a future session reads first; the start of the design bible (pick 22) |
| `docs/WHERE.md`, `docs/BACKLOG.md`, `docs/CHAPTER-PROCESS.md`, `game-v2/README.md`, `tests/README.md` | Modify: what moved and what the chapter process now assumes | the documents stay true |
| `PROVENANCE.md` | Modify: rows for changed data files | the standing rule |
| (git) | The author plays the rework branch on the PC and the handheld; on his word, the merge (N4) | answer 7 |

### Verification Plan

*   **Build**: `npm run bundle` and `npm run ship` in `game-v2/`, for CinderKing and for the sample game.
*   **Unit tests**: `python3 -m pytest tools/story/tests` (the compiler, golden tests first); each card's step test, red on
    the tree and green with the reference, as today.
*   **Data**: `node game-v2/test/data-check.mjs` on both games.
*   **Same game**: `node tests/run.mjs --v2 --game game-v2 --only story` (the keys-only play-through); `tests/world-snap.mjs`
    and `tests/shots.mjs` against the frozen version's files; `tests/saves.mjs`.
*   **Reuse**: `tests/boundary.mjs`; the sample game's play-through; the throwaway Chapter 1 scene.
*   **Regression**: the full step-test run after every landing (the cards-same-file rule), less the retired ones.
*   **The device**: 60 fps and one press per press on the RG40XXV, before the merge.
*   **Done when**: every goal's measure holds on the rework branch, and the author has played it and said so.

--------------------------------------------------------------------------------

*Drafted with EGM*
