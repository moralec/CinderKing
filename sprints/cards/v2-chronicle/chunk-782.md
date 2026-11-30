# Step 782: pages/reader.js: the chronicle as the author approved it: the dark panel over the map, the red ribbon, the rule, paragraphs, "(A) Continue..." (openCover)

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

**The cover today** (`openCover(engine, {id})` in `pages/reader.js`, card V2PB, reviewed): black over the screen (`layouts.cover.back`),
the chapter's 256x192 painting with its label, title and line (in a group of its own); A turns to the chronicle: the cover's group
goes, **the black stays**, and each sentence of `cover.chronicle` is a page of its own, written in rows at `layouts.cover.text`. The
cover is right (approved); the chronicle pages lost their style.

**The chronicle page the author approved** (CK-84; the author, 27 Nov: "Cover & chronicle is sent back to get the real red ribbon";
the pictures `plans/v2-chronicle/assets/ck84-green-cover-and-page.png`, right half, and the author's own screenshot
`plans/v2-chronicle/assets/chronicle-style-lost.png`): **the map shows through** a dark see-through panel; top left a small red
ribbon with a notch cut in its bottom, and beside it the chapter's name (`"Prologue"`); a thin light rule down the left; the
chronicle's sentences as **paragraphs**, as many as fit on a page (two or three), a little space between them; at the bottom
`(A) Continue...` (a light disc with a dark `A`, then the word). `layouts.cover.chronicle` (step 781; `C` below) = `{veil:
'#0c1420', veil_alpha: 0.9, ribbon: [12, 15, 18, 15], ribbon_ink: '#a03028', notch: [[20, 24, 2, 1], [19, 25, 4, 1], [18, 26, 6, 1],
[16, 27, 10, 1], [15, 28, 12, 1], [13, 29, 16, 1]], heading: [38, 19], heading_ink: '#f8f8e8', rule: [14, 42, 1, 166], rule_ink:
'#d8d8c8', text: [25, 45], row: 12, gap: 6, cols: 35, indent: 0, bottom: 207, ink: '#e8e8d8', prompt: {circle: [182, 219, 12, 12],
circle_ink: '#d8d8c8', a: [184, 221], a_ink: '#0c1420', at: [200, 221], ink: '#a8b0b8'}}`. Words: the cover's `heading` (step 781;
use its `label` when it has none), `texts.cover.more` (`"A"`), `texts.cover.continue` (`"Continue..."`).

**File.** `pages/reader.js` only. Keep `openBook` and the cover itself (steps 1-3 of `openCover`: the black, the painting, band,
label, title, strip and line, the cover remembered as seen) exactly as they are. Change nothing else.

**Do.** Change what A does on the cover:

1. **The pages of the chronicle.** Build them once from `cover.chronicle` (a list of sentences): go through the sentences in order
   with `y = C.text[1]` and an empty first page; a sentence takes `h = rows(sentence, C.cols, C.cols, 0).length * C.row` pixels; when
   the page already has a sentence and `y + h > C.bottom`, start a new page with `y = C.text[1]`; put the sentence on the page; `y =
   y + h + C.gap`.
2. **The first A** on the cover destroys the cover's group **and the black** (keep the black's handle so you can destroy it; the map
   shows through from now on), and shows the first chronicle page.
3. **A chronicle page** (in a group of its own inside the page's group, destroyed and drawn again for each page), in this order:
   1. the veil: `engine.draw.rect('page', 0, 0, W, H, C.veil, C.veil_alpha)` (colours as numbers);
   2. the ribbon: `engine.draw.rect('page', ...C.ribbon, C.ribbon_ink, 1)`, then each rectangle of `C.notch` in `C.veil`, alpha 1
      (they cut the notch);
   3. the heading at `C.heading` in `C.heading_ink`;
   4. the rule: `engine.draw.rect('page', ...C.rule, C.rule_ink, 1)`;
   5. the page's paragraphs: `y = C.text[1]`; for each sentence its rows, row `k` at `[C.text[0] + (indent ? C.indent : 0), y + k *
      C.row]` in `C.ink` (the approved paragraphs are flush: `C.indent` is 0, keep the sum anyway); then `y = y + <its rows> * C.row + C.gap`;
   6. the prompt: `engine.draw.box('page', ...C.prompt.circle, {fill: C.prompt.circle_ink, edge: C.prompt.circle_ink, alpha: 1,
      radius: C.prompt.circle[2] / 2})` (a disc), `texts.cover.more` at `C.prompt.a` in `C.prompt.a_ink`, `texts.cover.continue` at
      `C.prompt.at` in `C.prompt.ink`.
4. Each A after that shows the next page; A on the last page closes the page (the contract, as now). A cover with no `chronicle`
   (or an empty one) still closes on its first A. B and the arrows still do nothing.

**Acceptance test.** `node plans/v2-chronicle/tests/step-782.mjs` (about 20 s: Node with stand-ins, then the real game in headless
Chromium while Rowan walks in Brindlemere: the chronicle against the approved picture, the map seen through the veil, Space to the
end). Syntax first: `node --check pages/reader.js`.
