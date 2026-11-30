# Step 542: pages/parts.js part 1: group, panel, label, bar

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its
tests can run it in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place
coordinate in code; positions and colours come from `engine.content.layouts`. Errors are thrown as `Error` with a message naming the
value. Comments say why, briefly. Files from earlier cards are here: `core/` (`tiled.js`, `content.js`, `state.js`, `story.js`,
`hero.js`, `clock.js`, ...), `systems/map.js` and `systems/actors.js` (card V2WA), and the base: `config.js`, `gfx/screen.js`,
`gfx/text.js`, `gfx/draw.js`, `gfx/fx.js`, `input.js` (card V2BA).

**The drawing layer, as used here** (pages D31-D33): `engine.draw.box(layer, x, y, w, h, style)` with `style` `{fill, edge, alpha,
radius}` (colours as numbers, `0x203020`; `edge` `null` for none); `engine.draw.rect(layer, x, y, w, h, colour, alpha)` (colour a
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

Create `pages/parts.js` (part 1 of 3; about 220 lines in all): the shared parts every page draws with. It knows no page and imports
nothing. Export for this step:

- `group()`: `{add(handle), destroy()}`. `add` keeps a handle (anything with `destroy()`) and returns it; `destroy` destroys every
  handle added, then forgets them (a second `destroy` does nothing).
- `panel(engine, rect, opts)`: `rect` is `[x, y, w, h]`. Draws one box: `engine.draw.box(layer, x, y, w, h, style)`, the style from
  `opts.style` or else `layouts.parts.panel`, with `fill` and `edge` as numbers (`edge` `null` stays `null`). Returns `{destroy()}`.
- `label(engine, at, text, opts)`: `at` is `[x, y]`; `opts`: `{ink, right, layer}`. Writes `engine.text.write(layer, x, y, text,
  {ink, right})`, `ink` defaulting to `layouts.parts.ink`, `right` to `false`. Returns `{set(text), destroy()}`.
- `bar(engine, rect, value, max, ink, opts)`: `opts`: `{min, layer}`. Draws the back, `engine.draw.rect(layer, x, y, w, h,
  back, 1)` with `back` = `layouts.parts.back` as a number, then the filled part on top: `engine.draw.rect(layer, x, y, fw, h,
  ink as a number, 1)` where `fw = Math.round(w * part)`, `part` = `value / max` kept between 0 and 1 (`max` 0, `null` or missing:
  `part` is 1). With `opts.min`, `fw` is at least `min`. When `fw` is 0 no filled part is drawn. Returns `{set(value, max),
  destroy()}`: `set` destroys the filled part and draws it again; `destroy` removes both.

**Acceptance test.** `node plans/v2-walk-b/tests/step-542.mjs` (seconds; Node, with stand-ins for draw and text).
Syntax first: `node --check pages/parts.js`.
