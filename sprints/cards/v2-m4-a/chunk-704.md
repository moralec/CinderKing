# Step 704: hook.js part 4: set-ups, part 2 (travel, battles, defeat, save, load)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file is an ES module with
**named exports only** (no default export, no classes of our own). Only `gfx/` files, `input.js` and `audio.js` may name `Phaser`;
nobody imports it. No story word, person, item or place coordinate in code; numbers that are content come from `engine.content`.
Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/`
(`rng.js`, `clock.js`, `state.js`, `bag.js`, `cond.js`, `story.js`, `hero.js`, `effects.js`, `textfit.js`, `shop-rules.js`,
`battle-rules.js`, `tiled.js`, `content.js`, `store.js`), the base (`config.js`, `gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`,
`gfx/fx.js` part 1, `input.js`, `hook.js` part 1, `main.js` part 1, `index.html`; card V2BA), `systems/map.js`, `systems/actors.js`
(V2WA), `systems/walk.js` parts 1-2, `pages/parts.js`, `pages/hud.js` (V2WB, V2TB), `systems/runner.js`, `systems/talk.js`,
`systems/triggers.js` (V2TA, V2TB), the pages (V2PA, V2PB) and `systems/battle.js`, `systems/defeat.js` (V2XA).

**What hook.js is** (page D39, APPENDIX-A A10; part 1 is card V2BA step 492): `installHook(engine)` puts `window.__game` on the
page, the only way the test suite reads the game. It only **reads** the engine, except the set-ups listed in A10 (`actions`). Part 1
has the getters `ready`, `idle`, `mode`, `screen` and the function `drawn()`, written in one object literal. **From here it may
import from `./core/` files** (pure readers, as named in each step), never from `systems/`, `pages/` or `gfx/`, and never Phaser.
Everything else comes through `engine`. A value the hook gives is a fresh copy: changing it changes nothing in the game.

**Used here:** `./core/store.js` `writeSave(state, storage, when)` (`true` when written), `readSave(storage, content)` (`{state,
dropped}` or `null`); `./core/rng.js` `makeRng(seed)`; `engine.walk` (`enter(ref, from)`, `encounters(on)`), `engine.battle.fight(foe,
opts)`, `engine.defeat.force(outcome)`, `engine.rng.seed()`, `engine.storage`, `engine.content.srd.monsters.monsters` (the list of
monsters, each with `id`).

**File.** `hook.js` only. Change nothing else.

**Do.**

Add to `window.__game.actions` (part 4; keep everything before):

- `travel(ref)`: async: `await engine.walk.enter(ref, engine.map.current().id)`; resolves `true`.
- `startBattle(foe, opts)`: a foe not in `srd.monsters.monsters` returns `false`. Else start `engine.battle.fight(foe, opts || {})`
  **without waiting** (the fight goes on with keys; an error is logged with `console.error`) and return `true`.
  `forceBattle(foe)`: the same with `{}`.
- `setEncounters(on)`: `engine.walk.encounters(on)`; `true`.
- `forceDefeat(outcome)`: `engine.defeat.force(outcome)`; `true`.
- `save()`: first `engine.state.rng = engine.rng.seed()` (the dice are saved where they are), then return `writeSave(engine.state,
  engine.storage, new Date().toISOString())`.
- `load()`: async: `r = readSave(engine.storage, engine.content)`; `null` resolves `false`. Else `engine.state = r.state`,
  `engine.rng = makeRng(r.state.rng)`, `await engine.walk.enter(engine.state.at, null)`; resolves `true`.

**Acceptance test.** `node plans/v2-m4-a/tests/step-704.mjs` (seconds; Node, with a pretend window, the card's content, the real core files (store.js too) and stand-ins). Syntax first: `node --check hook.js`.
