# Step 703: hook.js part 3: set-ups, part 1 (keys, the bag, the hero, the story)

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

**Used here:** `./core/bag.js` `add(state, id, n)`, `addGold(state, n)` (false and no change below 0), `count(state, id)`,
`wear(state, id, item)` (throws for something with no slot); `./core/hero.js` `grantXp(hero, n, rules)` (levels gained), `outfit(hero,
items, cast)` (Rowan's sheet key); `./core/state.js` `setFlag`, `moveQuest(state, id, to)`; `engine.input.press(action)`,
`engine.actors.setOutfit(key)`, `engine.triggers.fire('wear', {item})`, `engine.walk.refresh()`, `engine.hud.refresh()`.

**File.** `hook.js` only. Change nothing else.

**Do.**

Add `actions` to `window.__game` (part 3; keep everything of parts 1 and 2): an object of functions, the set-ups of A10. This step:

- `move(dir)`, `pressA()`, `pressB()`, `pressStart()`: `engine.input.press(dir | 'a' | 'b' | 'start')`, exactly as a key; return `true`.
- `addItem(id, n)`: `n` defaults to 1; an id `engine.content.items` lacks returns `false` and adds nothing; else `add(...)` and `true`.
- `addGold(n)`: returns what `addGold(engine.state, n)` returns.
- `grantXp(n)`: `grantXp(engine.state.hero, n, rules)`, returning the levels gained.
- `equip(id)`: `false` (nothing changed) when the item is unknown, not in the bag (`count` 0) or cannot be worn (`wear` throws).
  Else `wear(state, id, item)`, `engine.actors.setOutfit(outfit(hero, items, cast))`, `engine.triggers.fire('wear', {item: id})`, `true`.
- `setFlag(flag)`: `setFlag(state, flag)`, then `engine.walk.refresh()`; `true`. `setQuest(id, to)`: `moveQuest(state, id, to)`, then
  `engine.walk.refresh()`; `true`.
- After `addItem`, `addGold`, `grantXp` and `equip`, call `engine.hud.refresh()` when there is `engine.hud`.

**Acceptance test.** `node plans/v2-m4-a/tests/step-703.mjs` (seconds; Node, with a pretend window, the card's content, the real core files and stand-ins). Syntax first: `node --check hook.js`.
