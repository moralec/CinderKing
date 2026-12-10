# Card V2M2: the map on X, the page: area and world (steps 986-987)

Card M2 of design map-screen (`docs/designs/map-screen/design.md`, approved 8 Dec 2026: "approved"). **Queue after V2M1** (steps
983-985: the `map` action, visited, the world file); its tests use V2M1's `tests/_map.mjs`.

**Why.** The author, 8 Dec: "let's finish the map too". X: the area Rowan is in, his place blinking, the neighbours' names at the
roads; X again: the world, the areas he has been to in colour, a cursor naming any area; X again, or B, closes. Copies A Link to the
Past's map screen and Solarus's pause-menu map.

| step | files | what |
|---|---|---|
| 986 | `pages/worldmap.js` (new) | the page: the area view (indoors: the area's map with the mark at the room's door; a "self" room shows itself), the world view, X / B / A |
| 987 | `main.js`, `test/sample-game/data/{game,layouts,world}.json` | `openWorldMap` in `engine.pages`; the sample game's 2 x 2 world over its shore's own picture, and its look |

**Tests:** `tests/step-986.mjs` (the build's own game with `data/world.json` and the look put in by the test, the page opened from its
module: Brindlemere at 1/4 centred, the four road names, the mark and its blink, A ignored, the world with Brindlemere in colour, the
cursor to the edges with names, closed with the HUD back and the pictures freed; Rowan's house; the catacombs; a map in no area),
`tests/step-987.mjs` (the sample game's files and data-check; in the browser through main.js: C in the keeper's room, the shore with the
mark at its door, the world, the cursor, closed).

**Fail, then pass** (8 Dec, on V2M1's reference; each diff rebuilds its files exactly):

| test | V2M1 | after 986 | after 987 |
|---|---|---|---|
| step 986 | FAIL | pass | pass |
| step 987 | FAIL | FAIL | pass |

V2M1's step 983-985 tests pass on V2M2's reference.

**Older tests** (as `sprints/v2pipe.sh`, 8 Dec, on V2M2's reference): 263 pass and 16 fail, the same as on V2M1's reference: the
9 known (898, 927, 691, 699, 701, 868, 947, 763, r15) and the 7 that V2M1 supersedes (see `../v2-map-m1/00-OVERVIEW.md`). Nothing new fails.

**Checked in the browser** (screenshots, 8 Dec): on the reference with CinderKing's data and the data switch applied
(`after-landing.md`): New game, C: Brindlemere's area page with Larkspur Fields, Thornwood, Wrecker's Coast and Willowfen at its roads;
C: Aldermoor in grey with Brindlemere in colour and framed; the Controls page with the X row at step 34; and with the page opened from
its module: Rowan's house (Brindlemere, the mark at his door), the catacombs (their own map and name), Thornwood. The sample game: the
shore with the mark at the hall's door, then its 2 x 2 world. No errors.

**After landing:** `after-landing.md`: CinderKing's data switch (`data-switch.patch`: game.json files.world, layouts worldmap and
controls step 34, the controls row) and the handheld's X button.
