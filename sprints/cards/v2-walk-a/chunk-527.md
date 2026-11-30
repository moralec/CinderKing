# Step 527: systems/actors.js part 2: one step, by the clock (step)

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
`actors`, `over`. `engine.config.SCREEN` is `{W: 320, H: 240}`, `engine.config.TILE` 16, `engine.config.WALK_MS` the time of one step. `engine.clock` is `core/clock.js`'s clock: `now()` in milliseconds, `after(ms)` a promise resolved on the first frame (tick) after
`ms` have passed.

**File.** `systems/actors.js` only. Change nothing else.

**Do.**

Add to the object `createActors(engine)` returns (part 2; keep everything of part 1).

- `step(who, dir)`: a promise of nothing, resolved when a walk of one tile in direction `dir` ends. It does not check whether the cell
  is free (`walk.js` does). A `who` not on the map rejects naming it.
  - At once: `who` belongs to the new cell (`where` and `at` give it) and faces `dir`.
  - The walk takes `engine.config.WALK_MS` by `engine.clock`, never by frames counted: note `t0 = engine.clock.now()`, then loop
    `await engine.clock.after(1)`; each time, `k = Math.min(1, (now - t0) / WALK_MS)` and the sprite is drawn at the old position plus
    `k` of a tile towards the new one. When `k` reaches 1 the step is over: drawn exactly on the new cell, standing frame for `dir`.
  - While `k < 0.5` the sprite shows a walking frame: `cast.frame.walk[dir][n % length]`, where `n` counts that person's steps
    (so walking down shows 1, then 2, then 1 ...); after the half, the standing frame `cast.frame.stand[dir]`.
  - Depth follows the feet (part 1's rule). For Rowan, every position drawn also moves the camera (`engine.map.lookAt` with the
    centre of where he is drawn now) and every sprite is moved to its new screen point; for anyone else only their sprite moves.

**Acceptance test.** `node plans/v2-walk-a/tests/step-527.mjs` (seconds; Node, with a clock the test moves by hand).
Syntax first: `node --check systems/actors.js`.
