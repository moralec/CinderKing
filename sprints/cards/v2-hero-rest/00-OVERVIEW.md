# Card V2NR: the rest of the engine finds the hero by the cast's id (steps 920-922)

Engine rework, Half 1, Phase 1.1 "Names out", row 1.1.3 (docs/designs/engine-rework/design.md; approved 30 Nov, record
docs/design-records/engine-rework.md). The design's **card 3**. Queue after V2NW has landed (its tests play the sample game from New
game, which needs V2NA and V2NW). It touches five small files, so it is three steps of one or two files each; the card format holds
that (a card is a list of steps, each with its own `touches`), so the card is not split.

| step | files | what |
|---|---|---|
| 920 | `systems/hint.js`, `systems/gains.js` | `actors.where(engine.content.cast.hero.id)` in place of `'rowan'` (the yellow arrow; the gain pop-ups' anchor) |
| 921 | `systems/animals.js`, `hook.js` | the same in animals' `update()` and the hook's `blocked()`; `party[0].name` is `hero.name` (no `'Rowan'` fallback) |
| 922 | `pages/gear.js` | the Gear page draws the hero at `L.hero`, scaled `L.hero_scale` (were `L.rowan`, `L.rowan_scale`) |

`hook.js` is touched again by card V2NS (step 926): the cards-same-file rule, queue V2NS only after this card has landed.

**Tests**, on the sample game (`game-v2/test/sample-game/`, hero `tamsin`) from New game, through `tests/_sample.mjs`; each also checks
its files' code (comments blanked) has no `rowan` in any case:

- `tests/step-920.mjs`: `tamsin` put below the chest (sample-yard 12,4, facing up): one arrow is drawn, its first row over the chest's
  cell at the thing's height (thing_dy), give or take the bob; `gains.show([{kind: 'xp', n: 5}])` draws "+5 XP" at his cell's top
  middle plus `layouts.gains.xp` dx, dy.
- `tests/step-921.mjs`: `party[0].name` is "Tamsin"; with the state's name emptied it is empty (no made-up name); `blocked()` is false on
  his own cell, true on the keeper's (4,5), false on the free cell beside him; a fresh animals system asks the actors for `tamsin`.
- `tests/step-922.mjs`: with `gear.hero` moved to [40, 50] scale 2 (and `gear.rowan` left at [34, 44] scale 1), the Gear page draws his
  sheet `tamsin-0.png` once, at [40, 50], 96 px wide.

Fail, then pass: on the current tree, on the tree with V2NA and V2NW landed, and (920 -> 921 -> 922) on the tree with this card's
earlier steps in, each FAILS; with the reference (`hero-rest.diff`) each PASSES. Evidence in this card's report.

**Older tests that break** (the reference, on top of V2NA and V2NW, against the 164 landed step tests and the 52 review tests):

| test | breaks because | repair (in `after-landing.patch`) |
|---|---|---|
| `sprints/cards/v2-animals/tests/step-846.mjs` | its stand-in engine has no `content`; animals.js reads `engine.content.cast.hero.id` | add `content: { cast: { hero: { id: 'rowan' } } }` to the stand-in |
| `sprints/cards/v2-gear/tests/step-898.mjs` | it sets `layouts.gear` to its own copy with `rowan` / `rowan_scale` and looks for the sheet at `LAY.rowan` | its copy says `hero` / `hero_scale`; `LAY.rowan` becomes `LAY.hero` (7 places) |

Plus row 1.1.4 (Claude, after this card): `gear.rowan` and `gear.rowan_scale` come out of **both** `game-v2/data/layouts.json` and
`game-v2/test/sample-game/data/layouts.json` (the approved record's amendment of 30 Nov). In the same patch.

Each repaired test was run on the reference tree with the patch applied, and passes; nothing is retired.

**After landing (Claude):** `patch -p1 < sprints/cards/v2-hero-rest/after-landing.patch` from the repository root, then the step tests
and review tests again, and `node game-v2/test/data-check.mjs --content game-v2` and `--content game-v2/test/sample-game`.

Suggested queue entry (not queued; after V2NW has landed):
`{"round": "V2NR", "folder": "v2-hero-rest", "theme": "engine-v2", "steps": [920, 921, 922], "needs": [], "check": "node plans/v2-hero-rest/tests/step-922.mjs", "cap": 120, "retries": 0, "stop_on_fail": true, "start_dir": "/home/moralec/Work/CinderKing/game-v2"}`
