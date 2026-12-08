# The map on X, in two zooms

* **Author:** Carlos Morales (decisions); Claude (design)
* **Date:** 2026-12-08 (revised the same day after the review, docs/designs/map-screen/review.md)
* **Status:** in review (docs/design-records/map-screen.md)
* **Copies:** The Legend of Zelda: A Link to the Past's map screen (the game holds still; one press shows where you are, the world
  is a painting with your mark blinking) and Solarus's pause-menu map (`pause_submenu` map: a world picture, the hero's place
  from the map's position in the world). Every engine piece names what it copies (the author's rule of 1 Dec).

## What the author asked for

* 5 Dec (docs/BACKLOG.md): "backlog for an x to open the map in two zooms. Again like Zelda in game out colour".
* The mock-up approved 6 Dec (a private claude.ai page, so its numbers are copied into this design: layouts below).
  8 Dec: "let's finish the map too".

## What the player sees

1. **X, first press: the area.** When walking is the top mode and `walk.busy()` is false (nothing else open, no script running),
   X opens a full-screen page: the area Rowan is in, its painted map shrunk to fit, the area's name at the top, Rowan's place as a
   small mark that blinks. Beside each road that leaves the area, the name of the area it leads to. People stand still while the
   page is open (they step only when walking is the top mode, as under the Start menu); animals keep wandering, as they do under
   the Start menu today: accepted. The HUD hides while the page is open and comes back with the walk, as for every page.
