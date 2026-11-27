# Step 803: pages: the page titles (Party, Items, Gear, Buy/Sell) in layouts.parts.title_ink

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2JF): change only the file this step names, and keep everything else in it as it is.

**What the author approved**: titles in the brown of the names (27 Nov: "brown is approved"; CK-163: "the page title in brown").
`layouts.parts.title_ink` is `'#8a4a1c'` (step 800). Three pages draw a title with `label(engine, at, text, opts)` of `pages/parts.js`
(`opts.ink` a `'#rrggbb'` string; without it the label is in `layouts.parts.ink`):

- `pages/sheet.js` `openSheet`: the heading at `L.name` (`texts.sheet.title`, "{name}, {cls}": "Rowan, Ranger"). The level line under
  it, the stats and the rest are not titles.
- `pages/items.js` `openPage` (used by `openItems` and `openGear`): the title at `L.title` ("Items" / "Gear").
- `pages/shop.js` `openShop`: the title label at `L.title` (`T.buy`; Right/Left set it to `T.sell` / `T.buy` with `set`, which keeps
  its ink). The gold and the rest are not titles.

Not in this step: the journal (`pages/menu.js`, its own brown), the book reader and the cover (`pages/reader.js`), the Items section
headings and icons (other cards).

**Files.** `pages/sheet.js`, `pages/items.js`, `pages/shop.js`. One change in each; nothing else.

**Do.** In each of the three, give that one title label `{ ink: engine.content.layouts.parts.title_ink }` as its `opts` (keep its place
and words). No colour in the code.

**Acceptance test.** `node plans/v2-small-fixes-a/tests/step-803.mjs` (seconds: each page opened with stand-ins on the build folder's
own data, its title's ink read, B closes it). Syntax first: `node --check` on each file.
