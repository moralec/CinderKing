# Step 660: pages/reader.js part 2: a chapter cover and its chronicle (openCover)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its
tests can run it in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place
coordinate in code; positions and colours come from `engine.content.layouts`, words from `engine.content.texts`. Errors are thrown as
`Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/` (`state.js`, `bag.js`,
`hero.js`, `shop-rules.js`, `textfit.js`, `rng.js`, ...), `pages/parts.js` and `pages/hud.js` (card V2WB), and the base: `config.js`,
`gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`, `input.js` (card V2BA).

**The page contract** (every page file): `open...(engine, args)` returns a promise resolved when the page closes. On opening it
pushes its own mode `{name: 'page:<name>', press(action)}` with `engine.input.push(mode)` and calls `engine.hud.show(false)` (when
`engine.hud` exists). It draws on the layer `'page'` only (the parts' default layer), and keeps **everything** it draws in ONE `group()`
of `pages/parts.js`. On closing: that group's `destroy()`, `engine.input.pop(mode)`, then, if `engine.input.top()` is the walking mode
(its `name` is `'walk'`) and `engine.hud` exists, `engine.hud.show(true)`; then the promise resolves. Keys come to `mode.press(action)`:
`'up'`, `'down'`, `'left'`, `'right'`, `'a'`, `'b'`, `'start'`.

**What a page draws with.** `pages/parts.js`: `group()` (`{add(handle), destroy()}`; `add` returns the handle), `panel(engine, [x, y, w,
h], {style})` (a box; the style's colour strings become numbers inside), `label(engine, [x, y], text, {ink, right})` (`{set(text),
destroy()}`; `ink` defaults to `layouts.parts.ink`; `right: true` puts the text's right edge at `x`), `list(engine, [x, y, w, h], rows)`
(`{index(), move(d), setRows(rows), destroy()}`: a cursor `layouts.parts.cursor` before the row under it, `layouts.parts.blank`
before the others; `move` wraps; `setRows` keeps the cursor inside the new rows), `icon(engine, [x, y], 'folder:name')` and
`portrait(engine, [x, y], who, mood)` (**promises** of `{destroy()}`: the picture loads first). And the drawing layer itself:
`engine.draw.rect(layer, x, y, w, h, colour, alpha)`, `engine.draw.box(layer, x, y, w, h, {fill, edge, alpha, radius})`,
`engine.draw.image(layer, key, x, y)` (colours as numbers: turn a layout's `'#rrggbb'` into one with `parseInt(s.slice(1), 16)`),
`engine.text.width(str)`, `engine.screen.loadImage(key, url)` (a promise). Every handle has `destroy()`. The approved pages are cream
panels: `layouts.parts.card` (`{fill: '#f8f8e8', edge: '#203020', alpha: 1, radius: 3}`), dark text `layouts.parts.ink`
(`'#203020'`), soft headings `layouts.parts.soft` (`'#587058'`). In the texts, `{name}` in a template is replaced by the value named.

**The cover the author approved** (card CK-84; the picture `plans/v2-pages-b/assets/cover.png`, 2x): on black, the chapter's
256x192 painting framed in the middle of the screen, its label and title in a dark band at the painting's top, and its line in a
dark strip at the bottom. A cover is an entry of `engine.content.covers.covers` (`{id, label, title, line, image, chronicle:
[pages]}`). Its numbers are `layouts.cover`: `{back: '#000000', image: [32, 24], band: {rect: [36, 28, 248, 32], fill: '#1a2432',
alpha: 0.75}, label: [46, 32], label_ink: '#e0b060', title: [46, 46], title_ink: '#f8f0e0', line: {rect: [4, 218, 312, 20], fill:
'#0a101a', at: [14, 224], ink: '#d8d0c0'}, text: [20, 40], gap: 12, cols: 35, indent: 8, ink: '#d8d0c0'}`.

**File.** `pages/reader.js` only. Change nothing else.

**Do.**

Add `openCover(engine, {id})` (part 2; keep `openBook`): an async function. The cover with that `id`; one `covers.json` lacks
rejects with an `Error` naming it. It follows the page contract with the mode `'page:cover'` and draws, in its group, in this order:

1. `engine.draw.rect('page', 0, 0, W, H, L.back, 1)` (W, H: `engine.config.SCREEN`; colours as numbers): black.
2. The cover itself, in a group of its own (inside the page's group): `await engine.screen.loadImage('cover:' + id, cover.image)`,
   then `engine.draw.image('page', 'cover:' + id, L.image[0], L.image[1])`; the band `engine.draw.rect('page', ...L.band.rect,
   L.band.fill, L.band.alpha)`; `label` the cover's `label` at `L.label` in `L.label_ink` and its `title` at `L.title` in
   `L.title_ink`; the strip `engine.draw.rect('page', ...L.line.rect, L.line.fill, 1)` and the cover's `line` at `L.line.at` in
   `L.line.ink`.
3. The cover is remembered: its id is added to `engine.state.seen.covers` unless it is there already.

Keys (ignored until the cover is drawn): only `'a'`. The first A destroys the cover's group (the black stays) and shows the first
page of `chronicle` written in rows, as `openBook` writes (textfit `rows(page, L.cols, L.cols, 0)`; row `i` at `[L.text[0] +
(indent ? L.indent : 0), L.text[1] + i * L.gap]`, ink `L.ink`); each A after that shows the next page instead. A on the last page —
or on the cover itself when it has no `chronicle` — closes the page (the contract).

**Acceptance test.** `node plans/v2-pages-b/tests/step-660.mjs` (about 15 s: Node with stand-ins, then headless Chromium: the cover
compared with `cover.png` at seven points and with its own picture at four, then the three books opened with real keys). Syntax first:
`node --check pages/reader.js`.
