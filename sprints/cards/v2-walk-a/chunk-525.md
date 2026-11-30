# Step 525: systems/map.js part 2: the camera (lookAt, toScreen)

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

Add to the object `createMap(engine)` returns (part 2; keep `load`, `current`, `setBlocks`, `solid`). The camera is the map pixel at
the screen's top-left corner; moving it moves both pictures (there is no camera in the drawing layer: the pictures are drawn at
minus the camera). `W`, `H` are `engine.config.SCREEN.W` and `.H`; the map is `w * tile` by `h * tile` pixels.

- `lookAt(px, py)`: centres the camera on the map pixel `px, py`, then stops it at the map's edges:
  - camera x = `Math.round(px - W / 2)`, kept between 0 and `mapWidth - W`; the same for y with `H` and the map's height.
  - A map narrower than the screen is centred instead, whatever the point: camera x = `-Math.floor((W - mapWidth) / 2)` (Rowan's
    house, 224 px wide, is drawn from screen x 48). The same for a map lower than the screen.
  - Then move the ground and over handles to `(-cameraX, -cameraY)`.
- `toScreen(px, py)`: `{x: px - cameraX, y: py - cameraY}`.
- After `load` the camera is at 0, 0 (the pictures at 0, 0) until the first `lookAt`.

**Acceptance test.** `node plans/v2-walk-a/tests/step-525.mjs` (about 10 s: Node with stand-ins, then headless Chromium with the real
drawing layer, comparing the screen with Brindlemere's picture). Syntax first: `node --check systems/map.js`.
