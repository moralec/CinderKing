# Step 646: pages/menu.js part 3: the Save page (openSave)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33), mostly through the shared parts of
`pages/parts.js`: no `Phaser`, no `window`, no `document`, so its tests can run it in Node with stand-ins and in headless Chromium
with the real drawing layer. No story word, person, item or place coordinate in code; positions and colours come from
`engine.content.layouts`, words from `engine.content.texts`. Errors are thrown as `Error` with a message naming the value. Comments
say why, briefly. Files from earlier cards are here: `core/` (`state.js`, `bag.js`, `hero.js`, `story.js`, `textfit.js`, `store.js`,
...), the base (`config.js`, `gfx/`, `input.js`), `systems/` (`map.js`, `actors.js`, `walk.js`, `talk.js`, `runner.js`) and
`pages/parts.js`, `pages/hud.js`.

**Every page** (APPENDIX-D D23-D30) exports `open...(engine, args)`, an async function that:
1. pushes its own **mode** `{name, press(action)}` with `engine.input.push(mode)` (only the top mode gets the keys `up`, `down`,
   `left`, `right`, `a`, `b`, `start`), and hides the HUD: `engine.hud.show(false)` (when `engine.hud` is there);
2. draws on the layer `'page'`, keeping **everything it draws in one `group()`** of `pages/parts.js`;
3. returns a promise that resolves when the page closes. Closing: `group.destroy()`, `engine.input.pop(mode)`, then, if the mode now
   on top (`engine.input.top()`) is the walking mode (its `name` is `'walk'`) and `engine.hud` is there, `engine.hud.show(true)`;
   then resolve.

**The parts used here** (`pages/parts.js`, card V2WB; every part takes a last argument `opts` with `layer`, default `'page'`):
`group()` -> `{add(handle), destroy()}`; `panel(engine, [x, y, w, h], {style})` (a box; `style` like `layouts.parts.card`, colours
as `'#rrggbb'` strings, it converts them); `label(engine, [x, y], text, {ink, right})` -> `{set(text), destroy()}`;
`icon(engine, [x, y], 'folder:name')` -> a promise of `{destroy()}` (the picture `assets/<folder>/<name>.png`, drawn whole, top-left
at `x, y`); `list(engine, [x, y, w, h], rows, {gap, visible})` -> `{index(), move(d), setRows(rows), destroy()}` (rows of text in
`layouts.parts.ink`, the one under the cursor starting with `layouts.parts.cursor`, the others with `layouts.parts.blank`; `move`
wraps). And the drawing layer itself: `engine.draw.rect(layer, x, y, w, h, colour, alpha)` (colour a **number**: turn
`'#101018'` into `parseInt('101018', 16)`), returning a handle with `move(x, y)`, `show(on)`, `destroy()`; `engine.text.width(str)`
(pixels). The screen size is `engine.config.SCREEN` (`{W, H}`).

**Saving** (DESIGN 7.4, APPENDIX-D D14): `writeSave(state, storage, when)` of `core/store.js` writes the state under the save key and
returns `true`, or `false` when the storage refused it. Saving is offered only from the menu, so never in the middle of a script.
The dice's seed goes into the save: `engine.rng.seed()` (core/rng.js) gives it. The line said afterwards is `texts.saved`
(`'Game saved.'`) or `texts.save.failed`, told in the conversation box: `engine.talk.say(pages, who, mood)` (card V2TA), a promise
resolved when the player has turned the last page; a page `{text: '...'}` is narration (no name, no face).

**File.** `pages/menu.js` only. Change nothing else.

**Do.**

Add to `pages/menu.js` (part 3; keep `openMenu` and `openJournal` as they are). Add to the imports `writeSave` from
`../core/store.js`. Export:

- `openSave(engine, args)`: the Save page (mode name `'page:save'`), following the page rules above (push the mode and hide the HUD
  first; it draws nothing of its own; its mode ignores every key, since the conversation box has the keys while it speaks).
  1. `engine.state.rng = engine.rng.seed()`.
  2. `ok = writeSave(engine.state, engine.storage, when)`, `when` being `args.when` when given (tests pass a fixed date), else
     `new Date().toISOString()`.
  3. `await engine.talk.say([{text: ok ? texts.saved : texts.save.failed}], null, null)`.
  4. Close (pop the mode; the HUD rule) and resolve to `ok`.

The menu's Save entry already opens it through `engine.pages.openSave`.

**Acceptance test.** `node plans/v2-pages-a/tests/step-646.mjs` (about 15 s: Node with stand-ins, then headless Chromium with the real
drawing layer: the menu compared with the approved picture `ref-menu.png`, then Save chosen with the keys). Syntax first:
`node --check pages/menu.js`.
