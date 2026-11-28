# Step 797: pages/reader.js, part 3: the page turn (four frames of a turning sheet)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours, numbers and words come from
`engine.content.layouts.book` and `engine.content.texts.book`. Errors are thrown as `Error` with a message naming the value. Comments
say why, briefly. Every file of the game exists and is reviewed (cards V2CA to V2PP2): change only the file this step names, and keep
everything else in it as it is.

**What the author asked** (27 Nov): the open-book reader of the approved mock-up (`dev/book-mock.html`, `dev/book-mock.js`: "this
mockup is approved"), with book 1 (12 chapters, "wire it in"), a picture on the left page at the start of every chapter. The mock-up's
code is in the build (`dev/book-mock.js`): read it, it is the picture this card must match, but do not import it (it is a dev page).

**Rules for this file** (every step of the reader):

- `openCover` and everything after it in `pages/reader.js` stay exactly as they are; this card replaces only `openBook` (and the
  helpers it uses).
- **Bind the data with one statement each**, so the build's data check can follow what the page reads: `const L =
  engine.content.layouts.book;`, `const T = engine.content.texts.book;`, `const K = L.colours;`, `const H = L.shelf;`, `const P = L.pic;`
  (never several names in one `const`).
- Draw everything on the layer `'page'`: rectangles with `engine.draw.rect('page', x, y, w, h, colour, alpha)` where `colour` is a
  **number** (`parseInt('#8a4a1c'.slice(1), 16)`) and `alpha` is `1` unless said; words with `engine.text.write('page', x, y, str, {ink})`
  where `ink` is the `'#rrggbb'` string of `L.colours` (`{ink, scale}` for the drop capital). Measure words with
  `engine.text.width(str)` only (a letter's width is `engine.text.width(' ')`; never a fixed 8).
- Keep every handle you draw in one list; a redraw destroys them all and draws the view again from the top (never draw over an old
  view). Closing destroys them all.
- `centred(str, cols)`, `paginate(book, L)` come from `../core/bookpages.js` (steps 792-793).
- "Centred on a page from x0, w wide": `x0 + Math.floor((w - engine.text.width(str)) / 2)`.

**What it looks like.** Right or Left does not change the spread at once: a sheet of paper turns over the spine in **four frames**,
each shown for `L.turn_ms` (60 ms) of the game's clock: `await engine.clock.after(L.turn_ms)` after drawing each frame (never
`setTimeout`). While a page is in the air **every key does nothing**.

**A turn** from `from` to `to = from + 2 * dir` (`dir` +1 for Right, -1 for Left; no turn when `to < 0` or `to >= total`). For frame
`k` = 0, 1, 2, 3, redraw the whole book view (step 796, the edges still for `from`) with these changes:

- under the sheet: forward, the **left** page is `from` and the **right** page is `to + 1`; back, the left page is `to` and the right
  page is `from + 1`;
- after both pages and **before the spine**, the sheet: `w = L.turn_w[k]` (103, 51, 51, 103); it lies on the right page when
  (forward and `k < 2`) or (back and `k >= 2`), else on the left page. On the right: `x = 161` (the right page's x), free edge on
  its right; on the left: `x = 5 + 154 - w` (the left page's x + w - w), free edge on its left. Draw: `rect(x, L.page_y - 1, w, L.page_h
  + 2, K.sheet)`; for `n` = 0 .. `L.rows - 1`: `rect(x + 3, L.text_y + 3 + n * L.gap, w - 6, 1, K.sheet_line)`; the free edge:
  `rect(right ? x + w - 1 : x, L.page_y - 1, 1, L.page_h + 2, K.edge_dark)`; its shadow: `rect(right ? x + w : x - 3, L.page_y, 3,
  L.page_h, K.shadow, L.shadow_alpha)` (the only alpha that is not 1);
- no hint while the page turns.

After the fourth frame's wait, `page = to` and the book is drawn as in step 796 (the hint again when `page` is 0).

**Acceptance test.** `node plans/v2-book-reader/tests/step-797.mjs` (about 40 s: the game's own clock moved by hand frame by frame,
then the real game with real keys). Syntax first: `node --check pages/reader.js`.
