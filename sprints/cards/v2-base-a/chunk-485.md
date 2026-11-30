# Step 485: gfx/text.js part 2: the text handle (set, move, show, destroy)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D32). Every file is an ES
module with **named exports only**. **Phaser** is the global `Phaser`; only `gfx/` files and `input.js` may name it. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Already here: `config.js`, `gfx/screen.js`,
`gfx/text.js` part 1 (`createText(screen)` with `write`, `drawn`, `width`), `core/`.

**File.** `gfx/text.js` only. Keep part 1 as it is (`width`, `write`'s arguments and options, the font check, `drawn()`'s shape).

**Do.**

The handle that `write` returns gets four methods (part 2 of 2):

- `set(str)`: shows `str` instead (same checks as `write`: a letter not in the font throws). `drawn()` then gives the new `text`,
  `rows`, `w`, `h`. A right-aligned text keeps its **right edge** where it was (its left edge moves).
- `move(x, y)`: puts the text at a new place: the new top-left; for a right-aligned text `x` is the new right edge.
- `show(on)`: `show(false)` hides the text (no pixels, and it leaves `drawn()`); `show(true)` brings it back, in its old place in
  the `drawn()` order.
- `destroy()`: removes the text for good (its Phaser object destroyed; gone from `drawn()`).
- After `destroy()`, every method of that handle does nothing (no error).

**Acceptance test.** `node plans/v2-base-a/tests/step-485.mjs` (headless Chromium, seconds). Syntax first: `node --check gfx/text.js`.
