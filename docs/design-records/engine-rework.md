---
design: engine-rework
status: approved
review: docs/designs/engine-rework/review/consolidated_review_report.md
approved-by: operator
approved-on: 2026-11-30
approval-quote: yes
opened-on: 2026-11-30
needs-design-because: 1. new modules (tools/build.mjs, the sample game, the lift suite part), 2. data shapes others read change (game.json save_key, layouts.gear.hero, the save functions' signatures), 3. crosses the engine/game boundary for every later game, 5. hard to undo (the engine's names and build change for every game)
---

# Engine and game apart (the engine-style rework), Half 1

The author (30 Nov): "Start wiring the game in an engine style like Unreal?"; "Stop coding for this game, focus on content reusing
the pieces we got. Use for another game that is similar."; "My main objective is to lift and shift this engine to another place. And
to get closer to both the concepts of Pokemon (small code, lots of content going through it) and Unreal (engine behind the game)."

Design: docs/designs/engine-rework/design.md (Draft 4, written by Fable), brainstorm.md beside it. Reviews in
docs/designs/engine-rework/review/: the full five-stage review of Draft 1 (consolidated_review_report.md), the critic re-review of
Draft 2 (critic_rereview_report.md) and the readiness re-review of Draft 3 (readiness_rereview_report.md).

Approved scope: **Half 1 only** (lift the engine): names out of the engine (4 Qwen cards), one game folder and `tools/build.mjs`, a
sample game (hero Tamsin, two maps), eight kept saves, the boundary check, then a test on the Anbernic RG40XXV and merge into `main`.
Half 2 (the compiler for any game) is not approved: it gets its own design at docs/designs/compiler-any-game/.

Decisions by the author, 30 Nov: N1 the second game shares rules, world and style; N2 each game has its own `data/srd/`; N3 the engine
stays in `game-v2/`; N4 committed and branched (`prologue-frozen`, `engine-rework`), merge into `main`; N5 commit; N6 no fixes to the
frozen version (the November review waits); N7 the mechanics list first; N8 no game work until the engine is done; the smaller shape
(Alternative F) over the full entity model; two halves, each ending with a handheld test; time box 10 sessions (Half 1: 3, kill point
end of session 4); Piece 2 (fixed ids) in, in Half 2; "engine done" = every goal's measure passes.

## Amendments after approval

- 30 Nov (author: "yes", to loosening N8 after the story review showed 8 chapters, 18 new main places and about 45 quest
  steps): N8 becomes "no chapter wiring until the compiler is ready; story, maps and art go ahead now". Chapter 1's beat
  sheet, words, maps, art and data may proceed during the rework; compiling a chapter into the game waits for Half 2's
  phases 1-3 (fixed ids, no old build, new quests and any chapter).
- 30 Nov, Phase 1.0 clarifications: a picture in a game folder passes when it is in the game folder or is one of the
  engine's own pictures (fonts, four HUD icons); row 1.1.4 also removes `gear.rowan` from the sample game's layouts; the
  sample play-through checks the hero by `party[0].name` and the drawn sheet id (the hook has no hero id).
- 1 Dec, North Star (author: "Solarus and Tuxemon should be our North Star"): studies in
  docs/designs/engine-rework/north-star/ (solarus.md, tuxemon.md, revisit.md). The revisit found Half 1 matches their
  engine/game split and keeps it unchanged; the save-name card copies Solarus's `write_dir`. Author's answers to the
  revisit's seven questions: "1a. 2a. 3a. 4a. 5a. 6a. 7A." (all recommended; they shape Half 2, whose own design records them).
- 1 Dec, Phase 1.1 card order: card 2 (actors, V2NA) runs before card 1 (walk/reach, V2NW), because card 1's sample-game
  tests need the hero in the cast; then card 3 (V2NR) and card 4 (V2NS). Card 4 also repairs step-641, 642, 646, 701 and
  r30 (row 1.1.10's general wording). Code comments may still say Rowan (the boundary check's rule).
- 1 Dec, Phase 1.2: the build's code lives with the engine, `game-v2/build.mjs`; `tools/build.mjs` is a one-line entry that
  imports it. Reason: a copy of the engine folder (the card pipeline's and the review tests' work copies) has no `../tools/`,
  so `npm run ship` must find the build inside the folder (r13 failed otherwise). Same commands, same output; the boundary
  check reads both files. Row 1.2.8 (the Powerboat port's launcher) needs no change: the launcher opens the shipped folder's
  index.html, and the new bundle name lives only in that page; the port folder gets the new build in Phase 1.3.

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| B1 | No way to run the engine on a second game folder | fixed | Draft 4: `tools/build.mjs --content`, output layout, esbuild lookup, engine vs game pictures |
| B2 | The compiler reads an old build outside the repo | deferred | Half 2, the compiler-any-game design (every read listed in readiness_rereview_report.md) |
| B3 | Boundary check had no matching rule | fixed | named id sets, string literals, comments blanked only, allow-list |
| B4 | Phase 5 contradicted approved Piece 3 | deferred | Half 2; Piece 3 runs as approved there |
| B5 | Stale status, CUJ 5 contradicted N6 | fixed | Decisions list; CUJ 5 removed |
| B6 | Three paths for the word list | deferred | Half 2 (`load_vocab` resolved from the tools' own location) |
| E1-E4 | Entity schema, parts and moments contracts, part registry, play-through reading old lists | rejected | the entity model was dropped for Alternative F; "one list per map" is a Future Improvement |
| M1 | No Risks section | fixed | Risks table with time box and kill points |
| M2 | Game names missed in engine JS | fixed | hook.js:239, gear.js:84, data-check, v2play, bundle global, camelCase renames |
| M3 | Save key API | fixed | one argument form; every caller and broken test named (r15, r26, step-522, 704, 821, 869) |
| M4 | Guards unspecified | fixed | eight kept saves mapped to play.mjs steps; strict readSave check plus loose hook check |
| M5 | Retiring step tests; review tests | fixed | v2-superseded.txt for step tests; review tests edited, never retired; r13 updated |
| M6 | Branches and pipeline machinery | fixed | frozen build via git archive outside the repo; v2pipe.sh unchanged |
| M7 | Missing alternatives | fixed | Alternatives A-F and a sub-decision table |
| M8 | New data shapes open | fixed | "What a game folder must hold" table incl. cast frame, outfits, battle scale, map id, door out |
| M9 | Pipeline stays green | fixed | new tests throw the suite's Wait until their tool exists; `lift` part v2-only |
| M10 | No named test cases | fixed | per new file, in the Verification Plan |
| M11 | Undefined terms | fixed | glossary after the Overview |
| M12 | Writing | fixed | plan cells start with a verb; one name per thing |
| R2-1 | Prologue code in the emitter outside STAGING | deferred | Half 2 design, item 1 |
| R2-2 | Quest schema vs Piece 3; fit.py old box; draft-kind grammars; needs-code features | deferred | Half 2 design, items 3-8 |
| H1 | data-check.mjs engine vs game roots | fixed | ENGINE and CONTENT roots, moved to Phase 1.0 |
| H2 | Sample play-through unspecified | fixed | builds to a temp folder, own session, seven checked steps |
| S-nits | Style and structure nits across the reviews | fixed | taken where cells were rewritten |
