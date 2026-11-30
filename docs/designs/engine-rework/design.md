# Engine and game apart: lifting the engine

*   **Author:** Claude, for the author (Carlos)
*   **Status:** Draft 4. Half 1 approved by the author 30 Nov ("yes"; record: docs/design-records/engine-rework.md). Half 2 moved to its own design.
*   **Date:** 2026-11-30
*   **Brief:** [brainstorm.md](./brainstorm.md)
*   **Reviews:** [consolidated_review_report.md](./review/consolidated_review_report.md) (Draft 1),
    [critic_rereview_report.md](./review/critic_rereview_report.md) (Draft 2),
    [readiness_rereview_report.md](./review/readiness_rereview_report.md) (Draft 3)
*   **Builds on:** [systems-before-ch1/design.md](../systems-before-ch1/design.md) (approved 29 Nov) and
    [engine-content-picks.md](../systems-before-ch1/engine-content-picks.md) (the author's picks)

All paths are from the repository root, except in the table "What a game folder must hold". Line numbers are those of
commit 9344e2c. Guesses are marked "(guess)". No code or data was changed to write this.

--------------------------------------------------------------------------------

## Overview

The author's aims, in his words: "My main objective is to lift and shift this engine to another place. And to get closer to
both the concepts of Pokemon (small code, lots of content going through it) and Unreal (engine behind the game, the other
things behind it)."

"To lift" here means: to run a second game on the same code, with no change to that code.

Two things are lifted, one after the other. Each is merged on its own, after a test on the handheld.

*   **Half 1, lift the engine.** This design. CinderKing's names leave the engine code. One folder is "the game", and a
    build tool takes it. A small sample game, with its data written by hand, runs on the same engine code.
*   **Half 2, the compiler for any game.** Its own design, not written yet, at `docs/designs/compiler-any-game/`. This
    document says what it must deliver and lists what the reviews found that it must answer.

Chapter 1 starts only after Half 2 is merged. A one-page list of the mechanics the eight chapters need is written first.

This design does not change how the engine places things on a map. Draft 1 did; that is recorded under Alternatives.

### Phases at a glance

| Half | Phase | What | Who | Cards | Sessions |
|---|---|---|---|---|---|
| 1 | 1.0 | The mechanics list; the frozen build; the kept saves; the sample game; the data checker for any game folder; the boundary check | Claude | 0 | 1 |
| 1 | 1.1 | Names out of the engine | Qwen, then Claude for the tests | 4 | 1 |
| 1 | 1.2 | The build tool | Claude | 0 | 0.5 |
| 1 | 1.3 | The handheld test, then merge 1 | the author, Claude | 0 | 0.5 |
| 2 | (own design) | The compiler for any game; the handheld test; merge 2 | Claude | 0 (guess) | 7 |

Ten sessions: three for Half 1, seven for Half 2. A session is one working session of Claude with the card queue running.
The numbers are guesses. Half 2's design is written and reviewed while Half 1's cards are being built.

## Words used here

Glossaries that exist and are not repeated: [systems-before-ch1/design.md, "Words used here"](../systems-before-ch1/design.md)
(pack, sheet, draft, entry, spot, reply) and [engine-v2/DESIGN.md, section 2](../engine-v2/DESIGN.md).

*   **Qwen:** the local model (Qwen3.6-35B) that writes the game's code.
*   **Hybrid rule:** every line of game code is written by Qwen; Claude writes plans, tests, tools and data.
*   **Card:** one change to the engine, given to Qwen as numbered steps. Each step has a page of instructions and a
    **step test**, which fails on the code as it is and passes with the card's reference code.
*   **Card pipeline:** the script `sprints/v2pipe.sh`. When a card has **landed** (every step passed), it copies the
    card's files into `game-v2/`, runs the older tests and commits.
*   **Cards-same-file rule:** two cards that change the same file are never queued together.
*   **Review test:** one of the 52 files `game-v2/test/review/r*.mjs`. The card pipeline runs all of them after a card.
*   **The hook:** `game-v2/hook.js`, the object `window.__game` that tests use to read and drive the game.
*   **The handheld:** the ANBERNIC RG40XXV. **The Powerboat port:** the folder outside the repository that runs a built
    game on the handheld, in the Powerboat runtime.
*   **Game folder:** a folder holding `data/` and `assets/`: what the engine loads.
*   **Kept save:** a save file stored in the repository that every later build must still load.
*   **Frozen version:** the game at commit 9344e2c, branch `prologue-frozen`.
*   **Piece N:** a part of the approved design `systems-before-ch1`. **Pick N:** a row of the author's picks table.

## The Problem

**P1. The engine cannot be lifted, because it carries CinderKing's names.**

| Where | What |
|---|---|
| `game-v2/systems/walk.js` (9), `actors.js` (11), `reach.js` (2), `animals.js`, `hint.js`, `gains.js` (1 each) | the hero's id `'rowan'`, 25 times; also in names: `stepRowan` (`walk.js:35`), `rowanOutfit` (`actors.js:16`), variables `rowan` (`walk.js:225`, `:277`, `:413`) |
| `game-v2/hook.js:76`, `:239` | the hero's name as a fallback; his id |
| `game-v2/pages/gear.js:84` | the layout keys `rowan` and `rowan_scale` |
| `game-v2/core/store.js:4` | the save's name, `cinderking.save` |
| `game-v2/package.json`, `game-v2/index-bundle.html:20`, `tests/run.mjs:58`, `game-v2/test/review/r13-ship.mjs:14` | the bundle's name, `CinderKing` |
| `game-v2/index.html`, `game-v2/index-bundle.html` | the page title |
| `game-v2/test/data-check.mjs:22`, `:58`, `:72`; `tests/lib/v2play.mjs:65`, `:73` | the hero's id and name; one shop's id |

**P2. There is no way to point the engine at another game.** The `ship` command copies `game-v2/` itself
(`game-v2/package.json`). The data checker has one folder for both the engine's code and the game's data
(`data-check.mjs:10`, `:79`, `:140`).

**P3. Nothing says what a game must supply.** The loader, the data checker and the code each know a part of it.

**P4. Nobody has listed what the later chapters need from the engine.**

**P5. The compiler holds CinderKing too** (an old build outside the repository, the Prologue in Python, the hero's
name, no new quests). That is Half 2.

## Goals

Half 1, this design:

*   **G1. Same game.** The keys-only play-through passes unchanged; every kept save loads with nothing dropped.
*   **G2. No game name in the engine.** The boundary check passes on the JavaScript.
*   **G3. The engine lifts.** The sample game is built from its own folder and played through by keys, with no engine
    file changed for it.
*   **G4. The mechanics are known.** `docs/designs/engine-rework/mechanics.md` exists before any card is queued.
*   **G9. The handheld is unchanged.** On the RG40XXV the built game runs at 60 frames a second, each button press counts
    once, and the Prologue plays from a kept save. Checked before the merge.

Half 2, to be confirmed by its own design (G5 to G8, below, "Half 2").

## Non-Goals

*   **Changing how things are placed on a map.** No entities, parts or moments. The pack's shape and version do not
    change. `walk.js` and `main.js` are not rewritten.
*   **Any change to the compiler or to `story/`.** Half 2.
*   **An editor** ("in the future"), **live preview** (pick 10, No), **a content browser** (pick 11, Later).
*   **Other screen sizes, rule systems or a party.** N1: "another story within the same rules base and world".
*   **A separate folder or repository for the engine** (N3).
*   **Fixes to the frozen version** (N6), **Chapter 1 content** (N8).
*   **Building the listed mechanics.** They are built when a chapter needs them, one card each.

## Decisions

The author's, 30 Nov:

*   **The shape:** the smaller version. "lets take the smaller version now."
*   **Two halves:** "I recommend two halves with a test on the anbernic."
*   **The split of the designs:** "yes." Half 1 is fixed and approved now. Half 2 gets its own design, with its own
    brainstorm, draft and review, written while Half 1 is built.
*   **The time box:** ten sessions, three for Half 1 and seven for Half 2. It stays after the split.
*   **Chapter 1** waits for Half 2's merge.
*   **Piece 2** (fixed ids) is in; it belongs to Half 2.
*   **"The engine is done"** means every Goal's measure passes.
*   **N1:** "Yes another story within the same rules base and world. Also similar style."
*   **N2:** "Each game is ok." Each game has its own copy of the rule numbers.
*   **N3:** "Fine." The engine stays in `game-v2/`.
*   **N4, N5:** done. `main` holds commit 9344e2c (local, not pushed); the branches `prologue-frozen` and `engine-rework`
    exist.
*   **N6:** "We wait until the rework." **N7:** "Ok." **N8:** "We do not do more game work until the engine is done."

Made in this draft:

*   **D1. `keepsake` stays in the engine.** It is an item kind, like `weapon` (`game-v2/core/bag.js:88`), not a
    CinderKing id, and the second game shares the world.
*   **D2. The data-file list stays in the loader** (`game-v2/core/content.js:25`). The sample game supplies every listed
    file.
*   **D3. Build files are Claude's:** `package.json`, the two HTML pages, `tools/build.mjs`. Engine `.js` files are
    changed only by cards.

| Choice | Taken | Not taken, and why |
|---|---|---|
| Where a game is chosen | at build time: the build copies one game's `data/` and `assets/` | a data root read at load time: it would change about ten paths in the engine for no gain on the handheld |
| The save's name | a `save_key` field | derived from the title: a renamed game would lose its saves |

## Open Questions

None for Half 1. Half 2's are listed under "Half 2".

## Critical User Journeys (CUJs)

### CUJ 1: The author plays the Prologue after Half 1

*   **Given**: the `engine-rework` build on the handheld; a kept save.
*   **When**: he continues the save and plays on.
*   **Then**: nothing differs from the frozen version; 60 frames a second; each press counts once.

### CUJ 2: A second game starts

*   **Given**: a folder with its own `data/` and `assets/`, as "What a game folder must hold" says.
*   **When**: `node tools/build.mjs --content <folder> --out <dir>` is run.
*   **Then**: the built game starts under its own title and save name, with its own hero.

### CUJ 3: A chapter needs something the engine cannot do

*   **Given**: the mechanics list marks "bump fight" as "a new command word".
*   **When**: Claude writes one card: the word's handler and its step test on the sample game.
*   **Then**: Qwen changes one file. The word is then there for every game.

## Technical Plan (Architecture)

### The boundary between engine and game

| Engine: no game name in it | Game |
|---|---|
| Code: `game-v2/main.js`, `config.js`, `input.js`, `audio.js`, `hook.js`, `core/`, `systems/`, `pages/`, `gfx/`, `vendor/` | the game folder: `data/`, `assets/` |
| The engine's own pictures: `assets/fonts/` (`config.js:44-45`) and four HUD icons, `assets/ui/pin.png`, `coin.png`, `heart.png`, `star.png` (`pages/hud.js:68-83`) | every other picture and sound |
| The rule code and the item kinds | the rule numbers, `data/srd/` |
| `tools/build.mjs`, the data checker | the game's play-through and kept saves |
| The engine's tests and the sample game | |
| The compiler, `tools/story/` (after Half 2) | `story/`, `art/` (the compiler's input) |

CinderKing's game folder is `game-v2/`. The sample game's is `game-v2/test/sample-game/`. One flag, `--content <game
folder>`, names it for `tools/build.mjs` and `game-v2/test/data-check.mjs`. `tests/run.mjs --game` keeps its meaning: a
folder that can be run.

### What a game folder must hold

Paths in this table are inside the game folder. The data checker tests every row. The sample game is built from it.

| What | Rule |
|---|---|
| `data/game.json` | `game: 1`; `title`; `save: 2`; `save_key` (new: a non-empty string); `start.at` as `map#place`; `start.facing`; `start.home`; `start.gold`; `start.hero` with `name`, `cls`, `stats` (six), `speed` (`core/state.js:14-18`); `files`; `maps` (ids); `packs` (each a chapter and a file). Optional: `xp_first` |
| The files `game.json` lists | all eleven: cast, items, shops, texts, layouts, audio, overlays, covers, backdrops, battle, defeat. The first seven carry a version key of their own name, set to 1 (`core/content.js:25-26`). Optional: animals, vistas |
| `data/srd/` | `rules.json`, `items.json`, `monsters.json` |
| `data/maps/<id>.tmj` | one per id in `maps`. A map property `id` equal to the file's id (`core/tiled.js:13-16`; `core/content.js:290`). A `ground` picture layer, a `walk` tile layer, an optional `over` layer. Objects of type door, exit, block, zone, spot or counter; a door has an `out` property, two whole numbers `"x,y"` (`core/tiled.js:8-121`) |
| Each pack | `pack: 1`, and the keys CinderKing's pack has today |
| `data/cast.json` | `cast: 1`; `frame` (`w`, `h`, `count`, `feet`, `stand`, `walk`); the hero's `id`, `name`, `portrait`, `moods`; his `sheets` keyed `<hero id>-<n>`; `outfits.armor` (a number for `none` and for each armour weight) and `outfits.shield` (`core/hero.js:234-249`); `battle.scale` (`systems/battle.js:170`); each person's `name`, `sheet`, `portrait`, `moods` |
| Pictures | a picture named `folder:name` in data is `assets/folder/name.png` (`systems/actors.js:163`, `pages/parts.js:136`); a portrait is `<portrait>-<mood>.png` |
| `data/texts.json`, `data/layouts.json` | every key that `pages/*.js`, `systems/battle.js` and `systems/defeat.js` read; the data checker works this list out from that code (`data-check.mjs:79-90`) |
| The engine's own pictures | not needed in the game folder; the build supplies them. A game may replace one by shipping the same path |

### How a game is built

```text
 engine code  --bundled, global name "Game"-->+
 vendor/, the engine's own pictures --------->+--> node tools/build.mjs --content <game folder> --out <dir>
 the game folder's data/ and assets/ -------->+
                                                   <dir>/index.html          (the bundle page, the game's title)
                                                   <dir>/index-bundle.html   (the same page)
                                                   <dir>/dist/game.js
                                                   <dir>/vendor/  <dir>/assets/  <dir>/data/
```

*   The engine's code needs no path change. It already reads `data/…` and `assets/…` beside the page it runs in.
*   The tool finds esbuild as `tests/run.mjs:54-58` does: `$ESBUILD`, else `game-v2/node_modules/.bin/esbuild`.
*   The title: the text between `<title>` and `</title>` in `game-v2/index-bundle.html` is replaced by `title` from the
    game's `data/game.json`.
*   `npm run ship` runs the tool with `--content . --out ship`, so `game-v2/ship/` has the layout above, as
    `r13-ship.mjs` expects. `npm run bundle` runs it with `--bundle-only` and writes only `game-v2/dist/game.js`.
*   `tests/run.mjs --v2 --game <dir> --bundle` runs a built folder; it needs `index-bundle.html` and `dist/game.js`.
*   CinderKing still runs unbundled from `game-v2/index.html` during development. That page keeps its module script.

### The save's name

`game-v2/core/store.js` loses the constant `SAVE_KEY`. All three functions take the content and read
`content.game.save_key`:

```text
hasSave(storage, content)                 was hasSave(storage)
writeSave(state, storage, when, content)  was writeSave(state, storage, when)
readSave(storage, content)                unchanged
```

Callers: `pages/title.js:166`, `pages/menu.js:319` and `hook.js:391` pass `engine.content`; `main.js:374` and
`hook.js:396` are unchanged. `core/content.js` stops with one line naming `data/game.json` and `save_key` when the field
is missing or empty. CinderKing keeps `cinderking.save`, so no save moves. The save's contents do not change.

### The hero's id

One source: `engine.content.cast.hero.id` (already used at `main.js:79`, `:157`, `:350`).

*   Every `'rowan'` string reads it.
*   Names change: `stepRowan` to `stepHero`, `rowanOutfit` to `heroOutfit`, variables `rowan` to `hero`.
*   `hook.js:76` becomes `name: hero.name`. The name is always there: `start.hero.name` is a required field.
*   The Gear layout's keys become `layouts.gear.hero` and `layouts.gear.hero_scale`.

### The boundary check

One test, `lift.boundary`, in `tests/lift.mjs`.

*   **Words looked for**, from a game folder: the hero's id and name; every person's id; the title; the save name; the
    old bundle name `CinderKing`. And, when six letters or longer: map ids, quest ids, shop ids, the game's own item ids.
    The check runs with CinderKing's words and with the sample game's.
*   **How a file is read.** One pass finds comments and strings together, as the pattern at `data-check.mjs:86` does, so
    that `//` inside a string is not taken for a comment. Only the comments are blanked. Strings, names and regular
    expressions stay and are searched. In the HTML pages, `<!-- -->` comments are blanked. `package.json` has no comments;
    all of it is searched.
*   **A match** is the word as a whole word, in any case. A name such as `rowanOutfit` is not a whole word, so the two
    renames above are checked by the cards' step tests instead.
*   **Files read:** `game-v2/*.js`, `core/`, `systems/`, `pages/`, `gfx/`, `index.html`, `index-bundle.html`,
    `package.json`, `game-v2/test/data-check.mjs`, `tests/lib/*.mjs`, `tools/build.mjs`.
*   **Files not read:** `game-v2/data/`, `assets/`, `dev/`, `vendor/`, `node_modules/`, the other tests, `tools/story/`.
*   **Allow-list:** `tests/boundary-allow.txt`, one line each: word, file, reason. It starts empty. A line that matches
    nothing fails the check.

### The data checker

`game-v2/test/data-check.mjs` gets two folders in place of one (`:10`).

*   **ENGINE:** the folder above the script, `game-v2/`. The code it reads (`:79`, `:140`) comes from here.
*   **CONTENT:** `--content <game folder>`, by default the same as ENGINE. The data and pictures come from here.
*   A picture passes when it is in CONTENT or in ENGINE. So the four HUD icons and the font (`:28`, `:219-225`) need not be
    in a game's folder.
*   The hero's id and name come from the cast and `game.json`; every shop is checked, not one by name (`:22`, `:58`, `:72`).
*   It checks each row of "What a game folder must hold".

### The sample game

`game-v2/test/sample-game/`, with `data/` and `assets/` only. It is the engine's own test data (`docs/WHERE.md`:
`game-v2/` holds the game's code "and its own tests").

| | |
|---|---|
| Title, save name | "The Sample Road"; `sample.save` |
| Hero | id `tamsin`, name "Tamsin" |
| Maps | `sample-hall` and `sample-yard`, joined by a door (card 1's step test goes through it) |
| Person | `keeper-wren`, in the hall, with a talk that gives the quest |
| Quest | `sample-errand`, two steps: fetch the thing from the chest; bring it back |
| Fight | one creature, in a zone of the yard |
| Chest | a thing in the yard that opens the loot screen with one item |
| Pack | `data/story/S.json`, written by hand with the keys and layout the compiler writes (`tools/story/emit_engine.py:32-33`, `:2577-2578`), so that Half 2 can compare its own output with it |
| Pictures | copies of library pictures: a hero sheet, one person, one creature, two painted rooms, a chest |

Its save name differs from CinderKing's, so both can be served from one address without sharing a save.

**The sample play-through, `lift.sample.play`.** `tests/run.mjs` drives one folder (`:47`, `:101`), so this test builds
the sample game into a temporary folder and starts its own browser session on it. Steps and checks, all through the hook:

1.  Boot; New game. The hero's id is `tamsin`.
2.  A on `keeper-wren`: the talk plays; the quest `sample-errand` is on.
3.  Through the door: the map is `sample-yard`.
4.  Walk in the zone until a fight starts; win it. XP has risen.
5.  A on the chest: the loot screen opens; take the item. The bag holds it.
6.  Back through the door; A on `keeper-wren`: the item is taken; the quest is done.
7.  Save from the menu; reload the page; Continue. The map and the hero's cell are as saved, and the store holds
    `sample.save`, not `cinderking.save`.

### The mechanics list

`docs/designs/engine-rework/mechanics.md`, one page, from `story/CHAPTERS.md` and the chapter outlines. One row per
mechanic: the chapter, and one mark.

*   **Data today.** Example: a lever that opens a gate is `set-flag` and a gate's `until`.
*   **A new command word:** one card adds a handler to the table the runner reads (`game-v2/main.js:60-209`;
    `game-v2/systems/runner.js:25-38`).
*   **Needs its own small design:** the command table cannot express it.

### Guards

| Guard | Catches |
|---|---|
| The keys-only play-through (`tests/play.mjs`) | a broken path through the Prologue |
| Kept saves | lost progress |
| The data checker, on both games | a game folder that breaks the table above |
| The boundary check | a game name in the engine |
| The sample play-through | the engine needing CinderKing |

**Kept saves.** Eight saves are made once, on the first commit of `engine-rework`, where the code equals the frozen
version. `tests/run.mjs` gets a `--save-at <folder>` option (added to its list of options that take a value, `:41`) and
hands it to `tests/play.mjs`. After each step below, the play-through saves through the hook and writes the stored text
of `cinderking.save`, as it is, to the file.

| # | After the play-through step (`tests/play.mjs`) | File in `tests/saves/` |
|---|---|---|
| 1 | `Rowan outside his door` (`:189`) | `P-1-start.json` |
| 2 | the first `the find: <id>` (`:246`) | `P-2-search.json` |
| 3 | `the chest` (`:254`) | `P-3-chest.json` |
| 4 | `the Ham Thief in the cellar` (`:298`) | `P-4-ham-thief.json` |
| 5 | `the storm scene` (`:305`) | `P-5-storm.json` |
| 6 | `the bed, the night and the morning line` (`:320`) | `P-6-morning.json` |
| 7 | `Maren's hand-over` (`:326`) | `P-7-road-open.json` |
| 8 | `the Chapter 1 cover` (`:331`) | `P-8-end.json` |

*   **The strict check**, `lift.saves.<name>`, runs in Node without the game. `readSave` is given the file. `dropped`
    must be empty, and the state it returns must equal the file's, leaving out the time stamp.
*   **The loose check**, `lift.saves.load`, runs in the browser. The hook loads each save; the map and the hero's cell
    match the file. The hook's own save is not compared: it stamps the time and stores the random seed again
    (`hook.js:389-392`).

### Tests during the rework

*   **A new suite part, `lift`** (`tests/lift.mjs`), run only with `--v2`. It is added where the v2 parts are listed
    (`tests/run.mjs:76`). Its ids: `lift.boundary`, `lift.saves.<name>` (eight), `lift.saves.load`, `lift.sample.data`,
    `lift.sample.play`. Each is added to `tests/v2-status.json` with the status `new`, or the run is refused.
*   **Not yet due.** A status alone does not stop a failure (`tests/run.mjs:131-148`). So a test that is not due says so
    itself: it throws the suite's `Wait`, which the runner reports as WAIT. `lift.boundary` and `lift.sample.play` wait
    while `tools/build.mjs` does not exist. They are due from Phase 1.2. The other ids pass from Phase 1.0.
*   **Tests a card breaks are repaired, not left.** After a card lands, the card pipeline prints the older tests that
    now fail and commits all the same (`sprints/v2pipe.sh:12-15`). Before a card is queued, Claude runs its reference
    code against every landed step test and all 52 review tests, and lists each failure in the card's overview with what
    will be done: the test is edited by Claude right after the landing, or it is retired.
*   **Retiring a step test.** The card pipeline skips only the step tests named in `sprints/v2-superseded.txt`
    (`v2pipe.sh:12`). A test goes on that list only when the card's overview names its replacement, with a line in
    `tests/RETIRED-PINS.md`. A review test cannot be retired that way (`v2pipe.sh:13`); it is edited.
*   **Stand-in engines.** 69 step tests build their own small engine or map (counted 30 Nov by searching the step tests
    for `fakes`, `stand-in` and `current()`). A stand-in that lacks the hero in its cast, or `save_key` in its
    `game.json`, is given one; it is not retired.
*   **The review tests.** A new `game-v2/test/review/README.md` lists each of the 52 as engine or game. None moves:
    CinderKing's data stays in place.

### Branches

```text
 main (9344e2c) --+--> prologue-frozen: built once into ~/Work/CinderKing-frozen/; the author plays that build
                  +--> engine-rework: checked out in the main folder
                           +--> merge 1 into main: Half 1's Goals pass, the handheld test passes, the author says go
                           +--> merge 2 into main: Half 2, by its own design
```

*   The frozen build is made without changing the checkout: `git archive prologue-frozen game-v2` is unpacked into a
    temporary folder, `npm run ship` is run there with `$ESBUILD` pointing at the main folder's esbuild, and the `ship/`
    folder is copied to `~/Work/CinderKing-frozen/`.
*   `sprints/v2pipe.sh` is not changed. It commits to the branch that is checked out, so `engine-rework` stays checked
    out while cards run.

## Risks and Mitigations

| # | Risk | How it is handled |
|---|---|---|
| 1 | The rework runs long while all game work is stopped (N8) | Ten sessions: three for Half 1, seven for Half 2. **Kill point, Half 1:** the end of session 4. If G1 to G4 and G9 do not pass by then, work stops and the author is shown what blocks. **Kill point, Half 2:** the end of session 10; see "Half 2" |
| 2 | Half 2 is bigger than seven sessions | Its own design sizes it before it starts. That design is written while Half 1's cards run, so it costs no session of waiting |
| 3 | A card breaks older tests, as card V2MP did | The reference code is run against every landed step test and review test before the card is queued; each failure has a named repair |
| 4 | A card is too big for Qwen | Four cards, each step one file; the hero-id change is split in three |
| 5 | A step test is retired and nothing covers its subject | No retirement without a named replacement |
| 6 | The bundle's new name breaks the Powerboat port's launcher | The launcher is changed in Phase 1.2 and tried on the device in Phase 1.3 |
| 7 | The boundary check matches an innocent word | Short ids are left out; the allow-list needs a reason per line and fails on a stale line |
| 8 | The second game needs something the sample game did not | Accepted. The sample game proves the lift, not every future need |
| 9 | "Stop coding for this game" is read as a promise of no cards ever | It is not one. Content needs no code. A new kind of play is one card, built once for every game; the mechanics list says which are coming |

## Alternatives Considered

### Alternative A: the full entity model (Draft 1)

One list of entities, each of a kind made of parts; systems listening to moments; kinds merged at run time; positions
moved into the map files.

*   **Pros**: a new placed mechanic is one new file; "everything on this map" is one view; ready for an editor.
*   **Cons**: ids for records that have none, a merge rule for people across chapters, a part registry, about eleven cards
    one after another on `walk.js`; the play-through and five test files read the old lists directly.
*   **Reason for Rejection**: no stated goal fails without it; the author chose the smaller version.

### Alternative B: finish the approved pieces and stop

*   **Pros**: least work.
*   **Cons**: the names stay in the engine; no second game can be built or proved.
*   **Reason for Rejection**: it does not meet "lift and shift".

### Alternative C: the full gameplay framework (controller, hero's body, chapter rules)

*   **Pros**: `walk.js` and `main.js` redesigned.
*   **Cons**: rewrites the two most-changed files; changes timing where tests are weakest.
*   **Reason for Rejection**: a second game of the same rules does not need it.

### Alternative D: placed things as objects in the Tiled map files

*   **Pros**: the map file holds everything on the map; Tiled is the editor.
*   **Cons**: the map machine writes those files; conditions and lines would leave the approved drafts.
*   **Reason for Rejection**: it breaks "one source per text".

### Alternative E: an existing engine or library

*   **Pros**: less of our own code.
*   **Cons**: a rewrite; the cards, compiler and tests are built on this engine's shapes.
*   **Reason for Rejection**: the author asked for the same game with better code.

### Alternative F: engine and compiler in one design, one merge (Drafts 2 and 3)

*   **Pros**: one document; one handheld test.
*   **Cons**: the engine's lift, which is small and sure, waited on the compiler, which three reviews found larger each
    time.
*   **Reason for Rejection**: the author split them: two halves, two designs, two merges.

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **The handheld.** No engine work is added per frame or at load. Data is 316 KB against the 1 MB budget of
    [engine-v2/DESIGN.md §7.5](../engine-v2/DESIGN.md).
*   **Saves.** No id a save holds changes. The save's version stays 2 and its name stays `cinderking.save`.
*   **Rollback.** `prologue-frozen` and its build. Half 1 can be reverted as one merge.
*   **Privacy and security.** Nothing is pushed. The build tool reads only the engine's folder and the game folder it is
    given, and writes only under `--out`.

## Additional Resources

*   [review/](./review/): the stage reports. [brainstorm.md](./brainstorm.md): the evidence.
*   [CHAPTER-PROCESS.md](../../CHAPTER-PROCESS.md), [WHERE.md](../../WHERE.md), [BACKLOG.md](../../BACKLOG.md).

## Future Improvements

*   **One list per map.** The useful core of Alternative A: each map's contents as one list, the way a Pokemon map or an
    Unreal level holds its own things, in a shape an editor can read and write. It can be built on top of this design.
*   **An editor**, and before it a read-only map sheet.
*   **The engine in its own folder or repository**, once a second game exists.
*   **The optional data files declared by the game** instead of listed in the loader.

--------------------------------------------------------------------------------

## Detailed Implementation Plan: Half 1

Who changes what: a row marked (card N) is engine code, written by Qwen. A row marked (Claude) is a test, a tool, data or
a document. Cards run one after another. There are four.

The "Why" column names a Problem (P1 to P4) or a Goal (G1 to G9) of this document.

### Phase 1.0. The list, the guards, the sample game

Claude; no cards.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 1.0.1 | `docs/designs/engine-rework/mechanics.md` | (Claude) | Create the mechanics list | G4 |
| 1.0.2 | `~/Work/CinderKing-frozen/` | (Claude) | Build the frozen version there, as "Branches" says. Point the :9988 server and the Powerboat port at it | G1 |
| 1.0.3 | `tests/run.mjs`, `tests/play.mjs` | (Claude) | Add the `--save-at <folder>` option | G1 |
| 1.0.4 | `tests/saves/P-1-start.json` to `P-8-end.json` | (Claude) | Create the eight kept saves with `--save-at` | G1 |
| 1.0.5 | `game-v2/data/game.json` | (Claude) | Add `"save_key": "cinderking.save"`. The engine ignores it until card 4 | P1 |
| 1.0.6 | `game-v2/data/layouts.json` | (Claude) | Add `gear.hero` and `gear.hero_scale` beside `gear.rowan` and `gear.rowan_scale` | P1 |
| 1.0.7 | `game-v2/test/data-check.mjs` | (Claude) | Split ENGINE from CONTENT; add `--content`; read the hero from the data; check every shop; check each row of "What a game folder must hold" | P2, P3 |
| 1.0.8 | `tests/lib/v2play.mjs` | (Claude) | Read the hero's name from the game's data (lines 65, 73) | P1 |
| 1.0.9 | `game-v2/test/sample-game/data/`, `game-v2/test/sample-game/assets/` | (Claude) | Create the sample game | G3 |
| 1.0.10 | `tests/lift.mjs`, `tests/boundary-allow.txt` | (Claude) | Create the `lift` part and the empty allow-list | G1, G2, G3 |
| 1.0.11 | `tests/run.mjs`, `tests/v2-status.json`, `tests/README.md` | (Claude) | Add the `lift` part and its ids; describe them | G1 |
| 1.0.12 | `game-v2/test/review/README.md` | (Claude) | Create the list of the 52 review tests, each marked engine or game | G2 |
| 1.0.13 | `PROVENANCE.md` | (Claude) | Add rows for the sample game's pictures | G3 |

### Phase 1.1. Names out

Four cards, then Claude's repairs to the tests each card breaks.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 1.1.1 | `game-v2/systems/walk.js`, `game-v2/systems/reach.js` | (card 1) | Replace `'rowan'` with the cast's hero id. Rename `stepRowan` to `stepHero` and the variables `rowan` to `hero` | P1 |
| 1.1.2 | `game-v2/systems/actors.js` | (card 2) | Replace `'rowan'` with the cast's hero id. Rename `rowanOutfit` to `heroOutfit` | P1 |
| 1.1.3 | `game-v2/systems/hint.js`, `gains.js`, `animals.js`, `game-v2/hook.js`, `game-v2/pages/gear.js` | (card 3) | Replace `'rowan'` with the cast's hero id. Change `hook.js:76` to `name: hero.name`. Read `L.hero` and `L.hero_scale` in `gear.js` | P1 |
| 1.1.4 | `game-v2/data/layouts.json` | (Claude) | Remove `gear.rowan` and `gear.rowan_scale`, after card 3 has landed | P1 |
| 1.1.5 | `game-v2/core/store.js`, `game-v2/core/content.js`, `game-v2/pages/title.js`, `game-v2/pages/menu.js`, `game-v2/hook.js` | (card 4) | Change the three save functions and their callers. Make `content.js` require `save_key` | P1 |
| 1.1.6 | `game-v2/test/review/r26-store.mjs` | (Claude) | Change its calls to the new signatures (lines 29, 33, 49) | G1 |
| 1.1.7 | `game-v2/test/review/r15-tiled-content.mjs` | (Claude) | Add `save_key` to its stand-in `game.json` (line 68) | G1 |
| 1.1.8 | `sprints/cards/v2-walk-a/tests/step-522.mjs` | (Claude) | Add `save_key` to its stand-in `game.json` (line 18) | G1 |
| 1.1.9 | `sprints/cards/*/tests/step-704.mjs`, `step-821.mjs`, `step-869.mjs` | (Claude) | Replace the `SAVE_KEY` import with the save name of the test's own content | G1 |
| 1.1.10 | every other hit of the search below | (Claude) | Edit it, or retire it in `sprints/v2-superseded.txt` and `tests/RETIRED-PINS.md` with its replacement named | G1 |

The search for rows 1.1.6 to 1.1.10, run over `sprints/cards/*/tests/` and `game-v2/test/review/` before card 4 is
queued: `SAVE_KEY`, `cinderking.save`, `hasSave(`, `writeSave(`, `loadContent(`. Steps 640 and 700 are already in
`sprints/v2-superseded.txt`.

### Phase 1.2. The build tool

Claude; no cards.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 1.2.1 | `tools/build.mjs` | (Claude) | Create the build tool, as "How a game is built" says | P2 |
| 1.2.2 | `game-v2/package.json` | (Claude) | Make `bundle` and `ship` run the build tool. Rename the package to `engine-v2` | P1, P2 |
| 1.2.3 | `game-v2/index-bundle.html` | (Claude) | Call `Game.start()` (line 20). Change the title to a neutral one | P1 |
| 1.2.4 | `game-v2/index.html` | (Claude) | Change the title to a neutral one. Keep the module script | P1 |
| 1.2.5 | `tests/run.mjs` | (Claude) | Change the bundle name to `Game` (line 58) | P1 |
| 1.2.6 | `game-v2/test/review/r13-ship.mjs` | (Claude) | Change the pattern at line 14 to `Game.start()` | G1 |
| 1.2.7 | `game-v2/README.md`, `tests/README.md` | (Claude) | Describe the new commands | P2 |
| 1.2.8 | the Powerboat port's launcher (outside the repository) | (Claude) | Change the bundle name it loads | G9 |

### Phase 1.3. The handheld test and merge 1

| # | Step | Who |
|---|---|---|
| 1.3.1 | Run the full suite, every step test and every review test on `engine-rework`. G1 to G4 pass | (Claude) |
| 1.3.2 | Build both games. Put CinderKing in the Powerboat port's folder and the sample game in a second port folder, `cinderking-sample` | (Claude) |
| 1.3.3 | Play CinderKing on the RG40XXV: continue kept save 6, walk, talk, open the menu, fight once, save, quit | the author |
| 1.3.4 | Read the frame counter, switched on for the test: it shows 60. Read the pad log (`POWERBOAT_PAD_DEBUG=1`): one row for each press | the author, (Claude) |
| 1.3.5 | Play the sample game on the RG40XXV to its end | the author |
| 1.3.6 | Say go. Merge `engine-rework` into `main`. Update `docs/BACKLOG.md` and `docs/WHERE.md` | the author, (Claude) |

### Named test cases

Each line is one check with a result that can be read off.

| Piece | Cases |
|---|---|
| Card 1, hero id in `walk.js` and `reach.js` | On the sample game: an arrow moves `tamsin` one cell. Holding B and an arrow moves him two cells in one walk time. Walking into the door changes the map to `sample-yard`. A beside `keeper-wren` opens the talk box. The file has no `rowan`, `Rowan` or `stepRowan` |
| Card 2, hero id in `actors.js` | On the sample game: `actors.where('tamsin')` gives his cell. `setOutfit` changes the sheet key to `tamsin-<n>`. The file has no `rowan` or `rowanOutfit` |
| Card 3, the rest | On the sample game: the hint arrow is drawn over the thing in front of `tamsin`. A gain pop-up is drawn at his cell. The hook's `party[0].name` is "Tamsin". The hook's `blocked()` is false on his own cell. The Gear page draws his sheet at `layouts.gear.hero` |
| Card 4, the save's name | With `save_key` `sample.save`: `writeSave` stores under `sample.save`; `hasSave` is true; `readSave` returns the state. With only a `cinderking.save` entry in the store, `hasSave` is false. `loadContent` on a `game.json` without `save_key` throws a ContentError whose field is `save_key`. Kept save 6 loads after the card |
| `tools/build.mjs` | Both games build. `<out>/index.html` holds the game's title and `Game.start()`. `<out>/assets/ui/coin.png` exists for the sample game, which does not ship it. A picture in the game folder with an engine picture's path is the one in `<out>`. A folder without `data/game.json` exits with one line naming it. `--bundle-only` writes `dist/game.js` and nothing else |
| Data checker | It passes on both games. On a copy of the sample game with one row of "What a game folder must hold" broken, it fails and names that row; one case per row |
| Boundary check | It reports a planted `'rowan'` string, a variable named `rowan`, and `/^Rowan\b/`. It does not report `rowan` in a `//` comment, in a `/* */` comment or in an HTML comment. It does not report a five-letter map id. It passes over a word on the allow-list for that file. It fails on an allow-list line that matches nothing |
| Kept saves | Strict: each of the eight gives an empty `dropped` and an equal state. A copy of save 3 with an unknown item id gives that id in `dropped`. Loose: after the hook loads each save, the hook's map and cell equal the file's |
| Sample play-through | The seven steps of "The sample play-through", each with its check |

### Verification Plan

*   **Build**: `node tools/build.mjs --content game-v2 --out <dir>`, and the same with `game-v2/test/sample-game`.
*   **Step tests**: `node sprints/cards/<card folder>/tests/step-<n>.mjs`. Each fails on the current code and passes with
    the card's reference code.
*   **Data**: `node game-v2/test/data-check.mjs --content game-v2`, and the same with `game-v2/test/sample-game`.
*   **Same game**: `node tests/run.mjs --v2 --game game-v2 --only story,lift`.
*   **The whole suite**: `node tests/run.mjs --v2 --game game-v2`.
*   **After each card lands**: every step test not in `sprints/v2-superseded.txt`, and the 52 review tests, as the card
    pipeline already runs them; then Claude's repairs of Phase 1.1; then both again.
*   **The device**: steps 1.3.3 to 1.3.5.
*   **Done**: G1 to G4 and G9 pass and the author says go.

--------------------------------------------------------------------------------

## Half 2: the compiler for any game

Half 2 gets its own design at `docs/designs/compiler-any-game/`: a brainstorm, a draft and a review. It is not written
yet. It is written while Half 1's cards are built. This section says what it must deliver and what it must answer.

### What it must deliver

| Goal | Measure |
|---|---|
| **G5. The Prologue is unchanged** | `game-v2/data/story/P.json` is byte-identical after every compiler step, except steps that say otherwise and come with a reviewed diff |
| **G6. The compiler takes any game and chapter** | It compiles the Prologue with no old build present. It compiles the sample game's chapter, with a quest declared only in its sheet, from the sample's own sources |
| **G7. No game name in the compiler** | A boundary check with the rule of this design passes on `tools/story/`, with CinderKing's words and the sample game's |
| **G8. Define once, use many** (pick 14) | The sample game uses a kind the Prologue does not have, with no code change |
| **G9. The handheld is unchanged** | The handheld test of Phase 1.3, with the freshly compiled packs, before merge 2 |

It carries approved Pieces 2 and 3 of `systems-before-ch1`. It ends with the throwaway Chapter 1 scene of that design
(a new spot, a person, a talk, a new quest, a trigger, a sound, a thing of a new kind), compiled and played by a test.

### Time and kill point

Seven sessions, ending at session 10 of the whole rework. **Kill point:** the end of session 10. Every finished compiler
step can be merged, because each keeps the pack byte-identical. What CinderKing's own Chapter 1 needs is fixed ids, new
quests and any chapter. If those pass and the rest does not, the author decides: merge those and start Chapter 1 with
the rest carried on beside it, or wait. Half 2's design must put those three first and must give its own estimate.

### What its design must answer

From [readiness_rereview_report.md](./review/readiness_rereview_report.md), "Half 2", items 1 to 8, and
[critic_rereview_report.md](./review/critic_rereview_report.md), design items 1 to 4.

1.  **Prologue code in the emitter, outside `STAGING`** (Blocker).
    *   `tools/story/emit_engine.py:577-599`: the storm, the night, the scene, the wear line, the encounters.
    *   `:583`: `host = "p5-storm" if ... else "p6-night"`. `:584`: "Orwyn at the gate". Also `:580`, `:621`, `:1766`.
    *   `:562`: `signs("chapel")`. `:769`, `:837`: "Rowan's".
    *   `tools/story/storytree.py:50`, `:221-228`, `:497`: the id `rowan` and his portraits.
    *   `emit_engine.py:261-303` (`ASSUMED`, report prose); `:2549` (`LONG_OK`); `tools/story/compile.py:727` (help text).
    *   The hero's id written about 20 times outside `STAGING` (`emit_engine.py:773`, `:836`, `:845`, `:1055`, `:1277`,
        `:1484`, `:1547`, `:1597`, `:1648`, `:1650`, `:2216`, `:2283`); the draft key `- rowan:` (`:1101`, `:1155`; 7
        lines in `story/drafts/`); "Rowan" in `tools/story/conds.py:169-177`.
    *   The one-place emitters: the chapel's candles (`emit_engine.py:1616-1659`) and the cellar (`:810-866`); the setup
        keys `chapel`, `cellar`, `library`.
    *   To decide: how each of these handlers becomes general. That is a design decision, not a path change.
2.  **Every read of the old build, with its new source** (Blocker). Draft 3's table (in the appendix) is incomplete.
    Missing from it:
    *   the sheet's `quotable` list, which reads a second old build, CK148C (`story/sheets/P.json:16-17`;
        `compile.py:694-701`);
    *   `compile.py`: `b.npc` at `:274`, `:462`, `:478`; `b.item` at `:279`; quest lengths at `:282`; the world's quests
        at `:288`; `detect` at `:438`; portraits at `:453`; `b.quest` at `:474`;
    *   `emit_engine.py`: quest lengths at `:463`; quests at `:473` and `:492-528`;
    *   the compiler's tests: `tools/story/tests/helpers.py:14`, `:136` are tied to CK96A, and with them `test_compile`,
        `test_emit_engine`, `test_fit`, `test_proof`, `test_quote`.
    *   The `Compiler` class is shared with the old game's emitter (`compile.py:746`; `write_outputs`, `:586-672`). New
        sources must apply only to `--emit engine`.
3.  **The quest schema.** Draft 3's sketch cannot hold what the emitter reads: a step's `type`, its person, reward XP
    and gold, `pays_gold`, defeats, finds, the text fields. It conflicts with approved Piece 3's `staging` shape. To
    decide: the schema; the sheet's version; where `pellas-knight` comes from; that the refusal of `new` quests
    (`compile.py:189`) goes.
4.  **The fit check.** `tools/story/fit.py` models the old 240-pixel box (`fit.py:26`; `compile.py:60`). The v2 numbers
    are in `layouts.talk.measure` (`game-v2/data/layouts.json:151-168`), mirrored by `game-v2/core/textfit.js`. To
    decide: model the new box (new golden files) or only move the source; state which verdicts change.
5.  **The word list.** `load_vocab` looks for `game-v2/src/core/vocab.json` under `--root` (`emit_engine.py:316-318`);
    resolve the path from the tools' own location. One path only (the reviews found three). Seed it from
    `VOCAB_DEFAULT` (`:35-43`), which also has `triggers`, `objects` and `pages`; `objects` lacks `counter`. The drift
    test: the engine's handlers, less `scene`, plus `EFFECTS`, plus `if`, `run`, `choice`, against `CMD_FIELDS`
    (`:2128-2137`); say how Python reads the handler names. The game's sound and overlay ids are in Python
    (`:45-47`); moods are fixed at `compile.py:61`.
6.  **The grammar of each draft kind.** For the general forms of the cellar and chapel emitters and for the signs' kind:
    headings, fields, the id rules that keep `P.json` identical, how `who` and `once` map onto a sign's output, where a
    sign's `kind:` line goes. And for kinds: `kind:` is read by nothing today (`emit_engine.py:1563-1598`;
    `story/drafts/CONTAINERS.md:6`); which draft kinds accept it; how a kind with loot becomes a thing.
