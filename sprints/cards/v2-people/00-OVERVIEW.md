# Card V2PE: people's face and wander behaviours (steps 940-948)

The second refactor, step R4b (docs/BACKLOG.md): design `docs/designs/behaviour-pieces/DESIGN.md`, draft 2, approved by the author on
1 Dec (record `docs/design-records/behaviour-pieces.md`), the R4b part. Written to its card table, one file per step in the design's
order, with the deviations recorded there under "Deviations found while building". R4a (the compiler's containers,
`tools/story/pieces.py`) is merged and has no card. **Written on top of cards V2SC (929-934), V2SX (935) and V2DU (936-939)**, which
land first: the diffs' line numbers in `systems/walk.js` are those after V2DU's step 939, and in `main.js`, `hook.js`,
`core/schema.json` and `test/data-check.mjs` those after V2SC's steps 930-934.

**Why.** A person can only stand. `placesOn` gives a spot and a facing; A on anyone turns them to face the hero; the whole talk is 75
lines inside the walk's A handler; and `walk.refresh` puts every person back on their spot after every script and talk. From this card
a place entry may say `face: "keep"` (they do not turn when spoken to) and `walk: {"wander": "<zone>"}` (they wander inside a zone of
the map), and a place is a spawn point: a wanderer keeps its live cell until the map is entered again or its place entry changes. The
talk moves, unchanged, to `systems/converse.js`. **Nothing on screen changes in this card**: no CinderKing or sample place says `face`
or `walk` (design D10). Wandering is proven by the Node step tests here and, after landing, by the suite test `lift.wander` on a
scratch copy of the sample game (`after-landing.md`). R5 gives the sample's keeper `face: "keep"`.

**What it copies.** Solarus's NPC `subtype` (solarus.md:258: 1 a person who turns to the hero, 0 a thing that does not) as `face`
(`hero`, the default, and `keep`). Tuxemon's `char_wander` (tuxemon.md:322: when it is time, one free neighbouring cell drawn at
random; none free, it stays; held in a box, here a Tiled zone) as `walk: {wander}`. Both engines' rule that a map makes its people
when it loads and then leaves them where they are (Solarus's map entities, Tuxemon's `create_npc`; the save holds no map objects) as
`systems/people.js`. Not copied: Tuxemon's `char_patrol` and Solarus's path movement (no content needs a patrol yet: design, last
section).

