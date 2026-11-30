# Step 783: main.js: New game enters Brindlemere first, so the Prologue's chronicle lies over the map (newGame)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). `main.js` is the coordinator
(page D37; written by the cloud writer and reviewed): it builds the Engine and runs New game and Continue. ES module, named exports
only, no default export. Comments say why, briefly. All the other files are written and reviewed: change only `main.js`.

**Why.** The chronicle page the author approved (card CK-84; step 782 of this card; the pictures
`plans/v2-chronicle/assets/ck84-green-cover-and-page.png` and `chronicle-style-lost.png`) is a dark **see-through** panel **over the
map**. At New game the Prologue's cover and chronicle come from the pack's start script (`[{quest: 'lost-things', to: 'on'}, {cover:
'prologue'}]`), and `newGame` runs that script **before** it enters the start place: there is no map yet, so the chronicle's veil lies
over black. The old game showed its cover and chronicle over the village (it entered the map first).

**File.** `main.js` only. Change only the function `newGame`. Change nothing else.

**`newGame(engine)` today**, in this order: (1) `await engine.runner.run(engine.content.pack.start || [])`; (2) `await
engine.walk.enter(engine.content.game.start.at, null)`; (3) Rowan's facing from `game.start.facing` (with `setAt`); (4) `await
engine.hud.show(true)`; (5) `engine.input.push(engine.walk.mode)` last (so the game is idle only once the HUD is drawn).

**Do.** The new order:

1. `await engine.walk.enter(engine.content.game.start.at, null)` **first**: the start place is loaded, Rowan put on it, and the screen
   fades in on Brindlemere (no mode is pushed yet, so no key moves him).
2. Then `await engine.runner.run(engine.content.pack.start || [])`: the cover is drawn over the map (its own black hides it), and its
   chronicle over the map seen through the veil.
3. Then `await engine.walk.refresh()`: the script has switched a quest on, so the people, things, blocks and light that depend on it
   are worked out again (`enter` worked them out before the script).
4. Then (3), (4) and (5) of today, unchanged: the facing, the HUD, the walking mode last.

A comment says why the map comes first (the approved chronicle is over the map).

**Acceptance test.** `node plans/v2-chronicle/tests/step-783.mjs` (about 30 s: the real game in headless Chromium from the title, with
real keys). Syntax first: `node --check main.js`.
