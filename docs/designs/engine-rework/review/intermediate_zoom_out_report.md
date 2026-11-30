# Stage 8: Intermediate zoom out

Reviewer: egm-zoom-out, fresh context, with stages 5-7 reports. Document unchanged since those reports. Checked story.js, content.js, main.js 95-309, walk.js, runner.js, effects.js.

## Main conclusion

Applying every comprehension and critic fix would roughly double the document, mostly to specify one thing: turning id-less, map-keyed records into id'd entities plus a moments bus. Comprehension B1/B2, critic design B1/B2 and Majors 3, 4, 11, and comprehension 6, 7, 9 all come from that model. None needs answering if the model is not built. The lookups are small documented pure functions (story.js:82-339), and the engine already has an extension table: the runner's command handlers (runner.js:33-37, main.js buildHandlers).

## Findings

1. **Blocker** (261-332, 493-504). The hardest Blockers come from scope, not missing detail: ~2 pages of new spec and ~11 serial walk.js cards that no goal needs (places/gates/locks/lights/encounters hold no CinderKing names). **Fix:** keep every pack list as it is; drop entities, parts, moments. The Blockers are withdrawn, not answered.
2. **Blocker** (285-304, 506-514). Runtime kinds (core.json merged by the loader) are the expensive route to "define once, place many". **Fix:** kinds as a compiler feature: a shared kinds source under story/, each thing gets its kind's defaults written in. Loader, merge rules, xp_first per kind, checker rules go away; the Prologue pack stays byte-identical (Piece 3's gate). Picks 14 and 6 are met.
3. **Blocker** (89-90, 180-185, CUJ 3). "A new mechanic is one new file" is proved by a refactor (patches as a part), and CUJ 3's lever is already pure data (`set-flag`, effects.js:8, plus a gate `until` that flag). **Fix:** drop goal 5 and the patch redo; replace with "a new mechanic from the N7 list is one card", using the command-handler table or one small hook designed only if N7 shows a mechanic a command word cannot express. Do N7 first.
4. **Major** (318-332, 488). Moments bus: delete moments.js and "moments" from the word list; main.js fills `everyFrame` from systems game.json turns on. Resist specifying moments.
5. **Major**. Choosing the game folder is the one essential new interface. **Fix:** one paragraph: one data root (`root + 'game.json'`, `root + 'maps/'`), bundle and ship take a folder, generic global name, a flag name that doesn't clash with run.mjs `--game`.
6. **Major**. Boundary check: a short named list (hero id, save name, title, bundle global, people and map ids of 6+ letters, string literals only), scanning game-v2 code and tools/story, ignoring comments and fixtures. The sample game running is the real proof. Resist an allow-list system.
7. **Major** (351-364, 458-461). With pack shape unchanged, guards are: Prologue pack byte-identical, keys-only play-through, kept saves, sample game play-through. **Fix:** drop world snapshots, pixel screenshots and herd-stilling; specify only kept saves (which, by what script, captured on the first rework commit).
8. **Major** (274-276, 524-525). Moving patch pixels and herd boxes into Tiled is cosmetic and risks map-machine overwrites. **Fix:** leave them; remove those Phase 5 rows.
9. **Major** (58-62, 341-349, 516-530). Piece 3 is essential and is where "a compiler for any game" is earned. **Fix:** run it as approved (state Piece 2 in/out, STAGING into the sheet, byte-identical) plus the game-folder argument; pack version stays 1; no adapter.
10. **Major**. Risks: about five rows; the key row is a time box and kill criterion (N8 stops all game work). Resist entity-only risk rows.
11. **Major** (366-377, 456-457). Serve the frozen build as a file or put prologue-frozen in the second copy; rework stays in the main folder; v2pipe.sh unchanged.
12. **Major**. Add pages/gear.js:84 (`L.rowan`, `L.rowan_scale`), pages/items.js:178 (`T.keepsakes`), hook.js:239, the bundle global and index-bundle.html to Phase 1.
13. **Nit**. Link existing glossaries; define card, Qwen, hybrid rule, cards-same-file inline; fix only truly ambiguous words.
14. **Nit**. Add one alternative, F; record the full entity model as rejected (no goal fails without it; ~11 serial walk.js cards; 69 stand-in tests at risk).
15. **Nit**. Replace stale status and Open Questions with Decisions; delete CUJ 5.
16. **Nit**. Sample game: class it as engine test data in one sentence, or move to `tests/sample-game/`.
17. **Nit**. One vocab path (Piece 3's `game-v2/data/vocab.json`); under F it covers conditions and commands only.

## Recommended path

1. Adopt Alternative F. Drop entities, parts, moments, runtime kinds, herd/patch moves, snapshots, screenshots.
2. Phase 0: kept saves and sample game on the first rework commit; narrow boundary check; frozen game served from a build file.
3. Phase 1: names out (with gear.js, items.js, hook.js), one data root for loader/bundle/ship, optional loads into content.js.
4. Phase 2 (Claude): Piece 3 as approved, byte-identical, plus the game-folder argument and compile-time kinds.
5. Write the N7 mechanics list; add an engine hook only for a mechanic a command word cannot express, as its own small design.
6. Five-row Risks table with a time box; Decisions list; delete CUJ 5; link glossaries.
7. About 9 cards instead of ~22; one touches walk.js.

## Verdict

Not ready as written. The reviewers' fixes together mostly add specification to scope the goals don't need. Approve once rewritten as Alternative F with the game-root interface, a narrow boundary check, Piece 3 byte-identical and a time-boxed Risks table.