7.  **Features that "need code"** (`self.use(...)`, `compile.py:154-419`) are not words of the word list. List them and
    give the rule for a new one. And: when the compiled sample pack and the hand-written one differ, which wins.
8.  **Smaller points.** The DOORS draft's name and line count; whether `drafts.py` is in scope; the default of
    `--content`; where golden files for kinds live; where the chapter-gate scene is declared; `ids.py` and
    `manifest.json` marked as created; map sources (`emit_engine.py:321-340` reads `tools/maps/places/` and
    `game-v2/data/maps/` under `--root`); the sample game's `story/` files (sheet, script, drafts, `titles.json`,
    `flags.json`, kinds) and whether they may sit under `game-v2/test/` given `docs/WHERE.md`.

### What Half 1 leaves ready for it

*   The sample game's folder, with a hand-written pack in the compiler's own layout.
*   The boundary rule and its allow-list form.
*   The table "What a game folder must hold", which says what the compiler must write.
*   `--content` as the one name for a game folder.

--------------------------------------------------------------------------------

## Appendix: Draft 3's compiler proposals

Not approved and known to be incomplete (see the list above). Kept so the new design starts from them and not from
nothing. Phase numbers in it are Draft 3's.

Each step keeps the Prologue's pack byte-identical, checked by a test, unless the step says otherwise.

