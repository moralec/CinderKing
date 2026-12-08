# Card V2M1: the map on X, its ground: the `map` action, visited and save 3, the world file (steps 983-985)

Card M1 of design map-screen (`docs/designs/map-screen/design.md`, approved 8 Dec 2026: "approved"; review
`docs/designs/map-screen/review.md`). Card V2M2 (steps 986-987, the page itself) builds on it. Queue V2M1, then V2M2.

**Why.** The author, 8 Dec: "Go ahead with the design please. And let's finish the map too". X shows where Rowan is: his area, then
the whole world, then closes. This card adds what the page stands on; on its own it changes nothing a player sees (X does nothing
until V2M2 adds the page), except that saves are now version 3.

| step | files | what |
|---|---|---|
| 983 | `config.js`, `input.js`, `hook.js` | the `map` action (C on the keyboard; not repeated); the hook's pressMap, visited, worldmap |
| 984 | `core/state.js`, `core/store.js`, `systems/walk.js`, `data/game.json`, `test/sample-game/data/game.json`, `test/review/r26-store.mjs`, `test/review/r4-flow.mjs` | `visited` (new state: the start map; each map entered, once); the save at version 3 (the 2 -> 3 upgrade, the shape check, unknown ids dropped); both games at save 3; r26-store and r4-flow follow it |
| 985 | `core/content.js`, `main.js`, `systems/walk.js`, `test/data-check.mjs` | `checkWorld`; main.js reads `files.world` (optional) and checks it; X opens `engine.pages.openWorldMap` when there is a world and a page; data-check checks the world, its pictures and its rooms' doors |

**Not in this card:** the handheld's X button number (`config.js PAD`). The design asks for it to be read on the RG40XXV first; no
number is guessed. Open point, in `../v2-map-m2/after-landing.md`.

**Tests:** `tests/step-983.mjs` (Node: KEYS, input; the browser: C reaches the walk as `map`, the hook), `tests/step-984.mjs` (Node:
the store, the upgrade, broken and unknown visited; the browser: visited after New game and after entering maps), `tests/step-985.mjs`
(checkWorld's 15 faults; data-check on a copy of the sample game with a world, `tests/_map.mjs worldGame()`, and with a door or a picture
missing; main.js reads the world; the walk opens a stand-in page, busy until it closes; a broken world stops the start).
`tests/_map.mjs` is a helper (not a step test): openGame(folder) in the browser, as v2-save-key's `_sample.mjs` does; it adds C and X to
the driver's keys. `assets/world/coast*.png` are the test world's pictures.

**Fail, then pass** (8 Dec, scratch copies of `engine/` at db8c0aa, CinderKing's data over it; each diff rebuilds its files exactly):

| test | before 983 | after 983 | after 984 | after 985 |
|---|---|---|---|---|
| step 983 | FAIL | pass | pass | pass |
| step 984 | FAIL | FAIL | pass | pass |
| step 985 | FAIL | FAIL | FAIL | pass |

`node test/review/r26-store.mjs` passes after 984 (with save 3; its new part 5 checks the 2 -> 3 upgrade). data-check "all good" on
both games after 985.

**Older tests** (laid out as `sprints/v2pipe.sh` does, 8 Dec): without the card 270 pass and 9 fail (898, 927, 691, 699, 701, 868, 947, 763, r15); with it 263 pass and
16 fail: the same 9, and 7 that check the old save version or the old key list, which the design changes. **To list in
`sprints/v2-superseded.txt` when V2M1 lands** (not done here): step-480 (KEYS must be exactly nine keys; C is the tenth), step-641 (UPGRADES holds one function, 1 -> 2), step-646 (the save written at version 2), step-704 (its fixture game says save 2), step-821 and step-869 ("SAVE_VERSION stays 2"), step-923 (kept save 6 read back unchanged: it now gains `visited` and version 3). Their other checks are older behaviour the card keeps. r26-store
and r4-flow (the state's key list) are updated in step 984 and pass.
