# The second refactor: the step table the loop works through

The plan is PLAN.md beside this file. The loop (author, 1 Dec: "make a table of steps, and the loop should execute the [next]
step, mark it done when it finishes, and then the next stage of the loop continues with the next step") takes the first row that
is not ✅, does it, marks it ✅ with a short note, commits this file, and goes on. It never stops to ask the author. A doubt
is decided by the reference engines (Solarus, Tuxemon) and written in the row's note. A row that waits on something outside
(the GPU runner, a running suite) is marked ⏳ with what it waits on. The loop then takes the next row that does not depend on
it, and comes back.

Status: ⬜ to do · ⏳ waiting (on what) · ✅ done (note) · ⛔ blocked (why; the loop goes on with the rest)

| # | Step | Depends on | Status |
|---|---|---|---|
| 1 | R1: step 2's suites (v2, old game, review/card tests in a laid-out copy) equal step 1's; commit steps 2 and 3 | — | ✅ v2 suite 148 identical, old suite identical, review/card tests identical to step 1 after restoring the engine's default (the folder it runs in, as Solarus); step-790 superseded; committed a1deae2 (the moves themselves landed in 786fa7d) |
| 2 | Branch `second-refactor` from `game-folder`; all later work on it (v2pipe commits on the checked-out branch) | 1 | ✅ second-refactor from game-folder |
| 3 | R4a: take branch `r4a-containers` (compiler expands `is: container`); check both packs byte for byte, unittest, lift; merge into `second-refactor` | 2 | ✅ merged 470f6c7; P, items.P, S byte-identical; story tests OK; lift 19/0 on the real tree |
| 4 | R2 card (V2SC 929-935, V2SX 936): take it from its writer; re-run red/green myself; add both to queue.json without READY; v2pipe chain V2CW → V2SC → V2SX | 2 | ✅ V2SC 929-934 + V2SX 935 (settings in core/schema-check.js: landed step 480 keeps passing); red/green re-run by me 7/7; regression 226/0 → 233/0; queued without READY, needs V2CW → V2SC → V2SX (922469b) |
| 5 | R2 suite tests (`lift.schema.clean`, `lift.schema.engine`; WAIT until the engine part exists) and the compiler `_scripts` gates gap (after-landing.md) | 4 | ✅ lift.schema.engine/clean WAIT on the repo engine, PASS on a scratch engine with V2SC (warn) and V2SX (error); gates' do checked; story tests 217 OK; packs byte-identical |
| 6 | R3 card (V2DU, 4 steps, 936-939): write and validate on top of R2's reference diffs; add to queue without READY | 4 | ✅ V2DU 936-939; red/green re-run by me stacked on R2 (11/11); regression 226/0 → 226/0; queued without READY, needs V2SX |
| 7 | R3, Claude's part: `write_tmj.py` learns `until`/`shut`/`to` and the sample's hall door; `data-check.mjs` checks; the sample's `texts.json` `shut` lines | 6 | ✅ applied after V2DU (5ed63ed): hall door shut until the keeper is heard; write_tmj.py; texts shut line; step-918 repaired; data-check's half rode in V2PE's commit (the runner built on it); data-check all good |
| 8 | R4b card (9 steps): write and validate on top of R2 and R3's reference diffs; add to queue without READY | 6 | ✅ V2PE 940-948, tests self-contained (the runner's folder holds only its own card and no node_modules); V2SC step 932's bundle check skipped without esbuild, like 928/945; all 21 queued steps pass in a bare stacked tree with only their own card; regression 226/0 → 226/0; queued without READY, needs V2DU (ab57755) |
| 9 | R4b, Claude's part: the compiler accepts `face`/`walk` on places; `lift.wander` on a scratch copy of the sample | 8 | ✅ applied after V2PE: compiler face/walk; test_schema repaired; lift.wander PASS; story tests OK |
| 10 | R5 content that needs no new engine code: the S2 sources, compiler `sets`, the lamp room (painted, cap $0.50), `write_tmj.py` for the stair door and flask, the tests (`lift.sample.chapter2` WAITs until R3/R4b exist) | 7, 9 | ✅ merged e88592d (859a499..aa23467): pack S2 'The Dark Lamp', compiler sets, lamp room painted ($0.137, Gemini via paint.py as the design says), stair door, flask; story tests 227 OK, P byte-identical, data-check all good (sample --strict), lift 23/0, full v2 70/0 (in its worktree); 15 deviations in the record |
| 11 | The engine cards land: if localAI's runner is live, write V2CW's READY chain and let v2pipe land each card; if it is still paused and rows 1-10 are done, apply the reference diffs in order myself (the mix rule) | 4, 6, 8 | ✅ all five landed on the GPU, every step first try: V2CW 90fb676, V2SC 11d24e8, V2SX f52c2a7, V2DU 07e8a3a, V2PE 8daa091 |
| 12 | After each card: an Opus review of the landed diff; fix what it finds; the full v2 suite, old suite, review/card tests; `ship/` and data-check | 11 | ✅ every landed card equals its reviewed reference (V2DU: one comment missing); after all five and both after-landings: v2 suite 69/0, old suite 60/1 (ui.layout.quest, as on main), landed step + review tests: no failure but superseded, data-check all good on both games |
| 13 | R2b: warnings become errors (V2SX) after both games boot with 0 warnings | 12 | ✅ V2SX landed (f52c2a7, 2 min): the one line equals the reference; lift.schema.clean in 'error' mode passes (both games boot; a faulty pack stops the load naming file and path) |
| 14 | R5 finish: every R5 test passes with R3/R4b in; a fresh reviewer on R5's content; fix | 12 | ⏳ fresh reviewer on R5's content running |
| 15 | R1b: rename `game-v2/` → `engine/`, sample game to `sample-game/` at the root (short design, fresh reviewer, all paths, queue start_dir, v2pipe; localAI files never edited; an inbox note if they name our paths) | 14 | ⬜ |
| 16 | Final: one Opus review of `second-refactor` against `main`; every suite, both builds, sample play, kept saves | 15 | ⬜ |
| 17 | The report for the author: what changed, what to test on the handheld (the port's build path after R1b, the lamp room picture), the merge into `main` for his go. Then the loop stops | 16 | ⬜ |
