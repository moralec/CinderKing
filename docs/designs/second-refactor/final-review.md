# Final review: `second-refactor` against `main` (2 Dec)

A fresh reviewer read `git diff main..second-refactor` (64 commits) and ran these checks:

- **Card tests:** all 21 card tests of this branch pass (V2CW 928, V2SC 929-934, V2SX 935, V2DU 936-939, V2PE 940-948), run from `engine/`.
- **Compiler tests:** `python3 -m unittest` in tools/story/tests: 227 tests, OK.
- **Data check:** `node engine/test/data-check.mjs` says "all good" on both `cinderking` and `engine/test/sample-game`.
- **Lift suite:** `node tests/run.mjs --v2 --only lift`: 23 of 23 pass, including lift.wander, lift.schema.clean, lift.schema.engine, lift.sample.chapter2, the kept saves and lift.boundary.
- **Packs compile byte for byte:** CinderKing's P and items.P (`compile.py P --content cinderking`) and the sample's S and S2 recompile to the committed files exactly.
- **Schema check at load:** both games' packs give 0 warnings.
- **CinderKing builds:** `node engine/build.mjs --content cinderking --out <scratch>` builds, and the bundle never names game-v2.

No blocker turned up. The new engine code (passage.js, wander.js, people.js, converse.js, schema-check.js) behaves the same as the old code wherever no game uses the new features. CinderKing's compiled pack and its old saves do not change.

## Findings

### 1. `npm run bundle` in engine/ always fails (should-fix)

**Evidence.** engine/package.json:7 reads `"bundle": "node build.mjs --bundle-only --out ."`, with no `--content`. engine/build.mjs:53 (`if (o.help || !o.content)`) prints usage and exits 2. I ran it and got the usage text and exit 2. The script was changed in commit a1deae2 (R1); before, it was `--content . --bundle-only`.

**Who it hurts.** tests/run.mjs:28 and :63 tell the user to "run `npm run bundle` there first" when `--bundle` finds no dist/game.js and no esbuild. That advice now always fails.

`"ship": "node build.mjs --content . --out ship"` (package.json:8) only works in a laid-out copy, such as the one v2pipe.sh makes. In the repo's engine/ there is no data/game.json, so it fails with "is not a game folder".

**Fix.** Let `--bundle-only` run without `--content`, because the bundle does not depend on the game folder. Or change the script to `node build.mjs --content ../cinderking --bundle-only --out .`. Either remove `ship` or point it at a game folder (cinderking/package.json already has the real ship script).

### 2. The data checker passes packs the engine now refuses to load (should-fix)

**Evidence.** engine/test/data-check.mjs:158 calls `loadContent(getJson, { schema: SCHEMA, check: 'warn' })`. Lines 164-167 print each warning as `warn:` and fail only with `--strict`. The engine has stopped the load since R2b: engine/core/schema-check.js:16 sets `SCHEMA_CHECK: 'error'`, and main.js:257 passes it to loadContent.

**Failure scenario.** An author adds a field the schema does not list, such as `{"say": [...], "speed": 2}`. `data-check --content cinderking` still prints "data-check: all good", but the game stops at load with a ContentError, on the handheld too.

**Fix.** Make data-check's default follow `SCHEMA_CONFIG.SCHEMA_CHECK` (import it from core/schema-check.js), so `--strict` is no longer needed to match the engine. Or make `--strict` the default and add a `--lenient` flag.

### 3. R1b: a leftover untracked `game-v2/` folder that git does not ignore (should-fix)

**Evidence.** `git status` shows `?? game-v2/`. It holds game-v2/ship/ and game-v2/ship-sample/, which are old full builds with dist/game.js, assets and data, plus empty assets/, dev/ and plans/ folders.

The `ship/` and `ship-sample/` ignore rules that used to cover it are in engine/.gitignore now. The root .gitignore has no rule for game-v2/.

**Risk.** A `git add -A` would commit two stale builds, and a stray `game-v2/ship` could be deployed by mistake instead of the new build.

**Fix.** Delete the untracked game-v2/ folder; nothing tracked uses it.

### 4. R1b: game-v2 paths left in scripts outside the engine (nit)

None of these are on the build or test path. Still, they run, and they break:

- board/designs/help-popup/shot.mjs:3 imports `../../../game-v2/test/review/_game.mjs`, which no longer exists.
- board/designs/painted-map-test/compare.py:48, paint_section.py:19, whole-map/compare_whole.py:80 and whole-map/paint_whole.py:21 still read game-v2/.
- board/designs/prologue-review/make.py:6 and board/designs/talk-map/make.py:6 also still read game-v2/.
- These scripts were already broken by R1 (they read `game-v2/data`, which moved to cinderking/).
- cinderking/data/story/emit-engine-report.md:6 is a stale generated report naming `game-v2/data/maps/*`. Because build.mjs copies all of data/, it also ships inside the game build.
- tools/story/out/emit-engine-report.md is stale in the same way.
- tests/v2-status.json:327 has a `why` text, which is fine as history.

**Fix.** Point the board scripts at `cinderking/` and `engine/`, or mark them as history. Regenerate the report, or keep compiler reports out of `cinderking/data/` so they do not ship.