| step | files | what |
|---|---|---|
| 940 | `core/wander.js` (new) | `seedFor(mapId, who)` (32-bit FNV-1a of `<map id>#<who>`), `zoneCells(map, name)`, `nextStep(me, zoneCells, isFree, heroCell, facedCell, rng)`: one free way inside the zone, never onto the hero's cell or the one he faces, never out of the faced cell; `null` when boxed in |
| 941 | `core/story.js` | `placesOn` passes the entry's `face` and `walk`, each only when the entry gives it (no new key on today's places) |
| 942 | `systems/converse.js` (new) | `talkTo(engine, who, {afterScript, first})`: the walk's talk, moved unchanged, plus `face: "keep"` (no turn); `faceOf(engine, who)` |
| 943 | `systems/people.js` (new) | `createPeople(engine)`: `apply(list, entering)` (standing people put every time; a wanderer only when new, changed or entering; through `actors.setPlaces`), one wander loop a wanderer (pause from `cast.json` `wander.pause_ms`, step `WALK_MS`, its own seed; no step while the walk is busy, a script runs or another mode is on top), `settle(who)`, `moving()`, `wanderers()` |
| 944 | `systems/walk.js` | `refresh(entering)` hands the places to `engine.people.apply` (`enter` says entering), or to `actors.setPlaces` on an engine without people; A on a person: `engine.people.settle(who)`, then `talkTo` |
| 945 | `main.js` | `engine.people = createPeople(engine)`, after the runner and triggers, before the walk |
| 946 | `hook.js` | `window.__game.where(who)` (a person's live cell and facing, or null); `idle` false while a wanderer is mid-step |
| 947 | `core/schema.json` | `places: {face: ["hero", "keep"], walk: ["wander"]}`, `cast: {wander: ["pause_ms"]}`; the note names them |
| 948 | `test/data-check.mjs` | a place's `face` in the schema's list; a `walk` is `{wander: <zone>}`, the zone on the place's map and not an encounter's; `cast.json` `wander.pause_ms` when any place wanders; each failure names the place |

**The tests:** `tests/step-940.mjs` to `tests/step-948.mjs`, all Node, no browser, run from the build folder as
`node plans/v2-people/tests/step-N.mjs`. They use the engine's own sample game (`test/sample-game/`), a map made in the test
(`tests/_people.mjs`: "yard", 9 x 7, a door, two exits, a solid cell and the two-rectangle zone "pen" that holds them), and frozen
assets of this folder: `talks-P.json` and `talks-S.json` (the talks and quests of CinderKing's Prologue and of the sample game, 1 Dec),
`places-P.json` (the Prologue's places), and `talks-recorded.json`, what every talk asked of the stand-ins when played through the old
walk's A handler (made by `tests/_record-talks.mjs` on the tree before step 944). None reads a game folder outside the engine. Each
chunk's `test` runs its own step's test and every earlier one. In short:

| step | passes when |
|---|---|
| 940 | `seedFor` gives the fixed numbers (FNV-1a); `zoneCells` gives "pen"'s 22 cells once each and throws for a missing zone; 10,000 draws with a hero walking about never leave the zone, never land on a solid, door, exit, hero or faced cell, never leave the faced cell; same seed same steps, another seed other steps; boxed in gives `null`; a pure core file |
| 941 | every place of the Prologue (frozen) and of the sample game comes back as before (face and walk only where an entry gives them); `face` and `walk` are passed on when given, and not when the entry is not the true one; `core/story.js` imports only `./cond.js` and `./state.js` |
| 942 | all 86 talk cases (each talk of both packs alone, under the "first" and "last" pick rules; a `turn` talk pressed three times) make the recorded calls through `talkTo`, call for call; `first('person', who)` once a press; no talk: nothing named, no afterScript; `face: "keep"` leaves the facing, `"hero"` and none turn; a place on another map is not read |
| 943 | standing people put again on each apply; a wanderer put when new, kept on its live cell by a same apply, put on a changed spot, put back on entering, gone with no place; 300 steps inside the zone on walkable cells, never a door or exit; `settle` resolves when the step ends; `moving()` true only mid-step; every pause in `[min, max]` and drawn; on the faced cell it stays; 60 tries never onto the hero or the faced cell; no step while the walk is busy, a script runs, a page is on top or no mode is pushed, and steps again after; leaving the map stops it; the same seed walks the same steps; no `wander` in the cast throws naming `pause_ms`; no time written in the file, no `engine.rng` |
| 944 | `walk.js` imports `talkTo` and no longer holds the talk; on a stand-in engine without people the places go through `actors.setPlaces`, nobody wanders and A talks at once (review r17, r21 and V2WB's step 540, which need other cards' fixtures, are run by `sprints/v2pipe.sh` after landing); on the real walk with real people: the wanderer on its spot on entering, walks, a refresh keeps its live cell; A on it mid-step talks only after the step ends, it turns to the hero and is not sent home; a standing person is back on their spot and facing after a talk; out to the hall and back puts the wanderer on its spot; no wanderer step while the hero's step is on |
| 945 | `main.js` imports in Node (its module graph loads the three new files), makes `engine.people` once, after the actors and runner and before the walk; where the folder has esbuild, the sample game's bundle builds and holds the people, the talk and the seed (a bare checkout without `node_modules` skips that part and says so) |
| 946 | `where(who)` gives the live cell (a copy) or null; `places` is the story's cell; `idle` is false while `people.moving()`, as before otherwise and with no people |
| 947 | the schema parses, keeps its five parts unchanged, and lists `places.face` `["hero", "keep"]`, `places.walk` `["wander"]`, `cast.wander` `["pause_ms"]` |
| 948 | the sample game passes, and so does a copy where the keeper wanders in a zone added to the hall with `face: "keep"` and a cast `wander`; nine breaks each fail naming the place (or, for the cast, the wandering places): a face not listed, a walk not an object, a walk with another key, a missing zone, an encounter's zone, no cast `wander`, min over max, one number, another key |

**Fail, then pass**, the way the runner sees it (run 1 Dec): for each step, a scratch copy of `game-v2/` as on branch
`second-refactor` at 0dd5db3 (`git archive HEAD`, so no `node_modules`), V2SC's six reference diffs, V2SX's and V2DU's four applied
first, then this card's earlier steps, `patch -p1` from the chunk pages, and `plans/` holding **only** `v2-people`. No V2PE test reads
another card's folder, a review test or a game folder outside the engine. The same table came out with every card in `plans/` and
`node_modules` present (where step 945 also builds the bundle), and there V2SC's, V2SX's and V2DU's tests pass on every state: each step's
test FAILS on the tree before its step and PASSES with its reference diff applied, each diff on top of the one before, and every earlier
test (V2SC's, V2SX's, V2DU's and this card's) still passes after each step:

| test | before | +940 | +941 | +942 | +943 | +944 | +945 | +946 | +947 | +948 |
|---|---|---|---|---|---|---|---|---|---|---|
| step 940 | FAIL | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| step 941 | FAIL | FAIL | pass | pass | pass | pass | pass | pass | pass | pass |
| step 942 | FAIL | FAIL | FAIL | pass | pass | pass | pass | pass | pass | pass |
| step 943 | FAIL | FAIL | FAIL | FAIL | pass | pass | pass | pass | pass | pass |
| step 944 | FAIL | FAIL | FAIL | FAIL | FAIL | pass | pass | pass | pass | pass |
| step 945 | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL | pass | pass | pass | pass |
| step 946 | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL | pass | pass | pass |
| step 947 | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL | pass | pass |
| step 948 | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL | pass |

The whole is in `people.diff`. The same nine tests and V2DU's also pass on that tree with V2DU's `after-landing.md` sections 1-4 applied
(the hall door shut until the keeper is heard; run 1 Dec).

**Older tests** (run 1 Dec: every landed card's step tests not in `sprints/v2-superseded.txt`, and the 52 `test/review/r*.mjs`, the
way `sprints/v2pipe.sh` runs them, in a laid-out copy with CinderKing's `data/` and `assets/` over the engine, before and after V2PE,
both on top of V2SC, V2SX and V2DU): 226 pass, 0 fail before; 226 pass, 0 fail after. (The first build failed review r45 after: an `async` `people.apply` made each refresh a few microtasks longer and the HUD was drawn twice after a page; `apply` now returns `actors.setPlaces`' own promise, and r45 passes, three runs out of three. Design record, deviation 13.) Nothing is retired, so `sprints/v2-superseded.txt` and `tests/RETIRED-PINS.md` do not
change. `data-check.mjs` gives "all good" on both games after V2PE (also with `--strict` on CinderKing), and
`node build.mjs --content cinderking --bundle-only` builds (the one esbuild warning, in `core/cond.js`, is there before too). The
boundary words of both games are in none of the changed engine files nor in `core/schema.json`.

**Same-file rule** (memory: cards on the same file). The card chain is R2 (V2SC, V2SX), R3 (V2DU), R4b (this card). V2PE's diffs are
made on the stacked tree: `systems/walk.js` after V2DU's step 939; `main.js` after V2SC's 932; `hook.js` after 933; `core/schema.json`
after 930; `test/data-check.mjs` after 934 (and it still applies cleanly after V2DU's `after-landing.md` section 3, checked).
`core/story.js`, `core/wander.js`, `systems/converse.js`, `systems/people.js`: no other open card.

**After landing** (Claude, not the model): `after-landing.md` in this folder, written and dry-run, not applied: the compiler accepts
`face` and `walk` on places (`tools/story/emit_engine.py`, with its unit test), the repair of `test_schema.py` (the schema's two new
parts), and the suite test `lift.wander` with its `tests/v2-status.json` line.

**The queue entry** (not queued by this card; add it to `sprints/queue.json` after V2DU's, commit that file, then write the marker
`sprints/ready/V2PE`):

```json
{"round": "V2PE", "folder": "v2-people", "theme": "engine-v2", "steps": [940, 941, 942, 943, 944, 945, 946, 947, 948], "needs": ["V2DU"],
 "check": "node plans/v2-people/tests/step-940.mjs && node plans/v2-people/tests/step-941.mjs && node plans/v2-people/tests/step-942.mjs && node plans/v2-people/tests/step-943.mjs && node plans/v2-people/tests/step-944.mjs && node plans/v2-people/tests/step-945.mjs && node plans/v2-people/tests/step-946.mjs && node plans/v2-people/tests/step-947.mjs && node plans/v2-people/tests/step-948.mjs",
 "cap": 210, "retries": 0, "stop_on_fail": true, "start_dir": "/home/moralec/Work/CinderKing/game-v2"}
```
