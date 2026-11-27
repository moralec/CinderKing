# Step 702: hook.js part 2: what the suite reads (player, party, inventory, gold, battle, menu, quests, places ...)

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

**Used here:** `./core/hero.js` `derive(hero, items, rules)` (`{maxHp, ac, attack, damage, xpNext, proficiency}`), `./core/bag.js`
`rows(state, items)`, `./core/story.js` `journal(pack, state)`, `placesOn(pack, mapId, state)` (`[{who, spot, facing, pose}]`),
`./core/content.js` `resolve(content, 'map#spot')`; `engine.state`, `engine.content` (`items`, `srd.rules`, `layouts.menu.entries`
(`["items", "gear", "sheet", "journal", "save"]`), `texts.menu` (the words: `{"items": "Items", ...}`), `texts.credits`, `game.start`,
`pack`), `engine.input.top()`, `engine.talk.open()`, `engine.battle.view()` (`{active, log, lastRoll, result}`), `engine.map.current()`.

**File.** `hook.js` only. Change nothing else.

**Do.**

Add these **getters** to `window.__game` (part 2; keep the five of part 1), each read from the engine every time:

- `player`: `{x, y, map, facing}` from `engine.state.at`.
- `party`: a list of one, Rowan: `{name, level, xp, hp, maxHp, ac, attack, damage, xpNext}` from `engine.state.hero` and
  `derive(hero, engine.content.items, engine.content.srd.rules)`; `hp` is `hero.hp`, or `maxHp` while `hero.hp` is `null`.
- `inventory`: `rows(engine.state, engine.content.items)`.
- `gold`: `engine.state.gold` (exact, not rounded).
- `battle`: a copy of `engine.battle.view()`.
- `menuOpen`: `true` when the top mode's name starts with `'page:'`.
- `menuOptions`: the words of `layouts.menu.entries` (`texts.menu[entry]` for each).
- `dialogueOpen`: `engine.talk.open()`.
- `quests`: a copy of `engine.state.quests` (id -> `{stage, done}`, as step 607; the suite reads it). `journal`: `journal(engine.content.pack, engine.state).quests` (what the Journal page lists; merge of 27 Nov).
- `start`: a copy of `engine.content.game.start`.
- `places`: who stands where now on the current map: for each of `placesOn(pack, map.id, state)`, `{who, x, y, facing}` with `x, y`
  from `resolve(engine.content, map.id + '#' + spot)` and `facing` from the pack.
- `flags`: a copy of `engine.state.flags`. `credits`: a copy of `engine.content.texts.credits`.

**Acceptance test.** `node plans/v2-m4-a/tests/step-702.mjs` (seconds; Node, with a pretend window, the card's content, the real core files and stand-ins). Syntax first: `node --check hook.js`.
