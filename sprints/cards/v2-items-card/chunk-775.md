# Step 775: pages/items.js part 1 of 2: the simple list: pictures, E for worn, xN, "A: look  B: back"

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its
tests can run it in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place
coordinate in code; positions and colours come from `engine.content.layouts`, words from `engine.content.texts`. Errors are thrown as
`Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/` (`state.js`, `bag.js`,
`hero.js`, `shop-rules.js`, `textfit.js`, `rng.js`, ...), `pages/parts.js` and `pages/hud.js` (card V2WB), and the base: `config.js`,
`gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`, `input.js` (card V2BA). All of them are written and reviewed: change only the file each step names.

**The page contract** (every page file): `open...(engine, args)` returns a promise resolved when the page closes. On opening it
pushes its own mode `{name: 'page:<name>', press(action)}` with `engine.input.push(mode)` and calls `engine.hud.show(false)` (when
`engine.hud` exists). It draws on the layer `'page'` only (the parts' default layer), and keeps **everything** it draws in ONE `group()`
of `pages/parts.js`. On closing: that group's `destroy()`, `engine.input.pop(mode)`, then, if `engine.input.top()` is the walking mode
(its `name` is `'walk'`) and `engine.hud` exists, `engine.hud.show(true)`; then the promise resolves. Keys come to `mode.press(action)`:
`'up'`, `'down'`, `'left'`, `'right'`, `'a'`, `'b'`, `'start'`.

**What a page draws with.** `pages/parts.js`: `group()` (`{add(handle), destroy()}`; `add` returns the handle), `panel(engine, [x, y, w,
h], {style})` (a box; the style's colour strings become numbers inside), `label(engine, [x, y], text, {ink, right})` (`{set(text),
destroy()}`; `ink` defaults to `layouts.parts.ink`; `right: true` puts the text's right edge at `x`), `list(engine, [x, y, w, h], rows, {gap})`
(`{index(), move(d), setRows(rows), destroy()}`: a cursor `layouts.parts.cursor` before the row under it, `layouts.parts.blank`
before the others; `move` wraps; `setRows` keeps the cursor inside the new rows), `icon(engine, [x, y], 'folder:name')` and
`portrait(engine, [x, y], who, mood)` (**promises** of `{destroy()}`: the picture loads first). And the drawing layer itself:
`engine.draw.rect(layer, x, y, w, h, colour, alpha)`, `engine.draw.box(layer, x, y, w, h, {fill, edge, alpha, radius})`,
`engine.draw.image(layer, key, x, y, {scale})` (colours as numbers: turn a layout's `'#rrggbb'` into one with `parseInt(s.slice(1), 16)`),
`engine.text.width(str)`, `engine.screen.loadImage(key, url)` (a promise). Every handle has `destroy()`. The approved pages are cream
panels: `layouts.parts.card` (`{fill: '#f8f8e8', edge: '#203020', alpha: 1, radius: 3}`), dark text `layouts.parts.ink`
(`'#203020'`), soft headings `layouts.parts.soft` (`'#587058'`). In the texts, `{name}` in a template is replaced by the value named.

**The Items page today** (`pages/items.js`, card V2PB, reviewed): `openItems(engine)` and `openGear(engine)` share one inner builder
(`openPage(engine, modeName, title, onlyGear)`). It lists the bag (`rows` of `core/bag.js`: worn things first, then the bag, each
by name; `{id, name, count, worn, kind}`) under two headings ("Worn", "Bag"), says in the box under the list what A will do and
what a piece of gear would change, and A drinks, reads, wears or takes off at once. `layouts.items` = `{panel: [8, 8, 304, 176],
title: [20, 16], list: [20, 32, 280, 144], box: [4, 190, 312, 46], lines: [[14, 197], [14, 209], [14, 221]], cols: 37, gap: 16,
row_cols: 34, icon_dx: 8, icon_dy: -4, icons: {potion: 'ui:potion', shield: 'ui:shield'}}`; `texts.items` has `worn`, `bag`,
`empty`, `do`, `drank`, `compare`, `ac`, `atk`, `same` and (step 770) `look` `"A: look  B: back"`, `worn_mark` `"E"`,
`count_mark` `"x{n}"`.

**What the author approved** (CK-55 and CK-42; the pictures `plans/v2-items-card/assets/08-dagger-card.png`; the board's
`pack-shop-card-v3.png`): the list stays simple: each thing with its small picture and its name, `E` at the row's right end for
what Rowan wears, `xN` for a count above 1; no headings and no description under the list (the card is the one place that says what
a thing is); the box says the keys, `"A: look  B: back"`; A opens the item's card (step 774, `pages/itemcard.js`), and A on the
card does the thing. The author, 27 Nov: "Items should show the icons".

**File.** `pages/items.js` only. Change nothing else.

**Do.** (Keep the page contract, the mode names `'page:items'` / `'page:gear'`, the titles, the panel and the box as they are; keep
what A does exactly as it is for now: step 776 changes A.)

1. **The rows.** No headings any more: the entries are the rows of `bag.rows(state, items)` in their order (on the Gear page, worn
   rows and only the bag rows that can be worn, as now). Each entry keeps its `id` and `worn`; its text is: `mark` = `T.worn_mark`
   when worn, else `T.count_mark` with `{n: count}` when `count` > 1, else `''`. When `mark` is `''` the text is `'  ' + name`;
   else `'  ' + name.padEnd(L.row_cols - 2 - mark.length) + mark` (so the mark ends at the row's right end). A name longer than
   `L.row_cols - 3 - mark.length` letters is cut to that length first. (The two spaces at the front leave room for the picture.)
   The list is `list(engine, L.list, <the texts>, {gap: L.gap})` (rows 16 apart, so a picture of 16 px fits; 9 rows show).
2. **The pictures.** Each row **that is shown** whose item has a picture (`item.icon`, or else `L.icons[item.kind]`) gets it with
   `icon(engine, [L.list[0] + L.icon_dx, L.list[1] + i * L.gap + L.icon_dy], picture)` (import `icon` from `./parts.js` too), where
   `i` is the row's place among the shown rows (0 = the top one shown). The page knows which rows are shown the way `parts.list`
   does: `visible = Math.floor(L.list[3] / L.gap)`, a `top` starting at 0; after the cursor moves to `index()`: if `index() < top`
   then `top = index()`; if `index() > top + visible - 1` then `top = index() - visible + 1`; then `top` is kept between 0 and
   `Math.max(0, <rows> - visible)`. Keep the pictures in a group of their own inside the page's group; after every move of the
   cursor and every `setRows`, destroy them and draw them again for the rows now shown. `icon` is a promise: when the pictures are
   drawn again before an older `icon` has finished, destroy the older one as soon as it arrives (keep a counter of the drawings).
3. **The box.** Line 0 is always `T.look` (written at opening, and again after anything that changed it); lines 1 and 2 are `''`.
   The old first line ("A: drink", ...) and the second (what gear would change) are no longer written: drop that code.
4. Up and down move the cursor (there are no headings to skip now); `skipHeadings` goes.

**Acceptance test.** `node plans/v2-items-card/tests/step-775.mjs` (about 20 s: Node with stand-ins, then the real game in headless
Chromium). Syntax first: `node --check pages/items.js`.
