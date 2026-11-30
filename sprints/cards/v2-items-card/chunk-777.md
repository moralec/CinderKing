# Step 777: pages/shop.js: A on a ware opens the same item card; A on the card buys (or sells)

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

**The shop today** (`pages/shop.js`, card V2PB, reviewed): `openShop(engine, {shop})`: the Buy list (`wares` of
`core/shop-rules.js`), Right for the Sell list, Left back. The first A on a ware asks (`texts.shop.ask`, `askedIndex`), the second
buys, B drops the question; on the Sell list A sells at once; line 1 of the box says what a ware would change (`writeComparison`),
line 2 the keys (`texts.shop.keys`).

**What the author approved** (CK-55, CK-42, CK-82: "one card for every way in"; the pictures
`plans/v2-items-card/assets/14-shield-buy.png` and the board's `pack-shop-card-v3.png`): A on a ware opens **the same item card** as
the bag, in the shop's context: its box 4 says the gold now and after (`"Gold 215 → 205"`) and the keys `"A buy 10 gp  B back"` (or
`"Not enough gold.  B back"` in red); A on the card buys, B goes back to the list. On the Sell list the card says `"A sell for 1 gp
B back"`. The card is step 774: `openItemCard(engine, {id, ctx, price})` from `./itemcard.js` (its own mode `'page:card'` on top while
it is open; resolves `true` when A did its thing, `false` on B).

**File.** `pages/shop.js` only. Change nothing else.

**Do.**

1. Import `openItemCard` from `./itemcard.js`.
2. **Buy list, `'a'`** on a ware `w` (of `wareList`): the page is **busy** (keys that reach it do nothing) while `ok = await
   openItemCard(engine, {id: w.id, ctx: 'buy', price: w.price})` runs. When `ok`: the purchase **exactly as the second A does it
   now** (the same `buy(...)` call with the same arguments, line 0 `T.bought` or `T.poor`, the gold again). When not: nothing.
   The question goes: no `askedIndex`, no `T.ask`, no `dropQuestion`.
3. **Sell list, `'a'`** on a bag row `r` (not worn, as now): busy while `ok = await openItemCard(engine, {id: r.id, ctx: 'sell',
   price: sellPrice(items[r.id])})`; when `ok`: the sale exactly as now (`sell(...)`, line 0 `T.sold` or `T.cant_sell`, the gold, the
   Sell rows again).
4. Line 1 no longer says what a ware would change (the card does): drop `writeComparison` and write `''` there. Line 0 is `''` after
   a move of the cursor or a switch of list (as now); line 2 keeps the keys.
5. `'b'` on the list closes the shop (the page contract), not while the card is open.

**Acceptance test.** `node plans/v2-items-card/tests/step-777.mjs` (about 20 s: Node with stand-ins, then the real game in headless
Chromium: the shield's card from the shop against the approved `14-shield-buy.png`, Space to buy). Syntax first: `node --check
pages/shop.js`.
