# Step 544: pages/parts.js part 3: a list with a cursor (list)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its
tests can run it in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place
coordinate in code; positions and colours come from `engine.content.layouts`. Errors are thrown as `Error` with a message naming the
value. Comments say why, briefly. Files from earlier cards are here: `core/` (`tiled.js`, `content.js`, `state.js`, `story.js`,
`hero.js`, `clock.js`, ...), `systems/map.js` and `systems/actors.js` (card V2WA), and the base: `config.js`, `gfx/screen.js`,
`gfx/text.js`, `gfx/draw.js`, `gfx/fx.js`, `input.js` (card V2BA).

**The drawing layer, as used here** (pages D31-D33): `engine.draw.box(layer, x, y, w, h, style)` with `style` `{fill, alpha, line,
radius}` (colours as numbers, `0x203020`; `line` `null` for none); `engine.draw.rect(layer, x, y, w, h, colour, alpha)` (colour a
number); `engine.draw.image(layer, key, x, y)` and `engine.draw.sprite(layer, key, frame, x, y, {scale})` (top-left corner at `x, y`);
`engine.text.write(layer, x, y, str, {ink, right})` (ink a string `'#f8f8e8'`; `right: true` puts the text's right edge at `x`)
returning `{set(str), move(x, y), show(on), destroy()}`; `engine.text.width(str)`; `engine.screen.loadImage(key, url)` and
`loadSheet(key, url, fw, fh)` (promises). Every draw handle has `destroy()`.

**The layout numbers** (`engine.content.layouts.parts`): `{panel: {fill: '#203020', alpha: 0.85, edge: '#587058', radius: 3},
back: '#101810', ink: '#f8f8e8', row: 12, cursor: '> ', blank: '  ', more_up: '^', more_down: 'v'}`. Colours in the
layouts are strings `'#rrggbb'`; for `draw.box` and `draw.rect` turn them into numbers (`parseInt(s.slice(1), 16)`); give
`text.write` the string. Every part takes an optional last argument `opts` with `layer` (default `'page'`).

**File.** `pages/parts.js` only. Change nothing else.

**Do.**

Add to `pages/parts.js` (part 3; keep everything of parts 1 and 2).

- `list(engine, rect, rows, opts)`: `rect` `[x, y, w, h]`; `rows` a list of strings; `opts`: `{visible, gap, layer}`, `gap` defaulting to
  `layouts.parts.row`, `visible` to `Math.floor(h / gap)`. Returns `{index(), move(d), setRows(rows), destroy()}`.
  - It writes `visible` text lines (with `engine.text.write`, ink `layouts.parts.ink`): line `i` at `(x, y + i * gap)` shows row
    `top + i`, `top` being the first row shown. The row under the cursor starts with `layouts.parts.cursor` (`'> '`), the others with
    `layouts.parts.blank` (`'  '`). Lines with no row show `''`.
  - Two more lines, right-aligned (`right: true`) at the rect's right edge: `layouts.parts.more_up` (`'^'`) at `(x + w, y)`, shown while
    rows are hidden above (`top > 0`); `layouts.parts.more_down` (`'v'`) at `(x + w, y + (visible - 1) * gap)`, shown while rows are
    hidden below. Hidden means its text is `''`. A list whose rows all fit shows neither.
  - `index()`: the row under the cursor (0 at first).
  - `move(d)`: the cursor moves `d` rows and wraps: down from the last row goes to the first, up from the first to the last. Then
    `top` keeps the cursor in sight (cursor above `top`: `top` = cursor; below the last line shown: `top` = cursor - visible + 1) and
    the lines are written again. An empty list: `move` does nothing, `index()` is 0.
  - `setRows(rows)`: the new rows; the cursor stays where it was but inside the new rows (at most the last one); lines written again.
  - `destroy()`: removes every line it wrote.

**Acceptance test.** `node plans/v2-walk-b/tests/step-544.mjs` (about 10 s: Node with stand-ins, then headless Chromium with the real
text). Syntax first: `node --check pages/parts.js`.
