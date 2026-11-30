# Step 658: pages/shop.js part 2: the Sell list (right and left), what a ware changes, the keys line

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

The Items page's words for the comparison are shared: `texts.items.compare` (`"{what} {now} -> {then}"`), `texts.items.ac`,
`texts.items.atk`, `texts.items.same`, and `texts.items.empty` for a list with nothing in it.

**File.** `pages/shop.js` only. Change nothing else.

**Do.**

Add to `openShop` (part 2; keep part 1 for the Buy list):

- **The third line** always shows `T.keys`.
- **The second line, on the Buy list:** for a ware that can be worn (a `slot`, or `kind` `'weapon'`, `'armor'` or `'shield'`), what
  it would change, exactly as the Items page words it: `d = derive(hero, items, rules)`, `w = whatIf(hero, id, items, rules)`; a
  weapon compares `d.attack` and `w.attack` with the word `texts.items.atk`, anything else `d.ac` and `w.ac` with `texts.items.ac`;
  `texts.items.same` when the difference is 0, else `texts.items.compare` with `{what, now, then: now + difference}`. `''` for any
  other ware. Written at opening, after every arrow, and on switching lists.
- `'right'` on the Buy list shows the **Sell list**; `'left'` on the Sell list shows the Buy list again. Switching: the title becomes
  `T.sell` (or `T.buy`), the question is dropped, the list gets the new rows (`setRows`) and the cursor goes to the first row (move
  it by `-index()`), the first line is emptied, the second written again (`''` on the Sell list).
- **The Sell list's rows:** `rows(engine.state, items)` without the worn ones: each a priced row with the text `name` (plus
  `' x' + count` when more than 1) and the price `sellPrice(item)`. With nothing to sell the list has no rows and a `label` writes
  `texts.items.empty` at `[L.list[0], L.list[1]]` (`''` on the Buy list and whenever there are rows).
- `'a'` on the Sell list sells at once: `sell(engine.state, id, items)`. On `ok`: the Sell rows are built again (the cursor stays,
  inside the new rows), the first line says `T.sold` with `{name, gold}` (the gold it brought). Otherwise (worth nothing) the first
  line says `T.cant_sell`. The gold is written again.

**Acceptance test.** `node plans/v2-pages-b/tests/step-658.mjs` (about 10 s: Node with stand-ins, then headless Chromium with real
keys through the card's stage). Syntax first: `node --check pages/shop.js`.
