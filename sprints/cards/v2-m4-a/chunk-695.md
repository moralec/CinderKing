# Step 695: systems/walk.js part 3a: START opens the Start menu

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file is an ES module with
**named exports only** (no default export, no classes of our own). Only `gfx/` files, `input.js` and `audio.js` may name `Phaser`;
nobody imports it. No story word, person, item or place coordinate in code; numbers that are content come from `engine.content`.
Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/`
(`rng.js`, `clock.js`, `state.js`, `bag.js`, `cond.js`, `story.js`, `hero.js`, `effects.js`, `textfit.js`, `shop-rules.js`,
`battle-rules.js`, `tiled.js`, `content.js`, `store.js`), the base (`config.js`, `gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`,
`gfx/fx.js` part 1, `input.js`, `hook.js` part 1, `main.js` part 1, `index.html`; card V2BA), `systems/map.js`, `systems/actors.js`
(V2WA), `systems/walk.js` parts 1-2, `pages/parts.js`, `pages/hud.js` (V2WB, V2TB), `systems/runner.js`, `systems/talk.js`,
`systems/triggers.js` (V2TA, V2TB), the pages (V2PA, V2PB) and `systems/battle.js`, `systems/defeat.js` (V2XA).

**What walk.js is now** (parts 1 and 2: cards V2WB steps 540-541, V2TB): `createWalk(engine)` returns `{mode, enter, refresh,
busy}`; `mode` is `{name: 'walk', press(action), busy()}`; `press` is ignored while `busy()`; arrows turn and step (doors, exits,
gates), A talks to people and uses things, entering a map fires and drains `enter` triggers. It imports from `../core/story.js`,
`../core/tiled.js`, `../core/content.js`, `../core/state.js`. It uses `engine.map`, `engine.actors`, `engine.fx`, `engine.runner`
(`run(steps)`, `running()`), `engine.triggers` (`fire`, `drain()`, `waiting()`), `engine.content`, `engine.state`. It never draws.

**New here:** `engine.pages.openMenu(engine)` (the Start menu, card V2PA: a promise resolved when the menu is closed; the walk never
imports a page), `engine.battle.fight(foeId, opts)` (card V2XA: a promise of `'won' | 'lost' | 'fled'`), `engine.rng` (`core/rng.js`
`makeRng`: `chance(p)` true with chance `p`; `int(n)` a whole number 0..n-1).

**File.** `systems/walk.js` only. Change nothing else.

**Do.**

In `mode.press(action)` (part 3a; keep everything of parts 1 and 2), `action === 'start'` (ignored while `busy()`, like every key):

1. `busy()` becomes true (until the end of these steps, even if one throws: an error is passed on and `busy()` is false again).
2. `await engine.pages.openMenu(engine)`: the menu takes the keys until it is closed.
3. If the runner is not running and triggers are waiting (`!engine.runner.running() && engine.triggers.waiting()`), `await
   engine.triggers.drain()`: a `wear` trigger fired on the Gear page runs now, back on the map.
4. `await refresh()`: places, things, blocks and light worked out again (the menu may have changed the bag or the outfit).

**Acceptance test.** `node plans/v2-m4-a/tests/step-695.mjs` (seconds; Node, with the real core files, the test map "field" and stand-ins that record what they are asked). Syntax first: `node --check systems/walk.js`.
