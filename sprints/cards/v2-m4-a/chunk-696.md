# Step 696: systems/walk.js part 3b: fights in the wheat (encounters after a step; encounters(on))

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

**The pack's encounters** (`engine.content.pack.encounters`, APPENDIX-A A4.6): `{"map": "field", "zone": "wheat", "when": "armed",
"rate": 0.5, "foes": ["rat", "bat"], "backdrop": "plains"}`; `backdrop` (optional) is a biome of `data/backdrops.json`.
`story.encounterFor(pack, mapId, zoneNames, state)` gives the first true entry for those zones or `null`; `tiled.zonesAt(map, x, y)`
the names of the zones holding a cell.

**File.** `systems/walk.js` only. Change nothing else.

**Do.**

Add to `systems/walk.js` (part 3b; keep everything before). Import also `zonesAt` from `../core/tiled.js` and `encounterFor` from
`../core/story.js`.

- **After a plain step** (the last rule of the arrows: Rowan stepped onto a free cell `x, y` and `setAt` was called), while encounters
  are on: `zones = zonesAt(map, x, y)`; with none, nothing. Else `e = encounterFor(pack, map.id, zones, state)`; if `e` is not `null`
  and `engine.rng.chance(e.rate)`: `foe = e.foes[engine.rng.int(e.foes.length)]`, then `await engine.battle.fight(foe, {backdrop:
  e.backdrop ?? null})`, then `await refresh()` (a lost fight may have moved him home). All of it inside the press, so `busy()` stays
  true through the fight. A press that does not step (a wall, a door, a turn only) asks no dice. Use only `engine.rng`, never
  `Math.random`.
- `encounters(on)`: a new function on the object `createWalk` returns: `false` stops the fights after steps, `true` brings them back
  (on at first). The test hook's `setEncounters` calls it.

**Acceptance test.** `node plans/v2-m4-a/tests/step-696.mjs` (seconds; Node, with the real core files, the test map "field" and stand-ins that record what they are asked). Syntax first: `node --check systems/walk.js`.
