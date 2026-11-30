# Step 604: gfx/fx.js part 2: the light over the map (overlay)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D34). `gfx/fx.js` draws only
through the `draw` it is given (no Phaser, no `screen.scene`, no `screen.layer`) and times only with the `clock`. Files from earlier
cards are here, `gfx/fx.js` part 1 among them (`createFx(screen, draw, clock)` returns `{fade, isBlack, fading}`, with its black
rectangle on the `'fade'` layer). `draw.rect(layer, x, y, w, h, colour, alpha)` (colour a number) returns a handle with `destroy()`.
Layers, back to front: `ground`, `actors`, `over`, `light`, `hud`, `box`, `page`, `fade`.

**An overlay** is an entry of `data/overlays.json` (APPENDIX-A A8): `{"tint": "#28324a", "alpha": 0.45, "rain": {...}, "flash":
{...}, "loop": "rain"}`. This part draws its **tint**; rain and the timed flash come in part 3 (milestone M4, the storm).

**File.** `gfx/fx.js` only. Change nothing else.

**Do.**

Add to the object `createFx` returns (part 2; keep `fade`, `isBlack`, `fading` as they are):

- `overlay(def)`: the light and weather over the map, until the next `overlay`. Returns nothing.
  - First, the tint drawn by the last `overlay` (if any) is destroyed: there is never more than one.
  - `def` `null`: nothing more (no light).
  - `def` with a `tint`: `draw.rect('light', 0, 0, screen.w, screen.h, <tint as a number: parseInt(tint.slice(1), 16)>, alpha)`,
    where `alpha` is `def.alpha`, or 1 when it has none. Keep its handle.
  - `def` with no `tint` draws nothing in this part. Its other keys (`rain`, `flash`, `loop`) are left alone until part 3.
  - The fade's rectangle is never touched by `overlay`.

Never write the numbers 320 or 240 (use `screen.w`, `screen.h`).

**Acceptance test.** `node plans/v2-talk-b/tests/step-604.mjs` (about 10 s: Node with a stand-in draw, then headless Chromium: the
tint blends over the ground and stays under the HUD and the box). Syntax first: `node --check gfx/fx.js`.
