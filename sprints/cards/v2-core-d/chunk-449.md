# Step 449: core/state.js: the new state keeps the hero's name and class

Feature: **engine v2** (code). `core/hero.js` (steps 440-445) works out numbers from the hero's class, so the game state must carry it.

**File.** `core/state.js` only. Change nothing else.

**Do.** In `newState(game, rules)`, when `game.start.hero` has `name` and/or `cls`, copy them into `state.hero.name` and
`state.hero.cls` (next to `level`, `xp`, `hp`, `stats`, `worn`). When they are missing, add nothing. Keep everything else as it is.

**Acceptance test.** `node plans/v2-core-d/tests/step-449.mjs` (seconds). Syntax first: `node --check core/state.js`.
