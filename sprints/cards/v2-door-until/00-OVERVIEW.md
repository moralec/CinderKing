# Card V2DU: doors, exits and blocks that open on a condition written in the map (steps 936-939)

The second refactor, step R3 (docs/BACKLOG.md): design `docs/designs/door-conditions/DESIGN.md`, draft 2, approved by the author on
1 Dec (record `docs/design-records/door-conditions.md`). Written to draft 2's card table, with the deviations recorded there under
"Deviations found while building". **Written on top of cards V2SC (929-934) and V2SX (935)**, which land first: the diffs' line
numbers in `core/content.js` are those after V2SC's step 931.

**Why.** A map object cannot hold a condition today: whatever opens or shuts a way is in the story pack (`locks` for doors, `gates`
for exits and blocks), and an exit's destination is only there too (`systems/walk.js` throws "exit leads nowhere" without a gate). A
game with no story sheet cannot make a door that opens "only after X", nor an exit at all. From this card the Tiled object carries
it: `until` (the way is open while it is true; conditions joined by commas must all hold; the gates' word, with the gates' meaning),
`shut` (the id of a line in `data/texts.json` key `shut`, said when the hero meets the shut way) and, on an exit, `to`. The story's
locks and gates still answer first, so CinderKing (whose maps carry none of the new properties) behaves exactly as before. **Nothing on
screen changes in this card**; the sample game's hall door gets its `until` after landing (`after-landing.md`), and that is R3's one
screen change.

**What it copies.** Solarus's door (`opening_condition`, `cannot_open_dialog`: solarus.md:260-262; built in and configured by data,
:221-222) and teletransporter (`destination_map`, `destination`): `until`, `shut` and an exit's `to`. Tuxemon's map-object conditions
(tuxemon.md:237-281: custom properties on the Tiled object, all ANDed, checked again every time) and its words named by id
(`translated_dialog`). Not copied: Solarus's `savegame_variable` that remembers an opened door; the condition is worked out each time,
so saves do not change.

