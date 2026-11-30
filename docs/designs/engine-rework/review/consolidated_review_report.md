# Engine rework design: consolidated review (30 Nov 2026)

Target: `docs/designs/engine-rework/design.md` (558 lines; FeatureRange 1-446, DetailedRange 447-558).
Mode: consolidated, all five stages. Every reviewer started with no memory of the session. Background given to all: `systems-before-ch1/design.md`, `docs/WHERE.md`.

| Stage | Reviewers | Report | Verdict |
|---|---|---|---|
| 5 Zoom out | zoom-out | [zoom_out_report.md](zoom_out_report.md) | Too big for its goals; add the middle option |
| 6 Comprehension | comprehension | [comprehension_report.md](comprehension_report.md) | Not re-implementable as written (4 Blockers) |
| 7 Critics | design, structure, style | [critic_report.md](critic_report.md) | Not ready (2 design Blockers; stale status) |
| 8 Zoom out again | zoom-out | [intermediate_zoom_out_report.md](intermediate_zoom_out_report.md) | Answer the Blockers by removing scope, not adding spec |
| 9 Readiness | readiness, codebase, style | [implementation_readiness_report.md](implementation_readiness_report.md) | Not ready (7 Blockers between two reviewers) |

## The one decision that changes everything

Most Blockers come from one part of the design: turning the pack's eight separate lists into one list of **entities**, with **parts** and a **moments** announcer. Specifying that properly needs per-kind schemas, a way to give ids to records that have none, a merge rule for people across chapters, a split of `step` into before and after, rules for which part wins on one cell, draw layers, a part registry, and around 11 cards that must run one after another on `walk.js`.

Two zoom-out passes (stages 5 and 8) propose a smaller design, **Alternative F**:
- game names out of the engine;
- one game folder that the loader, the bundle and `ship` all take;
- **kinds done by the compiler**: a shared kinds source under `story/`, and each thing gets its kind's defaults written into the pack. The pack shape stays the same and the Prologue pack stays byte-identical;
- Piece 3 as already approved, plus a compiler that takes any game;
- a sample game as the proof;
- the N7 mechanics list first, with a new engine hook only for a listed mechanic that the existing command words can't express.

They estimate about 9 cards instead of about 22, with one touching `walk.js`. Their reasons: no stated goal fails without the entity model; today's lookups are small documented functions with no CinderKing names in them (`story.js:82-339`); and the engine already has an extension table in the runner's command handlers (`runner.js:33-37`).

