# Card V2NA: the actors know the hero by the cast's id (step 917)

Engine rework, Half 1, Phase 1.1 "Names out", row 1.1.2 (docs/designs/engine-rework/design.md; approved 30 Nov, record
docs/design-records/engine-rework.md). The design's **card 2**. CinderKing's names leave the engine so a second game (the sample game,
`game-v2/test/sample-game/`: hero `tamsin`, "Tamsin") runs on the same code.

| step | file | what |
|---|---|---|
| 917 | `systems/actors.js` | `const heroId = cast.hero.id`; every `'rowan'` reads it; `rowanOutfit` is `heroOutfit`; `at()` returns the id as it is |

**Queue this card first, before V2NW (the design's card 1).** The design orders walk/reach (card 1) before actors (card 2), but on the
sample game neither can be tested alone in that order: with walk.js changed first, `actors.put('tamsin')` throws "tamsin is not in the
cast" (actors.js knows only `'rowan'`). With this card first, its own test drives the actors directly from the sample game's title page
(no New game), and V2NW's tests then play the sample game from New game. Between this card and V2NW the sample game cannot start a
New game (walk.js still puts `'rowan'`, which the sample's cast lacks); CinderKing is unaffected (its hero id is `rowan`), and no landed
test plays the sample game (`lift.sample.play` waits for Phase 1.2).

**Test:** `tests/step-917.mjs`, on the sample game through `tests/_sample.mjs` (the build's engine code served with the sample game's
`data/` and `assets/`, and only the engine's own pictures from the build: fonts and the four HUD icons). It FAILS on the current tree
(source: `rowanOutfit` and `'rowan'` in the code; behaviour: `actors.put('tamsin', ...)` throws "tamsin is not in the cast") and PASSES
with the reference (`hero-actors.diff`). It reads the code with comments blanked, the boundary check's rule (design "The boundary
check"): comments may still say Rowan.

**Older tests:** the reference was run against every landed step test not in `sprints/v2-superseded.txt` (164) and the 52 review tests,
as `sprints/v2pipe.sh` runs them. **None breaks.** (Already failing on the tree before this card: `test/review/r52-containers-real.mjs`,
"B leaves it in the barrel ... and 5 XP (0 -> 7)", from the XP-for-firsts change; not this card's. `step-896`, `step-910`, `r22`, `r31`
failed once under a parallel run and pass alone: timing.)

**After landing (Claude):** nothing to repair. No `after-landing.patch`.

Suggested queue entry (not queued):
`{"round": "V2NA", "folder": "v2-hero-actors", "theme": "engine-v2", "steps": [917], "needs": [], "check": "node plans/v2-hero-actors/tests/step-917.mjs", "cap": 90, "retries": 0, "stop_on_fail": true, "start_dir": "/home/moralec/Work/CinderKing/game-v2"}`