| step | files | what |
|---|---|---|
| 936 | `core/tiled.js` | `parseMap` reads `until` (comma list, trimmed) and `shut` on doors, exits and blocks, and `to` on exits, each kept only when the map gives it (a map without them parses exactly as before); each condition is checked with `cond.js`'s `parse`, and a bad one, an empty `until` or an empty `shut` fails naming the map and the object |
| 937 | `core/passage.js` (new) | `shutBy(map, kind, name, state, content)`: `null`, or `{steps, refresh}`: the pack first (a door's lock line; an exit's or block's first closed gate with a line or a `do`, its `do` with `refresh`), then the object's `until` with its `shut` line (`[]` with none: shut and silent); `closedOn` (the pack's closed blocks, then the map's); `exitTo` (the gate's `to`, else the exit's; else "exit leads nowhere"). `gateDoes`/`gateSteps` move here from the walk |
| 938 | `core/content.js` | `loadMap`: a `shut` id that is not a line of `content.texts.shut`, and an exit whose own `to` differs from its first gate's, are `ContentError`s naming the map file and the object |
| 939 | `systems/walk.js` | `throughDoor` (walking into a door, A on it, the wall beside it), the exit and block paths of `press` and step 1 of `refresh` ask `core/passage.js`; the exit's destination is `exitTo`'s; `lockFor`, `gateAt`, `closedBlocks` and the two gate helpers leave the walk |

**The tests:** `tests/step-936.mjs` to `tests/step-939.mjs`, all Node, no browser, run from the build folder as
`node plans/v2-door-until/tests/step-N.mjs`. They use the engine's own sample game (`test/sample-game/`) and a map made in the test,
`tests/_ways.mjs` ("ways", 8 x 5: two doors, two exits, a block; their `shut` lines are added to the sample's `texts.json` in the test,
next to the sample's own). None reads a game folder outside the engine. Each chunk's `test` runs its own step's test and every earlier
one. In short:

| step | passes when |
|---|---|
| 936 | each property comes back (a list for `until`, also with commas and spaces); a bad condition on a door, an exit or a block, an empty `until` and an empty `shut` throw naming map "ways" and the object; with none of the properties the objects are exactly those of before, no new key; every sample map parses to the keys of before, plus `until`, `shut` (and an exit's `to`) only where the map file gives them; `tiled.js` imports from `./cond.js` |
| 937 | for a door, an exit and a block: map shut (with a line, and silent), map open, pack shut, both shut (the pack's line), a door with no `to` (the pack's `doors` line first); a closed gate with a line (said by its `who`), with a `do` (`refresh: true`), with neither (lets the hero through when the map is open, the map's line when it is shut); `closedOn` in pack order then map order, each name once; `exitTo` from the gate, from the exit, and "exit leads nowhere"; a missing line id throws naming it; no drawing, no `window` |
| 938 | the good map loads, and every sample map still does; a missing `shut` id on a door, an exit and a block is a `ContentError` naming `data/maps/ways.tmj`, the object and the id; with no `shut` key in `texts.json` the id is named; an exit `to` that differs from its gate's is a `ContentError` naming both places; the same `to`, a gate with no `to` and a gate on another map load |
| 939 | `walk.js` imports `../core/passage.js` and no longer calls `lockFor`, `gateAt`, `closedBlocks`; entering "ways" sets the block `fence`; the shut hut door says its line and the hero stays, by walking, by A and from the wall beside it; the silent shed door says nothing; with the flag he goes in (walking and A); the shut east exit says its line, then is travelled to its own `to`; the west exit (own `to`, no gate) is travelled; the fence says its line, opens after a refresh, and he walks onto it; a story lock and a closed story gate answer before the map; a closed gate with neither line nor `do` lets him through; a gate's `do` runs and the blocks are worked out again |

**Fail, then pass** (run 1 Dec on a scratch copy of `game-v2/` as on branch `second-refactor` at 43e6f00, with every card copied in
as `plans/`, V2SC's six reference diffs and V2SX's applied first, `patch -p1`, in step order): each step's test FAILS on the tree before
its step and PASSES with its reference diff applied, each diff on top of the one before, and every earlier test (V2SC's, V2SX's and
this card's) still passes after each step:

| test | V2SC+V2SX | +936 | +937 | +938 | +939 |
|---|---|---|---|---|---|
| steps 929-935 | pass | pass | pass | pass | pass |
| step 936 | FAIL | pass | pass | pass | pass |
| step 937 | FAIL | FAIL | pass | pass | pass |
| step 938 | FAIL | FAIL | FAIL | pass | pass |
| step 939 | FAIL | FAIL | FAIL | FAIL | pass |

The whole is in `door-until.diff`.

**Older tests** (run 1 Dec: every landed card's step tests not in `sprints/v2-superseded.txt`, and the 52 `test/review/r*.mjs`, the
way `sprints/v2pipe.sh` runs them, in a laid-out copy with CinderKing's `data/` and `assets/` over the engine, before and after V2DU,
both on top of V2SC and V2SX): 226 tests (174 step tests and the 52 review tests); before V2DU 226 pass, after V2DU 226 pass, no
new failure. A first build stored `until: null` and `shut: null` on every door, and landed step 520 (card V2WA), which compares
CinderKing's door objects whole, failed; step 936 now adds the keys only when the map gives them, and the run was made again (one
pass on the whole list, then the browser tests again on a correctly laid copy after a scratch slip had removed the engine's fonts from
it: all pass). Nothing is retired, so `sprints/v2-superseded.txt` and `tests/RETIRED-PINS.md` do not change. `data-check.mjs` gives "all good" on both games after V2DU.

**Same-file rule** (memory: cards on the same file). The card chain is R2 (V2SC, V2SX), R3 (this card), R4a, R4b. V2DU's
`core/content.js` diff is on top of V2SC's step 931. **`systems/walk.js` is shared with R4b's step 5**: R4b's reference diff must be
made on the tree after V2DU has landed. `core/tiled.js` and `core/passage.js`: no other open card. `core/schema.json` is not changed
(design D7).

**After landing** (Claude, not the model): `after-landing.md` in this folder, written but not applied: the sample's `shut` line in
`texts.json`, `write_tmj.py` learning `until`/`shut`/`to` and giving the hall door its `until`, `data-check.mjs` following an exit's
`to` and checking the `shut` lines, and the repair of landed step 918, which walks out of the hall at stage 0.

**The queue entry** (not queued by this card; add it to `sprints/queue.json` after V2SX's, commit that file, then write the marker
`sprints/ready/V2DU`):

```json
{"round": "V2DU", "folder": "v2-door-until", "theme": "engine-v2", "steps": [936, 937, 938, 939], "needs": ["V2SX"],
 "check": "node plans/v2-door-until/tests/step-936.mjs && node plans/v2-door-until/tests/step-937.mjs && node plans/v2-door-until/tests/step-938.mjs && node plans/v2-door-until/tests/step-939.mjs",
 "cap": 90, "retries": 0, "stop_on_fail": true, "start_dir": "/home/moralec/Work/CinderKing/game-v2"}
```