**The word list.** `game-v2/core/vocab.json` is written from `VOCAB_DEFAULT` exactly (`vocab`, `conditions`, `commands`,
`triggers`, `objects`, `pages`). `load_vocab` reads it. A test compares its `commands` with the handlers of `main.js` and
the runner's own three words, so the two cannot drift.

**Piece 2, as approved.** Ids as `- id:` lines; `mark`, `reword` and `thoughts` become `- attach: <id>`; the first
`manifest.json`; the id checks.

**No old build.** Every read and its new source:

| Read today | Where | New source |
|---|---|---|
| a person, and the lines they had (`b.npc`) | `compile.py:149`, `:170` | `data/cast.json`; the old lines are inlined (below) |
| a quest: name, kind, giver, steps (`b.quest`) | `compile.py:182-200` | the sheet's setup, `quests` (below) |
| an item (`b.item`) | `compile.py:206` | `data/items.json` |
| journal pages (`b.journal`) | `compile.py:211` | the sheet; old pages inlined |
| closed gates' lines (`b.world["closed"]`) | `compile.py:223` | the sheet; old lines inlined |
| who may speak (`build.speakers()`) | `compile.py:424` | the names in `data/cast.json` and the hero's name |
| the talk box's numbers (`build.js("js/talkbox.js")`) | `compile.py:60`; `fit.py:26` | `data/layouts.json`, `talk` |
| what the build can do (`emit_phaser.detect`) | `compile.py:492` | the words in `vocab.json`: a word not in it "needs code" |
| people, quest items, covers, rule lists, quest lengths, faces | `emit_engine.py:2505-2532`, `:2581-2595` | `data/cast.json`, `data/items.json`, `data/covers.json`, `data/srd/`, the sheet's quests |
| sound and overlay ids | `emit_engine.py:45-47` | `data/audio.json`, `data/overlays.json` |
| the fallback build folder | `compile.py` (`CK96A`) | removed; `--build` is refused with `--emit engine` |

