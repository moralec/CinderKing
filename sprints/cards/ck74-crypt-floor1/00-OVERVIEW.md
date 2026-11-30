# Card run CK74 (crypt floor 1): the Hollow Crypt Redesign V2.0, its first floor wired in

The author approved the picture of the Hollow Crypt's floor 1 (25 Nov: "could be wired in right away; the layout will stay as is"). Today
the crypt is one 17 x 12 room (`js/world.js` `MAPS.crypt`: its way out at 8,11 back to Thornwood 27,14, the Gravecaller at 8,3, a vial
among the bones at 14,7, rubble `:` where the dead attack). This card replaces it with the 24 x 16 floor of the painting: a top hall with
the stair up and the Gravecaller's throne, a middle hall with pillars, a rubble room and an east alcove with a chest, a lower hall with the
stairs down. **One card**, **light** (no gate chunk), from the build of the run before. Approve-then-polish: the layout stays; a later
V3.0 only swaps pictures, and floor 2 is another card.

| step | what the player gets | kind of step |
|---|---|---|
| 340 | the crypt is the new 24 x 16 floor; up through the gate he comes down the stair at 11,3; the stair up (11,2 and 12,2) leads back to Thornwood | a **data** copy (`data/crypt.json`) and a **new file** (`js/crypt.js`, like `js/brindlemere.js`) |
| 341 | the Gravecaller stands in front of his throne (5,4) and looks like himself; the vial is in the chest of the east alcove (21,3) | a few lines of **code** (`js/crypt.js` reads `move`) |
| 342 | the stairs down (20,13 and 20,14) say "The stairs go down into the dark. Not yet." instead of a step | a few lines of **code** (`js/crypt.js` reads `closed`) |
| 343 | the crypt is drawn from its painting (and its over picture); the Restless Crypt plays end to end | **copies** and a **data** edit (`data/paint.json`) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck74-crypt-floor1/tests/chunk-NNN.mjs` in the game folder (3 to 5 min). The test runs
the step's own check (a new game, the arrow keys and A, as a player), then the tests of the game's own suite that are about the step and a
short regression. A FAIL line says what a player could not see or do. Syntax first: `timeout 20 node --check js/crypt.js`; JSON first:
`python3 -c "import json; json.load(open('data/paint.json'))"`. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `SETUP`, `UI_BUILD`, `G`, `DB`, `hook`). **Touch only the files your step
  names.**
- **`data/crypt.json` is copied, never retyped or edited** (step 340 copies it whole: steps 341 and 342 read keys already in it).
- **`js/world.js` does not change**: the old room stays written there; `js/crypt.js` replaces it at SETUP, like `js/brindlemere.js` does
  for the town. Thornwood (`MAPS.forest`) does not change either, except where its gate leads (step 340).
- **Keep what is in `js/crypt.js`**: steps 341 and 342 ADD lines; they remove none.
- The town, its file and `js/brindlemere.js` are not this card's.

## Names you will use

`Crypt.data` = `data/crypt.json` as loaded: `rows` (24 strings of 16: `.` floor, `G` rubble where the dead attack, `T` solid), `legend`
(the letters `T` and `G` the old room's legend lacks: `{ g, d, solid }`, `{ g, d, grass }`), `warps` (the two stair cells, to Thornwood
27,14), `arrive` (`{ x: 11, y: 3, facing: 'down' }`: where every way into the crypt lands), `move` ("x,y" of the old room -> `[x, y]` on
the new floor), `closed` (`[{ x, y, pages }]`: spots that answer with a line instead of a step). `MAPS.crypt` = the crypt: `rows`,
`legend` (`CRYPT_LEGEND` of `js/world.js`), `warps`, `spawn`, `dun: 1`. `MAPS.forest.warps` holds the crypt gate (27,13, `to: 'crypt'`).
`SPOT` / `hook.landmarks` (the same objects): `boss` (crypt 8,3), `vial` (crypt 14,7), `cryptExit` (crypt 8,11). `ACTORS` (the
Gravecaller twice at 8,3, the vial at 14,7), `Tales.at['the-restless-crypt'][4]` (the Gravecaller's step), `MapFoes.at` (`"map,x,y"` ->
the monster id that draws a quest foe as himself).
