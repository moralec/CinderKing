# Step 486: gfx/draw.js part 1: rectangles, boxes, handles, drawn()

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D33). Every file is an ES
module with **named exports only**. **Phaser** is the global `Phaser`; only `gfx/` files and `input.js` may name it, nobody imports
it. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Already here: `config.js`,
`gfx/screen.js` (its `Screen`: `w`, `h`, `scale`, `layer(name)` which throws for an unknown name, `scene`, `loadImage`, `loadSheet`,
`has`, `free`, `getJson`), `gfx/text.js`, `core/`.

**What `gfx/draw.js` is.** Every picture part of the game (the map pictures, people, icons, boxes, bars, the fade) is drawn through
it, and it keeps the list of what is drawn so the tests can read the screen (`drawn()`). Positions are the **top-left** corner in
screen pixels.

**File.** `gfx/draw.js` only. Change nothing else.

**Do.**

Create `gfx/draw.js` (part 1 of 2; about 130 lines in all). It imports nothing (it draws through the screen it is given). Export:

- `createDraw(screen)`: returns `{rect, box, drawn}` (part 2 adds `image` and `sprite` to the same object).
- `rect(layer, x, y, w, h, colour, alpha)`: a filled rectangle, top-left at `x, y`, `w` x `h` pixels, `colour` a number
  (`0xff00ff`), `alpha` 0 to 1 (default 1). Returns a handle.
- `box(layer, x, y, w, h, style)`: a panel: `w` x `h` with a 1 px edge **inside** that size (the edge is the outer ring of
  pixels) and the fill inside the edge. `style` (optional): `{fill, edge, alpha, radius}`, colours as numbers; defaults: `fill` `0x101830`,
  `edge` `0xffffff`, `alpha` 1 (0 to 1: how see-through the whole panel is), `radius` 0 (rounded corners of that many pixels; the edge
  follows the rounding). Returns a handle.
- Each part goes on the layer `layer` (`screen.layer(layer)`, so an unknown name throws). Later parts of one layer draw in front of
  earlier ones; a later **layer** is always in front, whatever the order things were drawn in.
- **A handle**: `{move(x, y), frame(n), depth(n), show(on), crop(x, y, w, h), alpha(a), destroy()}`:
  - `move(x, y)`: new top-left. `depth(n)`: its order inside its own layer (a higher depth draws in front of the layer's other parts;
    sort the layer after setting it). `show(on)`: `false` hides it (no pixels, out of `drawn()`), `true` brings it back.
    `alpha(a)`: how see-through it is, 0 to 1. `destroy()`: removes it for good.
  - `frame(n)` and `crop(...)` do nothing on a rect or a box (they are for pictures, part 2).
  - After `destroy()`, every method of that handle does nothing (no error).
- `drawn()`: every **visible** part not destroyed, in the order drawn, as `{kind, id, x, y, w, h, layer}`: `kind` `'rect'` or
  `'box'`, `id` `null`, `x, y, w, h` its place and size now, `layer` the layer's name. Fresh objects each call.

Never write the numbers 320 or 240 in this file.

**Acceptance test.** `node plans/v2-base-a/tests/step-486.mjs` (headless Chromium, seconds). Syntax first: `node --check gfx/draw.js`.
