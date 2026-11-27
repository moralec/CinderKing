# Step 700: main.js part 2c: New game and Continue (newGame, continueGame)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file is an ES module with
**named exports only** (no default export, no classes of our own). Only `gfx/` files, `input.js` and `audio.js` may name `Phaser`;
nobody imports it. No story word, person, item or place coordinate in code; numbers that are content come from `engine.content`.
Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/`
(`rng.js`, `clock.js`, `state.js`, `bag.js`, `cond.js`, `story.js`, `hero.js`, `effects.js`, `textfit.js`, `shop-rules.js`,
`battle-rules.js`, `tiled.js`, `content.js`, `store.js`), the base (`config.js`, `gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`,
`gfx/fx.js` part 1, `input.js`, `hook.js` part 1, `main.js` part 1, `index.html`; card V2BA), `systems/map.js`, `systems/actors.js`
(V2WA), `systems/walk.js` parts 1-2, `pages/parts.js`, `pages/hud.js` (V2WB, V2TB), `systems/runner.js`, `systems/talk.js`,
`systems/triggers.js` (V2TA, V2TB), the pages (V2PA, V2PB) and `systems/battle.js`, `systems/defeat.js` (V2XA).

**What main.js is** (page D37; part 1 is card V2BA step 493): the coordinator. It starts everything in order and holds no rule
and no drawing of its own: no Phaser, no `window.__game`, no screen number. Part 1's `start()` boots the screen, makes the clock,
input, text, draw and fx, pushes an empty walking mode, installs the hook and sets `engine.ready`. These steps make it the whole game:
the content, the state, every system and page, the runner's table of commands, and the title.

**Used here:** `core/store.js` `readSave(storage, content)` (card V2PA: `{state, dropped}` or `null`), `core/rng.js` `makeRng(seed)`,
`core/state.js` `setAt`; `engine.runner.run(steps)`, `engine.walk` (`enter(ref, from)` with `'map#name'` or a saved place
`{map, x, y, facing}`; `mode`), `engine.input.push(mode)`, `engine.hud.show(on)`, `engine.actors.face(who, dir)`, `engine.storage`
(the storage object), `engine.content.game.start` (`{at, facing, home, gold, hero}`), `engine.content.pack.start` (the script run at
New game, APPENDIX-A A4: switches the first quest on, shows the Prologue's cover).

**File.** `main.js` only. Change nothing else.

**Do.**

Add to `main.js` (part 2c; keep everything before) and export:

- `newGame(engine)`: async. In order: `await engine.runner.run(engine.content.pack.start || [])` (the cover is shown over the
  title's black, before any map); `await engine.walk.enter(game.start.at, null)`; if `game.start.facing`, turn Rowan that way
  (`engine.actors.face(<hero id>, facing)`) and `setAt` his place with it; `await engine.hud.show(true)`; then
  `engine.input.push(engine.walk.mode)` (last, so the game is idle only once the HUD is drawn).
- `continueGame(engine)`: async. `r = readSave(engine.storage, engine.content)`; `null` rejects with `Error('no save to continue')`.
  `engine.state = r.state`; `engine.rng = makeRng(r.state.rng)` (the dice go on from the saved seed); if `r.dropped` lists ids, one
  `console.log` naming them; `await engine.walk.enter(engine.state.at, null)` (the saved place); `await engine.hud.show(true)`;
  `engine.input.push(engine.walk.mode)`. It does not run the start script.

**Acceptance test.** `node plans/v2-m4-a/tests/step-700.mjs` (seconds; Node, with the real core/store.js and stand-ins that record what they are asked). Syntax first: `node --check main.js`.