*   **Inlining.** The sheet has five entries that say `{"kept": true}`: "use the old build's text here". Each is replaced,
    once, by that text. This is done first, with the old build still present, and the pack must not change.
*   **Quests in the sheet.** The setup gains a `quests` list. A quest is whatever is declared there; the refusal at
    `compile.py:189` goes. Sketch:

```json
{
  "quests": {
    "lost-things": {
      "name": "Lost Things", "kind": "side", "chapter": "P", "giver": "orwyn",
      "steps": [ { "who": "orwyn", "gives": [], "takes": [], "gold": 0, "xp": 0 } ],
      "items": [ "oak-shield", "moonpetal-draught", "brass-key" ]
    }
  }
}
```

**Piece 3, as approved.** Golden tests first. Each `STAGING` key moves into the sheet's setup, one at a time. The chapter
check (`emit_engine.py:363`) goes. Every written `game-v2` path (`emit_engine.py:317`, `:336`, `:1874`, `:2587-2598`)
becomes `--content`; maps are read from `<content>/data/maps/`, and from `<root>/tools/maps/places/` only when that folder
exists.

**The hero and the one-off emitters.**

*   Every `"who": "rowan"` the compiler writes takes the hero's id from `data/cast.json`.
*   The draft key `- rowan:` becomes `- hero:` (7 lines in `story/drafts/`; no player words change). The reports of
    `conds.py` and `storytree.py` take the hero's name from `data/game.json`.
