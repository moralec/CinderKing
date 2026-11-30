# Step 657: pages/shop.js part 1: the wares; the first A asks, the second buys, B takes it back (openShop)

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

**The shop page** (`layouts.shop`): `{panel: [8, 8, 304, 176], title: [20, 16], gold: {right: 300, y: 16}, list: [20, 32, 280, 144],
cols: 34, box: [4, 190, 312, 46], lines: [[14, 197], [14, 209], [14, 221]]}`. Words (`texts.shop`): `buy` `"Buy"`, `sell` `"Sell"`,
`gold` `"{gold} gp"`, `ask` `"Buy {name} for {price} gp?"`, `poor` `"Not enough gold."`, `bought` `"Bought {name}."`, `sold`
`"Sold {name} for {gold} gp."`, `cant_sell` `"You cannot sell that."`, `keys` `"Right: sell  Left: buy  B: leave"`. A shop is
`engine.content.shops[id]` (`{keeper, wares: [item ids]}`); items are the one table `engine.content.items`. The shop's rules are
`core/shop-rules.js`: `wares(shop, items)` (`[{id, name, price}]`), `buy(state, id, items)` (`{ok, why}`; on `ok` the gold and bag
are changed; `why` `'gold'` when he cannot pay), `sellPrice(item)` (half, rounded down), `sell(state, id, items)` (`{ok, gold}`). The
page never does the maths itself.

**A row with a price** is one string of `L.cols` letters: the name, padded with spaces on the right to `L.cols - price.length`
letters, then the price as written (`String(price)`, e.g. `"0.5"`); a name too long for that is cut to `L.cols - price.length - 1`
letters. The gold he has is always shown rounded down: `T.gold` with `{gold: Math.floor(engine.state.gold)}`.

**File.** `pages/shop.js` only. Change nothing else.

**Do.**

Create `pages/shop.js` (part 1 of 2; about 150 lines in all). Import only `group`, `panel`, `label`, `list` from `./parts.js`;
`wares`, `buy`, `sell`, `sellPrice` from `../core/shop-rules.js`; `rows` from `../core/bag.js`; `derive`, `whatIf` from
`../core/hero.js` (step 658 uses the rest). Export:

- `openShop(engine, {shop})`: an async function. `engine.content.shops[shop]` is the shop; one it lacks rejects with an `Error`
  naming it (`unknown shop: "nowhere"`). It follows the page contract with the mode `'page:shop'` and draws, in its group:
  `panel(engine, L.panel, {style: layouts.parts.card})`; the title `T.buy` at `L.title`; the gold (`T.gold`) right-aligned at
  `[L.gold.right, L.gold.y]`; `list(engine, L.list, ...)` with one priced row per ware of `wares(shop, items)`; `panel(engine, L.box,
  {style: layouts.parts.card})`; three `label`s at the points of `L.lines`, empty.
- **Keys.** `'up'`/`'down'` move the cursor (-1/+1, wrapping) and drop any question (the first line emptied).
  `'a'` on a ware: if no question is asked about this row, ask: the first line says `T.ask` with `{name, price}` and nothing is
  bought. A second `'a'` on the same row buys: `buy(engine.state, id, items)`; the first line says `T.bought` with `{name}` when
  `ok`, else `T.poor`; the gold is written again either way; the question is over.
  `'b'` while a question is asked takes it back (the first line emptied; the shop stays open); `'b'` with no question closes the
  shop (the contract). The other keys do nothing (step 658).

**Acceptance test.** `node plans/v2-pages-b/tests/step-657.mjs` (seconds). Syntax first: `node --check pages/shop.js`.
