# Step 484: gfx/text.js part 1: writing text in the bitmap font; drawn()

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D32 and DESIGN 7.3). Every file
is an ES module with **named exports only**. **Phaser** is the global `Phaser`; only `gfx/` files and `input.js` may name it, nobody
imports it. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Already here: `config.js`,
`gfx/screen.js` (its `Screen`: `w`, `h`, `scale`, `layer(name)`, `scene`, `loadImage`, `loadSheet`, `has`, `free`, `getJson`; `boot`
has already registered the bitmap font under `config.FONT.key`), `core/`.

**What `gfx/text.js` is.** All the game's text, drawn from one bitmap font (the letters of Press Start 2P: every letter 8x8 pixels,
the same in every browser). It also keeps the list of what it has drawn, so the tests can read the screen (`drawn()`). It does not
wrap long lines: a string is cut into rows only at `\n` (wrapping belongs to `core/textfit.js`).

**File.** `gfx/text.js` only. Change nothing else.

**Do.**

Create `gfx/text.js` (part 1 of 2; about 130 lines in all). It may import only `FONT` from `../config.js`
(`{key: 'font', size: 8, line: 10, ...}`). Export:

- `createText(screen)`: returns `{write, drawn, width}`.
- `width(str)`: the width in pixels of the widest row of `str` (rows split at `\n`): `FONT.size` (8) times its number of letters.
  `width('abc')` is 24, `width('ab\nabcd')` is 32, `width('')` is 0.
- `write(layer, x, y, str, opts)`: draws `str` on the layer `layer` (`screen.layer(layer)`, which throws for an unknown name) and
  returns a **handle** (an object; its methods come in part 2). `opts` (optional): `{ink, right}`:
  - Make the text with `screen.scene.add.bitmapText(x, y, FONT.key, str)`, origin `(0, 0)`, and add it to the layer. The font
    itself puts rows `FONT.line` (10) px apart (its JSON's `lineSpacing` 2 does it): **do not add line spacing**.
  - `x`, `y` are the **top-left** of the text in screen pixels. With `right: true`, `x` is the **right** edge instead: the text is
    drawn at `x - width(str)`.
  - `ink`: a colour as a number (`0x00ff00`) or a `'#rrggbb'` string (both mean the same), given to the text as its tint; no `ink` =
    white (the font's own colour).
  - Every letter of `str` (except `\n`) must be in the font (the registered font's `data.chars` has an entry for its char code, see
    `screen.scene.cache.bitmapFont.get(FONT.key)`); otherwise throw `Error('no letter in the font: "<letter>"')` and draw nothing.
    The font has ASCII plus `… — – ‘ ’ “ ” • ▶ → ← ↑ ↓` and common accents.
- `drawn()`: every **visible** text this object has written and not destroyed, in the order written, as
  `{text, rows, x, y, w, h, layer}`: `text` the string, `rows` = `text.split('\n')`, `x`, `y` the top-left of its box (for
  right-aligned text `x` is the left edge, `x - w`), `w` = `width(text)`, `h` = `rows.length * FONT.line - (FONT.line - FONT.size)`
  (8 for one row, 18 for two), `layer` the layer's name. Fresh objects each call.

What `drawn()` says must be where the pixels are: the test compares it with a screenshot. Never write the numbers 320 or 240.

**Acceptance test.** `node plans/v2-base-a/tests/step-484.mjs` (headless Chromium, seconds). Syntax first: `node --check gfx/text.js`.