*   The two emitters that serve one place each become draft kinds any chapter can use, named by what they do, and the
    setup keys are renamed to match. Proposed names: `cellar` becomes `searches` (things to search: a foe in sight, a
    foe hidden, loot, or nothing); `chapel` becomes `item-spots` (a thing that takes an item and runs effects);
    `library` becomes `shelves`.

**Kinds.** A game's kinds are one file, `story/kinds.json`.

| Rule | |
|---|---|
| Which drafts accept `kind:` | the containers draft kind (it has the line already) and the signs draft kind |
| What a kind may set | `who` (`"$hero"`, a person's id, or none), `mood`, `once`, `sprite`, `solid`, `loot` |
| Merge | the kind's value is used unless the entry gives its own; a list replaces, it is not joined |
| `"$hero"` | replaced by the game's hero id at compile time |
| `loot: true` | the entry must have `title:` and `items:`; after its line the thing opens the loot screen, in the shape the cellar's rack has in the pack today (`open: loot` with id, title, items) |
| Unknown kind | the compile stops and names the file and section |

```json
{
  "kinds": 1,
  "list": {
    "empty":  { "who": "$hero", "mood": "calm", "once": true },
    "locked": { "who": "$hero", "mood": "calm", "once": true },
    "chest":  { "who": "$hero", "mood": "calm", "once": true, "sprite": "containers:chest", "solid": true, "loot": true }
  }
}
```

CinderKing's file holds `empty`, `locked` and the signs' kind, with exactly the values Python has today
(`emit_engine.py:1563`, `:1661`), so the pack does not change. The sample game's file adds `chest`.

--------------------------------------------------------------------------------

*Drafted with EGM*