### 5. A wanderer allocates on every step decision (nit, performance)

**Evidence.** engine/systems/people.js:65 calls `zoneCells(map, walk.wander)` on every decision. That builds a Set of strings plus an array of cell objects. engine/core/wander.js:308 then builds another Set from that array. people.js:64 also creates a closure, and :63/:65 create two cell objects.

This runs once per wander pause (cast.json `pause_ms`, about 1-2 s), not once per frame, so it is not a 60 fps hazard today. It would grow with many wanderers in big zones. The per-frame loop in actors.step is unchanged.

**Fix.** Compute the zone's cell-key Set once per wanderer when its loop starts (map and zone are fixed for the loop's life), and pass the Set to `nextStep`.

### 6. Two people can end up on one cell (nit)

**Evidence.** people.js:126-128 keeps a wanderer on its live cell across refreshes. Standing people are always put on their spot (people.js:120-124 → actors.setPlaces). Neither path checks the other.

**Scenario.** A wanderer walks onto cell C. Later a flag makes a standing person's entry true, and that entry's spot is C. Both actors now stand on C, and `actors.at` returns only the first one.

**Fix.** In `place()`, when a standing person's spot is a wanderer's live cell, put the wanderer back on its own spot. Or keep wander zones off other people's spots, checked in the compiler's validate and in data-check.

### 7. The hero can walk into the cell a wanderer is leaving (nit)

**Evidence.** The wanderer's cell changes at once (actors.js:197), and walk.js step 5 only checks `actors.at`. `mayStep` stops a wanderer from starting a step while the hero walks, but nothing stops the hero from starting a step while a wanderer is mid-step.

**Result.** For up to WALK_MS the two sprites can overlap. This is visual only, and Tuxemon behaves the same way.

**Fix.** If wanted, keep a "leaving" cell per stepping wanderer and treat it as occupied.

### 8. An entry can turn a `once` kind into a container without an error (nit, compiler)

**Evidence.** tools/story/kinds.py:74 refuses `once` together with `is` only at the kind level. emit_engine.py:1588-1589 merges an entry's own `is: container` (allowed by the regex at :1570) over a `once` kind. At :1597 `box` is then true, and the container branch wins without an error.

**Fix.** After `kinds.values(...)`, run the same check on the merged values.

### 9. The dev page needs a recent browser (nit)

**Evidence.** engine/main.js:45 has `import schema from './core/schema.json' with { type: 'json' }`. The unbundled dev page (engine/index.html) therefore needs JSON import attributes, which means Chromium 123+ or Firefox 138+. The bundle inlines the JSON, so ship/ and the handheld are not affected.

**Fix.** None needed. If an older browser must run the dev page, mention the requirement in engine/README.md.

## Checked and found sound

- **Doors, exits and blocks (passage.js and its walk.js call sites).** A closed gate with no line and no `do` still lets the hero through, as before (passage.js:211-218). A gate's `do` still refreshes. `exitTo` keeps the old "exit leads nowhere" error and adds a fallback to the exit's own `to`. loadMap's check that an exit's `to` agrees with its gate's uses the same "first gate" rule as `exitTo`. `closedOn` does not change the array that `closedBlocks` returns.
- **`until` in tiled.js.** Splitting on commas is safe because no condition form contains a comma, and each condition goes through `parse()` at load.
- **People and wanderers.** Loops stop on a map change, on entering, when a person is re-put and when a person leaves. `apply` waits for steps in progress. `mayStep` covers walk busy, a running script and another mode on top. The A press waits for `settle` before the talk. The hero's cell and the faced cell are never stepped onto.
- **converse.js.** It is the old talk flow, moved unchanged apart from `face: keep`.
- **Schema check.** It covers every place where a script or condition lives (start, scenes, talks and replies, things' `says`, triggers, gates and the `when` lists). It adds 0 warnings on both games, and a warning names the pack and the path.
- **Compiler.** `pieces.container_entry` gives exactly the old shapes: P.json is byte-identical, keepsake titles are the ones the Where column used to make, and `searched-` flags are unchanged. `sets` is checked against flags.json and allowed only on talk steps. Gates' `do` is now validated.
- **Game words.** No CinderKing or sample-game word appears outside comments in the engine or the compiler (lift.boundary and lift.boundary.compiler pass; spot grep clean).
- **Old saves.** The state shape is unchanged and wanderer positions are not saved. All 8 kept saves read with nothing dropped and load through the hook.
- **R1b paths that run.** tests/run.mjs, the harness, tools/build.mjs, tools/story (SCHEMA path), the queue's start_dir, v2pipe.sh, cinderking/package.json and engine/build.mjs all name engine/. A built bundle has no game-v2 string.
- **Tests.** Every new card test checks what its header says. lift.wander and lift.sample.chapter2 drive the real build by keys. No game uses `walk` yet, so lift.wander's scratch copy is the only real-engine coverage of wandering.

**Verdict: approve with fixes.** Fix 1-3 before the merge to `main`; they are small and none is in game code. 4-9 can wait.
