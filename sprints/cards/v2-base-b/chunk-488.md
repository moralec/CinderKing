# Step 488: gfx/fx.js part 1: fades by the clock

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D34; DESIGN 4.1 rule 10:
timers use the clock). Every file is an ES module with **named exports only**. Errors are thrown as `Error` with a message naming
the value. Comments say why, briefly. Already here: `config.js`, `gfx/screen.js` (`w`, `h`, ...), `gfx/text.js`, `gfx/draw.js`
(`rect(layer, x, y, w, h, colour, alpha)` returns a handle with `show(on)` and `alpha(a)`), `core/clock.js` (`makeClock()` returns
`{now(), after(ms), tick()}`: `after(ms)` is a promise resolved by the first `tick()` at or after `now() + ms`; the screen's
`onFrame` calls `tick()` every frame, so `await clock.after(0)` waits for the next frame).

**File.** `gfx/fx.js` only. Change nothing else.

**Do.**

Create `gfx/fx.js` (part 1 of 2; about 110 lines in all). It may import only `FADE_MS` from `../config.js`; it draws only through
`draw` (no Phaser, no `screen.scene`, no `screen.layer`) and times only with `clock` (no `setTimeout`, `setInterval`,
`requestAnimationFrame` or Phaser tweens). Export:

- `createFx(screen, draw, clock)`: returns `{fade, isBlack, fading}`. It makes one black rectangle the size of the screen on the
  `'fade'` layer (`draw.rect('fade', 0, 0, screen.w, screen.h, 0x000000)`), hidden while the screen is clear.
- `fade(dir, ms)`: `dir` `'out'` darkens the screen to black, `'in'` clears it again; over `ms` milliseconds (left out:
  `FADE_MS`). Returns a promise resolved when the fade ends. Each frame (`await clock.after(0)`) set the rectangle's alpha from the
  time gone by (`clock.now()`): from its current darkness to 1 (out) or 0 (in), in a straight line. Show the rectangle while its
  alpha is above 0; hide it (`show(false)`) at 0, so a clear screen has nothing on the `'fade'` layer in `draw.drawn()`. Any other
  `dir` throws `Error('unknown fade: "<dir>"')`.
- `isBlack()`: `true` after a fade out has ended, until the next fade starts.
- `fading()`: `true` while a fade runs.
- A fade asked while another runs takes over from the current darkness; the older one stops changing the rectangle and its
  promise resolves at its next frame.

Never write the numbers 320 or 240 (use `screen.w`, `screen.h`). Part 2 (a later card) adds `overlay` and `flash`.

**Acceptance test.** `node plans/v2-base-b/tests/step-488.mjs` (headless Chromium, seconds). Syntax first: `node --check gfx/fx.js`.
