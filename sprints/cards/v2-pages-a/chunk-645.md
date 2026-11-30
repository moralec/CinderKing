# Step 645: pages/menu.js part 2: the Journal page (openJournal)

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

**The journal** (DESIGN 4.3 item 5, APPENDIX-A A4.5, card CK-80): first the line for where Rowan is now, then each quest's text and,
under it, the notes he collected, in the order they were found. `journal(pack, state)` of `core/story.js` works it out and returns
`{now: string | null, quests: [{id, name, status, text, notes: string[]}]}` (`text` may be `null`). Long text is cut into rows with
`rows(text, cols, colsWide, besideRows)` of `core/textfit.js`, called as `rows(text, cols, cols, 0)`: it returns
`[{text, indent}]`, each sentence starting a row, `indent` `true` for a row that goes on with a sentence. Its numbers are
`engine.content.layouts.journal`; inks are `layouts.parts.ink` (text) and `layouts.parts.soft` (headings); the words
`texts.journal`: `{title: 'Quest', none: 'Nothing to note yet.'}`:

```
{"back": "#203020", "panel": [5, 5, 310, 230], "x": 14, "y": 14, "row": 11, "cols": 36, "visible": 19, "indent": 8}
```

**File.** `pages/menu.js` only. Change nothing else.

**Do.**

Add to `pages/menu.js` (part 2; keep `openMenu` as it is). Add to the imports `journal` from `../core/story.js` and `rows` from
`../core/textfit.js`. Export:

- `openJournal(engine)`: the Journal page (mode name `'page:journal'`), following the page rules above; resolves to `undefined`.
  1. Make the page's lines, each `{text, ink, indent}`, from `j = journal(engine.content.pack, engine.state)`:
     - first `texts.journal.title` in the soft ink;
     - when `j.now` is `null` and `j.quests` is empty: one line `texts.journal.none` (ink);
     - the rows of `j.now` (ink), each row's `indent` kept;
     - then for each quest, in order: an empty line (`''`), its `name` (soft), the rows of its `text` (ink; none when `text` is
       `null`), then the rows of each of its `notes` in order (ink).
  2. Draw the back, `engine.draw.rect('page', 0, 0, SCREEN.W, SCREEN.H, <back as a number>, 1)`, and a `panel` at `journal.panel`
     with `{style: layouts.parts.card}`.
  3. Show `journal.visible` lines from line `top` (0 at first): line `top + i` as a `label` at `[x + (indent ? journal.indent : 0),
     journal.y + i * journal.row]` (`x` = `journal.x`) in its ink. Lines past the last are not drawn.
  4. Keys: `down` / `up` show one line further / back, `top` kept between 0 and `Math.max(0, lines - visible)`; the shown lines are
     drawn again (destroy the old labels, make new ones). `a` or `b` closes the page.

**Acceptance test.** `node plans/v2-pages-a/tests/step-645.mjs` (seconds; Node, with the real core files and stand-ins for the
drawing layer). Syntax first: `node --check pages/menu.js`.
