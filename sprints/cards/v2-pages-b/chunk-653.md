# Step 653: pages/items.js part 1: the Items page: the list in two sections, the line that says what A does (openItems)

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

**The Items page** (`layouts.items`): `{panel: [8, 8, 304, 176], title: [20, 16], list: [20, 32, 280, 144], box: [4, 190, 312, 46],
lines: [[14, 197], [14, 209], [14, 221]], cols: 37}`: a cream panel with the title and the list, and under it a cream box with three
lines of words. Words (`texts.items`): `worn` `"Worn"`, `bag` `"Bag"`, `empty` `"Nothing here."`, `do` (`{potion: "A: drink",
weapon: "A: wield", armor: "A: wear", shield: "A: wear", off: "A: take off", note: "A: read", none: "Nothing to do with it."}`),
`drank` `"You drink it. HP {hp}/{max}."`, `compare` `"{what} {now} -> {then}"`, `ac` `"AC"`, `atk` `"Attack"`, `same` `"No change."`;
the title is `texts.menu.items` (`"Items"`). Items are `engine.content.items`: ONE table, id to item (`{id, name, kind, cost_gp,
...}`; a potion has `effect.heal`, a dice text like `"2d4+2"`; a note has `read`). **Can be worn**: an item with a `slot`, or whose
`kind` is `'weapon'`, `'armor'` or `'shield'`; its slot is `item.slot`, or else its `kind`.

**File.** `pages/items.js` only. Change nothing else.

**Do.**

Create `pages/items.js` (part 1 of 4; about 200 lines in all). Import only `group`, `panel`, `label`, `list` from `./parts.js`;
`rows`, `remove`, `wear`, `takeOff` from `../core/bag.js`; `derive`, `whatIf`, `healHero`, `outfit` from `../core/hero.js`; `rows`
from `../core/textfit.js` (import the two `rows` under different names; later steps use what this one does not). Export:

- `openItems(engine)`: follows the page contract with the mode `'page:items'`. It draws, all in its group: `panel(engine, L.panel,
  {style: layouts.parts.card})`; the title `texts.menu.items` with `label` at `L.title`; the list; `panel(engine, L.box, {style:
  layouts.parts.card})`; and three `label`s, one at each point of `L.lines`, empty at first.
- **The entries.** `bag.rows(engine.state, engine.content.items)` gives `[{id, name, count, worn, kind}]`, worn things first. If
  anything is worn: an entry for the heading `T.worn`, then one for each worn row; if the bag holds anything: a heading `T.bag`, then
  one for each bag row. A heading's text is the heading itself; a row's text is its `name`, plus `' x' + count` when `count` is more
  than 1 (`"Potion of Healing x2"`). `list(engine, L.list, texts of the entries)`.
- **Nothing at all** (no entries): the list gets no rows, and a `label` writes `T.empty` at the list's corner `[L.list[0],
  L.list[1]]` (otherwise that label is `''`). The arrows and A then do nothing.
- **The cursor never rests on a heading.** After opening, it moves down past headings (with `list.move(1)`) to the first row; after
  an arrow (`'up'` moves -1, `'down'` +1, wrapping), it keeps moving the same way past headings.
- **The first line** says what A will do with the row under the cursor: a worn row `T.do.off`; else a `potion` (its `kind`)
  `T.do.potion`; else a thing with `read` `T.do.note`; else a thing that can be worn `T.do[its slot]`; else `T.do.none`. It is written
  at opening and after every arrow.
- `'b'` closes the page (the contract). Other keys: later steps.

**Acceptance test.** `node plans/v2-pages-b/tests/step-653.mjs` (seconds). Syntax first: `node --check pages/items.js`.
