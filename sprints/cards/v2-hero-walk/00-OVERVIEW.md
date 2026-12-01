# Card V2NW: walking and reach find the hero by the cast's id (steps 918-919)

Engine rework, Half 1, Phase 1.1 "Names out", row 1.1.1 (docs/designs/engine-rework/design.md; approved 30 Nov, record
docs/design-records/engine-rework.md). The design's **card 1**, queued **after V2NA** (the design's card 2): see V2NA's overview.

| step | file | what |
|---|---|---|
| 918 | `systems/walk.js` | `const heroId = () => engine.content.cast.hero.id`; every `'rowan'` reads it; `stepRowan` is `stepHero`; the variables `rowan` are `hero` |
| 919 | `systems/reach.js` | `reachTarget` reads `engine.content.cast.hero.id` in place of `'rowan'` |

**Tests**, on the sample game (`game-v2/test/sample-game/`, hero `tamsin`) from New game, through `tests/_sample.mjs`:

- `tests/step-918.mjs`: he stands on the start spot (sample-hall 7,8); one up press moves `tamsin` one cell (and the state); B held with
  left: steps of `WALK_MS / 2`, the second starting under one walk time after the first; walking into the door (7,10) changes the map
  to `sample-yard`; walk.js's code (comments blanked) has no `rowan` in any case (`stepRowan`, `'rowan'`, a variable `rowan`).
- `tests/step-919.mjs`: two cells below `keeper-wren` (4,5) `reachTarget` gives her (layouts.hint.near is 2); beside her, facing her, it
  gives her at 4,5; A opens the talk box; reach.js's code has no `rowan`.

Fail, then pass: on the current tree both FAIL (the source checks; behaviour: `actors.where('tamsin')` is null, the hero is put as
`rowan`). On the tree with V2NA landed both FAIL (New game stops: "rowan is not in the cast"). With step 918's reference only, 919 FAILS
(reachTarget gives null; A does nothing). With the whole reference (`hero-walk.diff`) both PASS.

**Older tests that break** (the reference run against the 164 landed step tests and the 52 review tests, as `sprints/v2pipe.sh` runs
them): seven, all for one reason. Their stand-in engines have a `content` with no `cast`, and walk.js / reach.js now read
`engine.content.cast.hero.id` ("Cannot read properties of undefined (reading 'hero')"). Repair, by the design's rule for stand-ins (give
it the hero, do not retire it): Claude adds `cast: {hero: {id: 'rowan'}}` to each stand-in's content, right after landing.

| test | breaks because | repair (in `after-landing.patch`) |
|---|---|---|
| `sprints/cards/v2-hint-arrow/tests/step-840.mjs` | hint -> reachTarget reads `content.cast.hero.id` | `cast: { hero: { id: 'rowan' } }` in its content |
| `sprints/cards/v2-prologue-pass/tests/step-831.mjs` | walk.js reads it | the same |
| `sprints/cards/v2-replies-once/tests/step-823.mjs` | walk.js | the same |
| `sprints/cards/v2-road-voice/tests/step-855.mjs` | walk.js | the same |
| `sprints/cards/v2-small-fixes-a/tests/step-806.mjs` | walk.js | the same |
| `sprints/cards/v2-tip-triggers/tests/step-861.mjs` | walk.js | the same |
| `game-v2/test/review/r41-counter-talk.mjs` | walk.js | the same |

Each repaired test was run on the reference tree with the patch applied, and passes. Nothing is retired.

**After landing (Claude):** `patch -p1 < sprints/cards/v2-hero-walk/after-landing.patch` from the repository root, then the step tests
and review tests again.

Suggested queue entry (not queued; after V2NA has landed):
`{"round": "V2NW", "folder": "v2-hero-walk", "theme": "engine-v2", "steps": [918, 919], "needs": [], "check": "node plans/v2-hero-walk/tests/step-919.mjs", "cap": 120, "retries": 0, "stop_on_fail": true, "start_dir": "/home/moralec/Work/CinderKing/game-v2"}`