**What F gives up:** "everything on one map in one place" (the brainstorm's question 1b) and an editor-ready per-map data shape (N4: "in the future"). Those would wait for their own design when an editor is wanted.

**The author decides:** F, or the full entity model with all the specification below.

## Blockers

### Hold under either shape

| # | Blocker | Sources |
|---|---|---|
| B1 | **No way to run the engine on a second game folder.** Fixed paths in `content.js:28/244/271`, `config.js:44-45`, `actors.js:163`, `gains.js:64`, `itemcard.js:100`. `ship` copies `game-v2` itself. The bundle global is `CinderKing`. `run.mjs --game` already means something else. Needs one written mechanism (a data root, plus build and serve taking a folder) and a split between the engine's assets and the game's. | comp 4; design 5; zoom 7; z2 5; ready 8; code 2 |
| B2 | **The compiler still reads people, items, covers, quest lengths and the SRD from an old Phaser build outside the repo** (`emit_engine.py:2581-2595`; `compile.py --build` defaults to CK96A in `~/Work/localAI`). The design never mentions it. "A compiler for any game" can't hold until the engine emit reads the game folder's own data. | code 3 |
| B3 | **The boundary check has no matching rule.** It would fail on day one: short ids (`door`, `east`, `storm`), about 60 comments that name Rowan, SRD names, built-in words. Needs id sources, string literals only, a minimum length, the folders scanned and skipped, and a short allow-list. `data-check.mjs:86` already has a comment and string blanker to reuse. | comp 3; design 6; zoom 5; z2 6; ready 11; code 10 |
| B4 | **Phase 5 contradicts approved Piece 3.** STAGING holds far more than placement, and Piece 3 moves it key by key with the pack byte-identical (and depends on Piece 2, which hasn't landed). Run Piece 3 as approved, as its own step, and state whether Piece 2 is in or waived. | zoom 4; z2 9; ready 3 |
| B5 | **The status and Open Questions are out of date and contradict the answers.** CUJ 5 describes fixes to the frozen version, which N6 rules out. N4's old assumption ("merge into engine-v2") is still next to the answer ("main"). Replace with a Decisions list and delete CUJ 5. | style7 1; struct 2-3; design 10, 12; zoom 9 |
| B6 | **Three paths for the word-list file:** `core/vocab.json` here, `data/vocab.json` in Piece 3, and `src/core/vocab.json` in the compiler. It must also keep VOCAB_DEFAULT's `triggers`, `objects` and `pages`. | code 4; ready 4; comp 10; zoom 13 |

### Hold only for the full entity model (removed under F)

| # | Blocker | Sources |
|---|---|---|
| E1 | Entity schema per kind; ids for records without one (gates, locks, lights, encounters, herds); order across records and packs; people across chapters collide in `_mergePacks` (`content.js:155-160`). | comp 1; design 1; ready 1; code 15 |
| E2 | Parts and moments contracts: return shapes, which part wins on one cell, listener order. One `step` can't reproduce walk order (door, exit gate, block gate, occupant, step, then the fight roll; `walk.js:446-530`). | comp 2; design 2; ready 13 |
| E3 | No part registry (esbuild only bundles static imports) and no draw layer in `show`, so "one new file" fails on its own example. | design 3; ready 2; zoom 11 |
| E4 | The keys-only play-through and the suite read the old lists directly (`tests/play.mjs`, `tests/data.mjs:203-241`, `tests/lib/v2data.mjs:94`, `v2play.mjs:141`, `data-check.mjs:55`), so the Phase 5 guard breaks under its own change. | code 1 |

## Major

| # | Item | Sources |
|---|---|---|
| M1 | **No Risks and Mitigations section.** The key row is a time box and kill point, because N8 stops all game work until the engine is done. Other rows: card size for the local model; no step test retired without naming what replaces it; map-machine regeneration overwriting hand-added spots and zones. | struct 1; design 9; z2 10 |
| M2 | **Phase 1 misses game names:** `hook.js:239`, `pages/gear.js:84` (`L.rowan`, `L.rowan_scale`), `pages/items.js:178` (`T.keepsakes`), `data-check.mjs:22/58/72`, `tests/lib/v2play.mjs:65/73`, the bundle global in `run.mjs:58` and `index-bundle.html:20`, and `emit_engine.py:45-47`. Use `content.cast.hero.id` as the one source of the hero id. | comp 11; design 6; ready 12; code 8; z2 12 |
| M3 | **The save key API:** `SAVE_KEY` is an exported constant used in four modules and six step tests. Name the new signature, and add `save_key` next to `"save": 2` (which stays the save version). The save also holds `seen.firsts` (`person:`/`thing:` keys) for first-time XP. Under the full model, kinds must keep those keys. | ready 12; code 9; design 4; comp 18 |
| M4 | **Guards not specified:** which saves to keep and how they are made, captured on the rework branch's first commit (N6 forbids changing the frozen branch). Reuse `tests/data.mjs:203-241`, the harness's `decodePng` and `t.shot`, and the hook's save and load. Under F, drop the world snapshots, pixel screenshots and herd stilling. | comp 9; design 7; ready 7; code 11; z2 7 |
| M5 | **Retiring step tests:** the pipeline skips only what is in `sprints/v2-superseded.txt` (`v2pipe.sh:12`) and runs all 58 `test/review/r*.mjs` (`:13`), many of which name Rowan and CinderKing maps. Sort each review test into engine or game, and say when it moves. | ready 10; code 12 |
| M6 | **Branches and the pipeline:** no fixes to the frozen version (N6), so serve its built bundle and keep the rework in the main folder. `v2pipe.sh` then needs no change. The git row in Phase 0 is already done. | zoom 6; z2 11; ready 9; code 18-20; comp 14 |
| M7 | **Missing alternatives:** F (above). The structure reviewer also asks for "entities as Tiled objects". | zoom 1; design 8; struct 5-6; z2 14 |
| M8 | **New data shapes left open:** the `game.json` systems key; `items.json` sections; what is still required once `FILES`/`VERSIONED` go; `core.json`'s scalars against `_mergePacks` first-wins. Under the full model also: where animal kinds live, and the herds' source and owner. | comp 5-6; ready 5-6, 14; code 5-7, 14 |
| M9 | **Pipeline stays green:** after Phase 0, the boundary check and the sample game fail on purpose. Register them as expected failures, each with the phase that clears it. | ready 15 |
| M10 | **No named test cases** for the new pieces. | ready 16; code 16 |
| M11 | **Undefined project terms:** card, Qwen, hybrid rule, cards-same-file, pick numbers, Pieces. Link the glossaries in `systems-before-ch1` and `engine-v2/DESIGN.md`, and define the rest inline. Overloaded words: "line", "words", "thing", `enter`. | comp 12; style7 4-5; struct 7; z2 13 |
| M12 | **Writing:** sentences over 40 words; "four things" against five listed changes; "when the author is happy" (better: when every Goals measure passes and he says go); "one press per press"; row owners and card counts in the plan don't match. | style7 2-3, 6-8; style9 1-8 |

## Nits

Path roots (state once that paths are relative to `game-v2/`); heading levels for Additional Resources and Future Improvements; Alternative E has no pros and cons; the sample game against WHERE.md (class it as the engine's test data, or move it to `tests/sample-game/`); "same world" in N1 (is world data shared or copied?); the 316 KB / 1 MB budget claim needs DESIGN.md §7.5 cited; the version 2 switch lands with the loader in one commit; `parts/talk.js` against `systems/talk.js`; reuse `tools/maps/add_spots.py`; style nits listed in each report.

## Recommended next step

1. **The author picks the shape:** Alternative F, or the full entity model. This is the decision that matters; everything else is editing.
2. Then revise `design.md`:
   - **Under F:** rewrite the Technical Plan and phases around F, fix B1-B6 and M1-M12, and drop E1-E4 (record the entity model as the rejected alternative).
   - **Under the full model:** fix all of B1-B6, E1-E4 and M1-M12.
3. Re-run stages 7 and 9 once on the revised doc (each stage is allowed one re-review).

## Traceability

Source codes: zoom = stage 5; comp = stage 6; design / struct / style7 = stage 7; z2 = stage 8; ready / code / style9 = stage 9. The numbers are the finding numbers in each report.

| Consolidated | Raw findings |
|---|---|
| B1 | comp 4; design 5; zoom 7; z2 5; ready 8; code 2, 19 |
| B2 | code 3 |
| B3 | comp 3; design 6; zoom 5; z2 6; ready 11; code 10 |
| B4 | zoom 4; z2 9; ready 3 |
| B5 | style7 1; struct 2, 3; design 10, 12; zoom 9; comp 13; ready 17 |
| B6 | code 4; ready 4; comp 10; zoom 13; z2 17 |
| E1 | comp 1; design 1, 11; ready 1; code 15 |
| E2 | comp 2, 7; design 2; ready 13; code 13, 17; z2 1, 4; zoom 3 |
| E3 | design 3; ready 2; zoom 11; comp 8; z2 3 |
| E4 | code 1 |
| M1 | struct 1; design 9; z2 10 |
| M2 | comp 11; design 6; ready 12; code 8; z2 12 |
| M3 | ready 12; code 9; design 4; comp 18 |
| M4 | comp 9; design 7; ready 7; code 11; z2 7; zoom 12 |
| M5 | ready 10; code 12 |
| M6 | zoom 6; z2 11; ready 9; code 18, 20; comp 14 |
| M7 | zoom 1; design 8; struct 5, 6; z2 14 |
| M8 | comp 5, 6; ready 5, 6, 14; code 5, 6, 7, 14; zoom 2, 8; z2 2, 8 |
| M9 | ready 15 |
| M10 | ready 16; code 16 |
| M11 | comp 12; style7 4, 5; struct 7; z2 13 |
| M12 | style7 2, 3, 6, 7, 8; style9 1-8; ready 18, 19; zoom 10 |
