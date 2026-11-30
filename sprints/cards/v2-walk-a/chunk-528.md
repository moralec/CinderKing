# Step 528: systems/actors.js part 3: walk to a cell by the shortest way (walkTo)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` is an ES
module with **named exports only** (no default export). It draws **only through the engine object** it is given (`engine.screen`,
`engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its tests can run it in
Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place coordinate in code.
Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/`
(`tiled.js` and `content.js` from the steps before this one, `clock.js`, `state.js`, `story.js`, ...), and the base: `config.js`,
`gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`, `gfx/fx.js`, `input.js` (card V2BA).

**The drawing layer, as used here** (pages D31, D33): `engine.screen.loadImage(key, url)` and `engine.screen.loadSheet(key, url, fw,
fh)` return promises; `engine.screen.free(key)`; `engine.screen.getJson(path)`. `engine.draw.image(layer, key, x, y)` and
`engine.draw.sprite(layer, key, frame, x, y)` draw a picture with its **top-left corner** at screen point `x, y` and return a handle
`{move(x, y), frame(n), depth(n), show(on), destroy()}`; on one layer a higher depth is drawn in front. Layers used: `ground`,
`actors`, `over`. `engine.config.SCREEN` is `{W: 320, H: 240}`, `engine.config.TILE` 16, `engine.config.WALK_MS` the time of one step.

**File.** `systems/actors.js` only. Change nothing else.

**Do.**

Add to the object `createActors(engine)` returns (part 3; keep everything of parts 1 and 2).

- `walkTo(who, x, y)`: a promise, resolved when `who` stands on `x, y`. Find the shortest way over free cells with a breadth-first
  search (up, down, left, right), then walk it with `step`, one step after another. A cell is free when `engine.map.solid(x, y)` is
  false and `at(x, y)` is `null`, or is a thing with `solid: false`, or is `who` themselves. Already there: resolves at once.
  No way there: rejects with `Error('no path for "<who>" to <x>,<y>')` and nobody moves. A `who` not on the map rejects naming it.

**Acceptance test.** `node plans/v2-walk-a/tests/step-528.mjs` (about 15 s: Node with stand-ins, then headless Chromium with the real
drawing layer: Rowan drawn on Brindlemere, and one real step). Syntax first: `node --check systems/actors.js`.
