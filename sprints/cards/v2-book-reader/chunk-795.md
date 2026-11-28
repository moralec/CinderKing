# Step 795: pages/reader.js, part 1: openBook opens the bookshelf page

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

**The call.** `openBook(engine, {shelf})` (`shelf`: a list of book ids of `engine.content.pack.texts`, from the bookshelf's
`{"open": "book", "with": {"shelf": [...]}}`) or `openBook(engine, {text})` (one book id, opened at once: step 796). It returns a
promise that resolves when the page closes. **Before anything is pushed or drawn**, every id must be in `engine.content.pack.texts`,
or the promise rejects with an `Error` naming the missing id.

**Opening.** Load each chapter picture of the books (`chapter.pic` not null) once: `await engine.screen.loadImage('book:' + pic.src,
pic.src)`. Then push the mode `{name: 'page:book', press(action)}` with `engine.input.push`, hide the HUD (`engine.hud.show(false)`)
and draw the shelf. **Closing**: destroy every handle, `engine.input.pop(mode)`, and if the mode now on top is `'walk'`, show the HUD
again (`engine.hud.show(true)`); then resolve.

**The shelf** (`H = L.shelf`, `K = L.colours`, `T = engine.content.texts.book`), drawn in this order:

1. `rect(0, 0, 320, 240, K.table)`; `rect(...H.frame, K.brown)`; `rect(...H.paper, K.paper)`;
2. the heading `T.shelf` at `H.title`, ink `K.brown`; the rule `rect(...H.rule, K.edge)`;
3. for each book `i` (id `id`, `y = H.top + i * H.row`, `cv = L.covers[id]`): if `i` is the cursor, `T.cursor` at `(H.cursor_x,
   y)` ink `K.ink`; the icon: for each `[dx, dy, w, h, c]` of `L.icon`, `rect(H.icon_x + dx, y + L.icon_dy + dy, w, h, colour)`
   where colour is `cv[1]` for `'dark'`, `cv[0]` for `'cover'`, else `K[c]`; then the book's title at `(H.name_x, y)` ink
   `K.ink`;
4. the chosen book's `blurb` as `centred(blurb, H.about_cols)`, row `n` at `(H.about[0], H.about[1] + n * L.gap)`, ink `K.foot`;
5. `T.open` at `H.hint`, ink `K.grey`.

**Keys on the shelf.** `down`/`up`: the cursor to the next/previous book, going round at both ends; redraw. `left`/`right`:
nothing. `a`: open the chosen book (step 796; in this step it may simply do nothing yet). `b`: close the page.

**The game.** `main.js` already calls `engine.pages.openBook(engine, step.with)` for `{"open": "book"}`: nothing to change there.

**Acceptance test.** `node plans/v2-book-reader/tests/step-795.mjs` (about 30 s: stand-ins, then the real game in headless Chromium:
the shelf is compared with the approved mock-up's `shelf.png` at every pixel). Syntax first: `node --check pages/reader.js`.