2. **Indoors.** In a house the area page shows the area's outdoor map with the mark at the house's door cell (Rowan's house: at
   his door in Brindlemere). In a place that is its own world (the crypt's catacombs and lower floor) the page shows that map
   itself, titled with that map's own name (its .tmj `name`, "The Catacombs") and with no road names (it has no roads out).
   Which is which is data (`rooms`, below), never guessed.
3. **X, second press: Aldermoor.** The world painting (the approved 6 x 6 painting) reduced to the screen. Areas Rowan has been
   to are in colour, the others grey. Rowan's area has his blinking mark and a frame. A cursor, starting on Rowan's area, moves one
   area at a time with the arrows (a held arrow repeats; it stops at the grid's edge); the name of the area under it is written at
   the bottom. Every area gives its name, nothing more.
4. **X, third press, or B at any time: closed.** Back to the walk. A does nothing on either page (no travel).
5. **A map in no area** (none in CinderKing today): the first X opens the world page directly, the cursor and the frame on the
   start map's area, no mark; the next X closes it.
6. **No world file.** A game with no `files.world` ignores X.

## The button

Today the keyboard's X is B (config.js KeyX: 'b') and the game knows seven actions (input.js ACTIONS). A new action **`map`**,
added to `ACTIONS` and `NO_REPEAT`: keyboard **C** (X stays B for keyboard players, who use Z and X as A and B), and the
handheld's **X button**. Every other mode already ignores actions it does not name (talk, battle, arena, reader each test named
actions); `input.press` throws on unknown actions, so both lists must gain it.

The handheld: the port runs the game in a browser with gptokeyb and the port's `cinderking.gptk` (on the device, outside this repo).
Card M1 reads on the device which browser pad number the X button gives, checks that cinderking.gptk sends nothing the game reads
for X (so one press does not arrive twice), and sets `config.js PAD`. No number is guessed here.

The controls page gains a row: sign a disc marked "X", what "Map", keys `["C"]`, pad `["X"]`. Five rows at today's step of 40
would reach the "(B) Back" corner (row 5 at y 212, the corner at 219), so `layouts.controls.rows.step` becomes **34** (rows at
52, 86, 120, 154, 188), checked in the card's screenshot.

## Visited

The save keeps `visited`: the ids of the maps Rowan has stood on, in the order first entered, added by walk's enter. An area is
visited when any of its maps is. The game's start map (`game.start.at`) is always counted visited by the page (not stored).

* `core/state.js`: newState writes `save: 3` and `visited: [the start map]`.
* `core/store.js`: `SAVE_KEYS` gains `'visited'` (writeSave copies only those keys); `SAVE_VERSION` 3; the shape check (`broken`)
  requires `visited` to be a list of strings; the upgrade 2 to 3 adds
  `visited: (isObj(v.at) && typeof v.at.map === 'string') ? [v.at.map] : []`, so the broken saves of r26-store still come back
  null from `hasSave` and never throw; `readSave` then drops `visited` ids not in `content.game.maps` (as step 4d does for `at`) and
  lists them in `dropped`.
* Both game folders' game.json go to `save: 3` (cinderking and engine/test/sample-game); data-check requires it.
* An old save knows only the map it was saved on: a player who went to Thornwood and saved at home sees Thornwood grey until he
  goes back. Accepted (the only saves are the author's test saves).

## Data

`data/world.json`, named in game.json `files.world`, optional. Loaded in main.js beside the other optional files (vistas,
animals), listed in data-check's `OPTIONAL_FILES`; when present, `layouts.worldmap` is required, and only then.

```json
{ "world": 1, "name": "Aldermoor", "grid": [6, 6],
  "picture": "assets/world/aldermoor.png", "grey": "assets/world/aldermoor-grey.png", "cell": [50, 34],
  "areas": {
    "brindlemere": { "at": [1, 3], "name": "Brindlemere", "map": "brindlemere",
      "rooms": { "rowan-house": "rowan", "brass-kettle": "kettle", "kettle-cellar": "kettle", "fenn-store": "fenn",
                 "maren-cottage": "maren", "orwyn-house": "orwyn", "chapel": "chapel" } },
    "thornwood": { "at": [2, 3], "name": "Thornwood", "map": "thornwood",
      "rooms": { "tobin-lodge": "lodge", "crypt-f1": "crypt", "catacombs": "self", "crypt-f2": "self" } },
    "gallows-heath": { "at": [3, 2], "name": "Gallows Heath" }
  } }
```

* `at`: [x, y], x grows east, y south, [0, 0] the north-west cell.
* `areas`: **every cell of the grid**, each exactly once (36 in CinderKing). Ids and names from story/WORLD-ROADS.md's table (the
  source of truth for the world; the ids are the names in lower case with hyphens, "Wrecker's Coast" -> `wreckers-coast`).
  game/data/world.json is the retired first game's file and is not read.
* `map`: the area's outdoor map, when the game has one. `rooms`: each other map of the area and where it is shown: the name of a
  **door** (or spot) on the outdoor map, as `placeOf` takes it; the mark goes on that door's own cell (not its `out` cell); or
  `"self"`. Every map named must be in game.json `maps`; no map in two areas.
* Checks: content.js checks the file's shape (grid, every cell once, ids, names, maps known, rooms values strings). Whether each
  door or spot exists on its outdoor map is checked by engine/test/data-check.mjs, which already reads every .tmj (content.js reads
  no map at boot).
* `picture`, `grey`: the same painting in colour and in grey (luminance), `grid x cell` pixels (300 x 204). `grey` is loaded as an
  image and drawn whole; `picture` is loaded as a sprite sheet with frames of `cell`, and the frame of each visited area (frame
  `y * 6 + x`) is drawn over the grey at its cell. Made by `art/machine/world_map.py` (part of card M2's data, with PROVENANCE rows):
  board/designs/world-roads/ref/world36-4K.png (5056 x 3392, cells of 842.67 x 565.33: not whole) resized to 300 x 204, a squash of
  about 1.3%, accepted.

**The area page's picture.** The map's `ground` and `over` layers (not patches: an open gate or a moved cart does not matter at this
size), loaded for the page under the page's own keys (`'worldmap:' + id`, `'worldmap-over:' + id`) and freed when the page closes;
the map system's `'map:' + id` is never touched. Shrunk by the largest whole-or-half scale that fits the map box (Brindlemere 64 x 44
tiles = 1024 x 704 px into 304 x 192: 0.25 gives 256 x 176), centred.

**Road names.** An outdoor map's `exit` objects: an exit's side is the map edge it touches (x = 0 west, x + w = map width east, y = 0
north, y + h = map height south; exit names differ between maps and are not read). The name of the grid neighbour on that side is
written just inside that edge, beside the exit. No neighbour (the grid's edge): no name.

**layouts.worldmap** (CinderKing, screen pixels; the mock-up's numbers):

```json
"worldmap": { "veil": "#0c1420", "title": [160, 10], "title_ink": "#f8f8e8",
  "area": { "box": [8, 26, 304, 192], "mark_ink": "#f8d048", "mark": 4, "blink": 0.5, "edge_ink": "#f8f8e8", "edge_back": "#0c1420" },
  "world": { "at": [10, 22], "frame_ink": "#f8d048", "cursor_ink": "#f8f8e8", "name": [160, 228], "name_ink": "#f8f8e8" } }
```

The title and names are centred on their x. Texts: none beyond world.json's names.

**The sample game** gets a tiny world.json (grid 2 x 1: `sample-yard` with `sample-hall` and `sample-lamp` as rooms by their doors,
and one empty cell) and a `layouts.worldmap`, so the engine's own tests open both pages.

## Test hooks

hook.js: `pressMap()` (as pressA/pressB), `visited` (the list), and the page's mode name `page:worldmap` with `view` `area` or
`world` and the cursor cell, readable through `window.__game.mode`.

## Where

| Where | Change | Card |
|---|---|---|
| `config.js`, `input.js` | `map`: KeyC, the pad's X (read on the device); ACTIONS and NO_REPEAT | M1 |
| `core/state.js`, `core/store.js` | `visited`, save 3, SAVE_KEYS, the upgrade, the shape check, unknown ids dropped | M1 |
| `systems/walk.js` | `visited` on enter; X (walk on top, not busy) opens the page | M1 |
| `core/content.js`, `main.js` | world.json loaded (main.js, optional) and its shape checked (content.js); `layouts.worldmap` required with it | M1 |
| `hook.js` | pressMap, visited, the page's mode | M1 |
| `engine/test/data-check.mjs` | `world` in OPTIONAL_FILES; doors and spots of `rooms` exist; save 3 | M1 |
| `pages/worldmap.js` (new), `main.js` | the two pages; registered in `engine.pages` as `openWorldMap` | M2 |
| sample game | world.json, layouts.worldmap, save 3 | M1 (save), M2 (world) |
| `cinderking/data/world.json`, `layouts.json` (worldmap, controls step), `texts.json` (controls row), `game.json` (files.world, save 3), `assets/world/`, `art/machine/world_map.py` | the data and the two pictures | M1 (save, controls), M2 (the rest) |

Tests each card adds (in its card folder, red before and green after, as every card): M1 the action, the save upgrade (including
r26-store's broken saves), visited on enter, world.json's checks; M2 X cycles area / world / closed and B closes from both, the
mark's place indoors and on a self map, the world page's colour frames for visited areas and the cursor's name, no X in the sample
game without a world file.

## Alternatives

* **One zoom only (the world).** Rejected: the author asked for two zooms; the area page is what helps inside Thornwood.
* **A drawn map in place of the painting.** Rejected: the mock-up uses the approved painting and the author liked it.
* **Fast travel from the world page.** Not asked; A does nothing. Can come later.
* **Visited worked out from story flags.** Rejected: no flag says "has been to Gallows Heath"; a list of maps is plain and cheap.
* **Animals held still under the page.** Not done: they wander under the Start menu too; a separate change if wanted.
