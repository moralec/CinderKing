# Card run CK75 (Highmarrow V2.0): the hill town on its 64 x 48 map, one road up from the south

The author approved Highmarrow's new map (25 Nov, r13: "Yes let's go with this. We will revisit to improve"). Today Highmarrow is a
generated 24 x 16 zone (`js/realm.js` `makeZone`): four doors on row 6 (a house 10,6, Hammerfall's Smithy 6,6, the Crossroads Inn 17,6,
the Loremistress's Hall 20,6), Wick the Crier at 18,7, roads out on all four sides. This card puts it on the 64 x 48 map of its painting:
a walled town on a sheer rock, the keep, the Loremistress's tower, the basilica and the market square, rows of stone houses, and **one
road up, from the south** (Thornwood); the roads north (Hollowhorn Hills), east (Gallows Heath) and west (Larkspur Fields) end at the
cliffs with a line. **One card**, **light** (no gate chunk), from the build of the run before. Approve-then-polish: the layout stays; a
later V3.0 (CK-132) only swaps pictures.

| step | what the player gets | kind of step |
|---|---|---|
| 350 | Highmarrow is the 64 x 48 town; up from Thornwood he arrives at the foot of the road (31,46); the road back down (31,47 / 32,47) leads to Thornwood; the roads from the north, east and west no longer lead in | a **data** copy (`data/highmarrow.json`) and a **new file** (`js/highmarrow.js`, like `js/crypt.js`) |
| 351 | the four doors are on the new houses (the house 16,12, the smithy 33,17, the inn 29,17, the Loremistress's tower 41,15), in and out; Wick stands on the square (38,19) | a few lines of **code** (`js/highmarrow.js` reads `move`) |
| 352 | from Hollowhorn Hills, Larkspur Fields and Gallows Heath the road to Highmarrow ends at the cliffs with a line | a few lines of **code** (`js/highmarrow.js` reads `closed`) |
| 353 | Highmarrow is drawn from its painting (and its over picture) | **copies** and a **data** edit (`data/paint.json`) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck75-highmarrow-v2/tests/chunk-NNN.mjs` in the game folder (3 to 5 min). The test runs
the step's own check (a new game, the arrow keys and A, as a player), then the tests of the game's own suite that are about the step and
a short regression. A FAIL line says what a player could not see or do. Syntax first: `timeout 20 node --check js/highmarrow.js`; JSON
first: `python3 -c "import json; json.load(open('data/paint.json'))"`. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `SETUP`, `UI_BUILD`, `G`, `DB`, `hook`). **Touch only the files your step
  names.**
- **`data/highmarrow.json` is copied, never retyped or edited** (step 350 copies it whole: steps 351 and 352 read keys already in it).
- **`js/realm.js`, `js/zonegen.js`, `js/exits.js`, `js/houses.js` and `data/world.json` do not change**: they still build the old zone;
  `js/highmarrow.js` replaces it at SETUP, like `js/crypt.js` does for the crypt. Thornwood (`MAPS.forest`) does not change either,
  except where its north road leads (step 350).
- **Keep what is in `js/highmarrow.js`**: steps 351 and 352 ADD lines; they remove none.
- The town (Brindlemere), the crypt and their files are not this card's.

## Names you will use

`Highmarrow.data` = `data/highmarrow.json` as loaded: `rows` (48 strings of 64: `.` open, `T` solid, `D` a door), `legend` (`{ ".": { g: 0 },
"T": { g: 0, solid: 1 }, "D": { g: 0 } }`), `exits` (only `south` is not null: 31,47), `south` (the two cells of the road down, 31,47 and
32,47), `arrive` (`{ x: 31, y: 46, facing: 'up' }`: where the road up from Thornwood lands), `spawn` (31,24, inside the gate), `move`
("x,y" of the old zone -> `[x, y]` on the new map), `closed` (three entries in the shape of `DB.world.closed`: `{ zone, exits: { side: line },
until: 'never' }`). `MAPS.highmarrow` = the zone (`mapOf('highmarrow')` is `'highmarrow'`): `rows`, `legend`, `warps`, `exits`, `spawn`,
`slots`, `scene: 'Zone'`. Its warps today: the four roads (12,0 to hollowhorn-hills, 23,8 to gallows-heath, 12,15 to forest, 0,8 to
larkspur-fields) and the four doors (10,6 / 6,6 / 17,6 / 20,6 to `highmarrow-house`, `hammerfall-smithy`, `crossroads-inn`, `quill-hall`).
Each room's own warp out (`MAPS['hammerfall-smithy'].warps[0]` and so on) leads to `highmarrow` at the cell below its door (`tx`, `ty`).
`Houses.doors` (`{ map, x, y }`), `Buildings.list` (objects with `map`, `x`, `y`), `Folk.place` (id -> `{ map, x, y }`: Wick at 18,7),
`ACTORS`, `hook.npcs` (the same people, other lists), `START`, `G` (`G.map`, `G.px`, `G.py`: a saved game may stand in Highmarrow).
`DB.world.closed` (read by `js/closed.js` `Closed.at`: a step onto a closed exit cell says its line instead).
