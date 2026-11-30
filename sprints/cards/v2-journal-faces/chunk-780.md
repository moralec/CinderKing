# Step 780: pages/menu.js: Rowan's own page ("Where I am"), the journal opens on the quest in hand, Up and Down scroll (openJournal part 2 of 2)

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

**The journal today** (`openJournal` in `pages/menu.js`, card V2PB, reviewed): a cream panel with the heading `texts.journal.title`
("Quest"), then `story.journal`'s `now` line, then each quest's name, its text and its notes, one long list. The `now` line is the
first journal entry that is true, **with or without a quest**, so when it is a quest's own entry the same words are printed twice:
once under "Quest" and again under the quest (the author's screenshot `plans/v2-journal-faces/assets/journal-twice.png`: "The brass
key opens my father's chest..." twice). `journal(pack, state)` of `core/story.js` returns `{now, quests}`: `now` a string or
`null`; `quests` one `{id, name, status, text, notes}` per quest that is given (`status` `'on'` or `'done'`; `text` the quest's
first true entry or `null`; `notes` a list of strings), in `pack.quests` order. `pack.quests[id]` has `name`, `kind` (`'main'` or
`'side'`) and `giver` (a person id of `content.cast.people`).

**The journal the author approved** (CK-80; the picture `plans/v2-journal-faces/assets/quest-suggested-v3.png`, the old 256x192
screen at 3x, two pages side by side): a cream panel on dark green. At the top the title and `"B: back"`; under it **a row of faces**,
one per quest (the person who gave it), the chosen one in a frame; a rule across; the quest's name as a heading with a small square
before it; then the page: the quest's summary in Rowan's own words, and its notes. Left and Right choose the quest. Done quests stay,
at the end of the row, their faces faded. Titles and headings are in the approved brown `#8a4a1c` (author, 27 Nov: "brown is
approved"); the frame in the mock-up's red. `layouts.journal` (step 778) = `{back: '#203020', panel: [5, 5, 310, 230], title: [15,
14], back_key: {right: 304, y: 14}, faces: {x: 14, y: 34, step: 38, size: 32, scale: 0.5, pad: 2, max: 7, faded: 0.4}, frame_ink:
'#a03028', rule: [15, 75, 290, 1], heading: {square: [15, 87, 6, 6], at: [28, 86]}, title_ink: '#8a4a1c', x: 15, y: 106, row: 12,
cols: 36, visible: 10, indent: 8}`. Words: `texts.journal` = `{title: "Quest", none: "Nothing to note yet.", back: "B: back", now:
"Where I am"}`. A face is the person's portrait (64x64) drawn at half size: `cast.people[who].portrait + '-calm.png'` (Rowan:
`cast.hero.portrait`), loaded under the key `'portrait:' + who + ':calm'` (the key `parts.portrait` uses).

**After step 779** `openJournal` shows one page per quest with the row of faces; the `now` line of `journal()` is not shown at all.
That line matters when it is **not** a quest's own words: it is where Rowan is in the story between quests (`"I heard a bell in the
night, from Thornwood. Orwyn said we would go fishing this morning."`). Card CK-84 (approved) calls that page "Where I am".

**File.** `pages/menu.js` only. Keep `openMenu`, `openSave` and part 1 of `openJournal`. Change nothing else.

**Do.**

Add to `openJournal` (part 2 of 2):

1. **Rowan's own page.** When `j.now` is not `null` and **no** quest of `j.quests` has `text === j.now`, put a page at the
   **front**: `{who: cast.hero.id, heading: T.now, words: j.now, notes: [], done: false}` (his face, from `cast.hero.portrait`, the
   key `'portrait:' + cast.hero.id + ':calm'`). When `j.now` is a quest's own words it is not shown again (the quest's page has it).
2. **Where it opens.** `sel` starts on the first page that is a quest (not Rowan's own page) and not done; when there is none, on
   the first page (0).
3. **Up and Down** scroll the chosen page's rows when there are more than `L.visible`: a `top` (starting at 0): `'down'` `top + 1`,
   `'up'` `top - 1`, kept between 0 and `Math.max(0, <rows> - L.visible)`; the rows shown are `top` .. `top + L.visible - 1`, the
   first of them at `[L.x (+ indent), L.y]`; draw the page again when `top` changes. Left and Right set `top` back to 0.

**Acceptance test.** `node plans/v2-journal-faces/tests/step-780.mjs` (about 20 s: Node with stand-ins, then the real game in headless
Chromium: the journal against the approved `quest-suggested-v3.png`, Right and Left with real keys). Syntax first: `node --check
pages/menu.js`.
