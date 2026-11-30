# Step 487: gfx/draw.js part 2: pictures and sprites, frames, crops

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D33). Every file is an ES
module with **named exports only**. **Phaser** is the global `Phaser`; only `gfx/` files and `input.js` may name it. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Already here: `config.js`, `gfx/screen.js` (pictures
are loaded with `screen.loadImage(key, url)` and `screen.loadSheet(key, url, fw, fh)`; `screen.has(key)`), `gfx/text.js`,
`gfx/draw.js` part 1 (`rect`, `box`, handles, `drawn()`), `core/`.

**File.** `gfx/draw.js` only. Keep part 1 as it is.

**Do.**

Add to the object `createDraw(screen)` returns (part 2 of 2):

- `image(layer, key, x, y, opts)`: draws the loaded picture `key`, top-left at `x, y`, its own size. `opts` (optional):
  `{alpha}` (default 1). A `key` that is not loaded (`screen.has(key)` false) throws `Error` naming the key. Returns a handle.
- `sprite(layer, key, frame, x, y, opts)`: draws frame number `frame` of the loaded sheet `key`, top-left at `x, y`, the frame's
  size. Same `opts` and the same error. Returns a handle.
- Their handles have every method of part 1, and two more work on them:
  - `frame(n)` (sprites): shows frame `n` of the sheet instead.
  - `crop(x, y, w, h)`: shows only that part of the picture (`x, y` counted from the picture's own top-left); the part shown stays
    where it was on the screen (the picture is not moved). A crop stays when the frame changes.
- `drawn()` lists them as `{kind: 'image' | 'sprite', id: key, x, y, w, h, layer}`, where `x, y, w, h` are the **visible part**: no
  crop = the picture's place and size; with a crop `(cx, cy, cw, ch)` = `x + cx, y + cy, cw, ch`.

**Acceptance test.** `node plans/v2-base-a/tests/step-487.mjs` (headless Chromium, seconds). Syntax first: `node --check gfx/draw.js`.
