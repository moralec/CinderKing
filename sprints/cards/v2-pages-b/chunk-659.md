# Step 659: pages/reader.js part 1: a book from the bookshelf, chapter by chapter (openBook)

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

**The books** (story/BOOKS.md, approved 26 Nov): three books on the shelf of Rowan's house, each with a line about it and three
chapters of one or two pages. In the chapter's pack they are texts: `engine.content.pack.texts[id]` is `{title, blurb, chapters:
[{title, pages: [string, ...]}]}` (the card's test pack `assets/game/data/story/P.json` holds the three). The shelf's own choice
("Which book?") is data in the pack; this page is one book. Its numbers are `layouts.book`: `{panel: [8, 8, 304, 224], title: [20,
18], text: [20, 36], gap: 12, cols: 34, indent: 8, list: [20, 132, 280, 60], foot: [20, 214]}`; words `texts.book`: `which` `"Which
chapter?"`, `back` `"Put it back"`, `turn` `"A: turn the page  B: close"`.

**Writing a text in rows**: cut it with textfit's `rows(text, L.cols, L.cols, 0)` (`[{text, indent}]`: each sentence starts a row, a
long one goes on in rows with `indent` true); row `i` is a `label` at `[L.text[0] + (indent ? L.indent : 0), L.text[1] + i * L.gap]`.

**File.** `pages/reader.js` only. Change nothing else.

**Do.**

Create `pages/reader.js` (part 1 of 2; about 110 lines in all). Import only `group`, `panel`, `label`, `list` from `./parts.js` and
`rows` from `../core/textfit.js`. Export:

- `openBook(engine, {text})`: an async function. `engine.content.pack.texts[text]` is the book; one the pack lacks rejects with an
  `Error` naming it. It follows the page contract with the mode `'page:book'`. Always drawn (in its group): `panel(engine, L.panel,
  {style: layouts.parts.card})`, a title `label` at `L.title`, a foot `label` at `L.foot` in `layouts.parts.soft`. The rest belongs to
  one of two views; keep each view's parts in a group of its own (added to the page's group) and destroy it when the view changes.
  - **The chapters** (at opening): the title is the book's `title`; the foot `''`; the `blurb` written in rows; `T.which` in
    `layouts.parts.soft` at `[L.list[0], L.list[1] - L.gap]`; `list(engine, L.list, [each chapter's title, ..., T.back])`, the cursor
    on the chapter last read (the first at opening). `'up'`/`'down'` move it. `'a'` on a chapter opens it at its first page; `'a'` on
    `T.back` (the last row) or `'b'` closes the book (the contract).
  - **Reading** a chapter: the title is the chapter's `title`; the foot `T.turn`; the page written in rows (no list, no heading, no
    blurb). `'a'` turns to the next page; after the last page it goes back to the chapters, the cursor on this chapter. `'b'` goes
    back to the chapters at once.

**Acceptance test.** `node plans/v2-pages-b/tests/step-659.mjs` (seconds). Syntax first: `node --check pages/reader.js`.
