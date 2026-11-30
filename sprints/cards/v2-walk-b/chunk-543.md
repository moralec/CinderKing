# Step 543: pages/parts.js part 2: pictures (icon, portrait, sprite)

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

Add to `pages/parts.js` (part 2; keep `group`, `panel`, `label`, `bar`). Each loads its picture first, so each returns **a promise**
of `{destroy()}`:

- `icon(engine, at, id, opts)`: `id` is `'folder:name'` (`'ui:heart'`): the picture `'assets/<folder>/<name>.png'`. Load it with
  `engine.screen.loadImage(id, path)`, then `engine.draw.image(layer, id, x, y)`. An id without `folder:` rejects naming it.
- `portrait(engine, at, who, mood, opts)`: the 64x64 face. The path is the person's `portrait` from `engine.content.cast`
  (`cast.people[who].portrait`, or `cast.hero.portrait` when `who` is `cast.hero.id`) plus `'-<mood>.png'`; `mood` `null` or missing
  is `'calm'`. Key `'portrait:<who>:<mood>'`. Load with `loadImage`, draw with `draw.image`. Someone not in the cast rejects naming them.
- `sprite(engine, at, sheet, frame, scale, opts)`: `sheet` is the path of a sheet of frames of `cast.frame.w` x `cast.frame.h`; its key is
  the path itself. Load with `engine.screen.loadSheet(sheet, sheet, w, h)`, then `engine.draw.sprite(layer, sheet, frame, x, y, {scale})`;
  `scale` defaults to 1.

**Acceptance test.** `node plans/v2-walk-b/tests/step-543.mjs` (seconds). Syntax first: `node --check pages/parts.js`.
