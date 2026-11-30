# Step 540: systems/walk.js part 1a: entering a map (createWalk: enter, refresh, busy, mode)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its
tests can run it in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place
coordinate in code; positions and colours come from `engine.content.layouts`. Errors are thrown as `Error` with a message naming the
value. Comments say why, briefly. Files from earlier cards are here: `core/` (`tiled.js`, `content.js`, `state.js`, `story.js`,
`hero.js`, `clock.js`, ...), `systems/map.js` and `systems/actors.js` (card V2WA), and the base: `config.js`, `gfx/screen.js`,
`gfx/text.js`, `gfx/draw.js`, `gfx/fx.js`, `input.js` (card V2BA).

**What walk.js uses of the engine** (the systems of card V2WA and the base): `engine.map` (`load(id)`, `current()`, `setBlocks(names)`,
`solid(x, y)`), `engine.actors` (`setPlaces(list)`, `setThings(list)`, `put(who, x, y, facing)` (promises), `face(who, dir)`,
`step(who, dir)` (a promise), `at(x, y)`, `where(who)`), `engine.fx` (`fade('out' | 'in')` a promise, `overlay(def)`,
`isBlack()`), `engine.runner.run(steps)` (a promise; runs a script), `engine.content` (`pack`, `overlays`, `maps`), `engine.state`.

**File.** `systems/walk.js` only. Change nothing else.

**Do.**

Create `systems/walk.js` (part 1a; about 240 lines when the walking mode is whole). It is the walking mode: what each key does on the
map. It never draws and holds no story text. Import only: `placesOn`, `thingsOn`, `gateFor`, `lockFor`, `closedBlocks`,
`lightFor` from `../core/story.js`; `doorAt`, `exitAt` from `../core/tiled.js`; `resolve` from `../core/content.js`; `setAt` from
`../core/state.js` (later steps use the imports this one does not). Export:

- `createWalk(engine)`: returns `{mode, enter, refresh, busy}`:
  - `mode`: `{name: 'walk', press(action)}`, the object pushed on the input stack. In this step `press` does nothing (step 541 fills it).
  - `refresh()`: a promise. Works out again what the story says for the current map (`engine.map.current()`), with
    `pack = engine.content.pack` and `state = engine.state`:
    1. `engine.map.setBlocks(closedBlocks(pack, map.id, state))`.
    2. `await engine.actors.setPlaces(...)`: for each entry of `placesOn(pack, map.id, state)` (`{who, spot, facing, pose}`), its cell
       from `resolve(engine.content, map.id + '#' + spot)`, giving `{who, x, y, facing, pose}` (in that order of keys).
    3. `await engine.actors.setThings(...)`: for each of `thingsOn(pack, map.id, state)` (`{id, spot, sprite, solid}`), its cell the same
       way, giving `{id, x, y, sprite, solid}`.
    4. The light: `id = lightFor(pack, map.id, state)`; `engine.fx.overlay(engine.content.overlays[id])`, or `engine.fx.overlay(null)`
       when `id` is `null`. An id `content.overlays` lacks throws naming it.
  - `enter(ref, from)`: a promise. `ref` is a place `'map#name'`; `from` the map he came from or `null` (kept for later steps).
    In order: if `engine.fx.isBlack()` is false, `await engine.fx.fade('out')`; `await engine.map.load(<map of ref>)`;
    `await refresh()`; `p = resolve(engine.content, ref)`; `await engine.actors.put('rowan', p.x, p.y, p.facing)`;
    `setAt(engine.state, map, p.x, p.y, p.facing)`; `await engine.fx.fade('in')`.
  - `busy()`: `true` from the start of `enter` to its end (and, from step 541, while a key's step or travel is in progress), else
    `false`. Make sure it is `false` again even if something throws.

**Acceptance test.** `node plans/v2-walk-b/tests/step-540.mjs` (seconds; Node, with the real core files and the exported maps, and
stand-ins for the map, actors, fx and runner that record what they are asked). Syntax first: `node --check systems/walk.js`.
