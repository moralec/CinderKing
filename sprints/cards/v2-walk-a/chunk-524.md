# Step 524: systems/map.js part 1: load and draw a map; what is solid (createMap: load, current, setBlocks, solid)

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

**File.** `systems/map.js` only. Change nothing else.

**Do.**

Create `systems/map.js` (part 1 of 2; about 240 lines in all). It loads and draws the current map: the painted ground picture, and
the over picture that is drawn above people (roofs, tree tops). It does not decide where Rowan may step and knows nothing of people.
Import only `loadMap` from `../core/content.js` and `kindAt` from `../core/tiled.js`. Export:

- `createMap(engine)`: returns an object with these methods (this step):
  - `load(id)`: a promise. First the last map's pictures are freed: destroy their handles and `engine.screen.free` their keys. Then
    `loadMap(engine.content, id, engine.screen.getJson)` gives the `GameMap` (its `ground` and `over` are paths ready to load).
    Load the ground picture with `engine.screen.loadImage('map:<id>', map.ground)` and draw it whole with
    `engine.draw.image('ground', 'map:<id>', 0, 0)`. If `map.over` is not `null`, load it as `'map:<id>:over'` and draw it on the
    layer `'over'` the same way. A new map starts with no closed blocks.
  - `current()`: the `GameMap` loaded last (`null` before the first load).
  - `setBlocks(names)`: `names` is the list of the map's `block` objects that are closed now (the story decides which). Their cells
    are solid until the next `setBlocks` or `load`. A name the map does not have throws an `Error` naming it.
  - `solid(x, y)`: `true` when the cell's kind (`kindAt`) is `'solid'` or `'water'`, or the cell is in a closed block; outside the
    map is solid (`kindAt` says so). Doors and walk cells are not solid.

**Acceptance test.** `node plans/v2-walk-a/tests/step-524.mjs` (seconds; Node, with a stand-in screen and draw that record what
was asked). Syntax first: `node --check systems/map.js`.
