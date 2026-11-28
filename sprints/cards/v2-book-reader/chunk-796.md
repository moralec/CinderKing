# Step 796: pages/reader.js, part 2: the open book (two pages, pictures, the drop capital, page counts), Right/Left, B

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

**State.** The open book's id, its pages `paginate(book, L)` (step 793) and `page`: the index of the page shown on the **left**
(always even; the right page is `page + 1`). Opening a book sets `page = 0`. `{text: id}` opens that book at once, with no shelf
behind it; `a` on the shelf opens the chosen one.

**The book view**, drawn in this order (`L.pages` is `[[5, 154], [161, 154]]`: left and right page, `[x, w]`; `cv = L.covers[id]`):

1. `rect(0, 0, 320, 240, K.table)`; the cover `rect(...L.cover, cv[1])`, then `rect(L.cover[0] + 1, L.cover[1] + 1, L.cover[2] - 2,
   L.cover[3] - 2, cv[0])`;
2. the page edges, `[ex, ex2, en] = L.edges` (4, 315, 3): `left = Math.round(page / Math.max(1, total - 1) * en)` edges on the left,
   `en - left` on the right; left edge `n`: `rect(ex - n, L.page_y + 1 + n, 1, L.page_h, n % 2 ? K.edge : K.edge_dark)`; right edge
   `n`: `rect(ex2 + n, L.page_y + 1 + n, 1, L.page_h, same colours)`;
3. the left page: its paper, then its content; then the right page: its paper, then its content. **Paper** of a page `[x, w]`:
   `rect(x, L.page_y, w, L.page_h, K.paper)`, then the three shades `K.shade[n]` (n = 0, 1, 2) as `rect(sx, L.page_y, L.shade_w,
   L.page_h, K.shade[n])` with `sx = x + w - (n + 1) * L.shade_w` on the left page (shaded toward the spine on its right) and `sx = x +
   n * L.shade_w` on the right page;
4. the spine over all: `rect(L.spine[0], L.page_y - 1, L.spine[1], L.page_h + 2, K.edge_dark)`;
5. on the first spread only (`page === 0`, and not while a page turns: step 797), the hint `T.hint` at `L.hint`, ink `K.table_ink`.

**A page's content** (page `i` of `total`, drawn at `[x, w]`; nothing when `i` is past the last page):

- `endpaper`, `blank`, `end`: nothing at all (no words, no count);
- `title`: `rows = centred(book.title, L.cols)`, `top = L.title_y - rows.length * (L.gap / 2)`; row `n` centred on the page at `y = top
  + n * L.gap`, ink `K.brown`; then the ornament: `oy = top + rows.length * L.gap + L.ornament_dy`, `mid = x + Math.floor(w / 2)`, for
  each `[dx, dy, ow, oh, c]` of `L.ornament`: `rect(mid + dx, oy + dy, ow, oh, K[c])`; no count;
- `pic` (`ch = book.chapters[page.ch]`, `P = L.pic`): with a picture, `engine.draw.image('page', 'book:' + ch.pic.src, x +
  Math.floor((w - ch.pic.w) / 2), P.y + Math.floor((P.h - ch.pic.h) / 2))`; with `pic: null`, a framed box: `px = x + Math.floor((w -
  P.w) / 2)`, for each `[d, c]` of `P.frame`: `rect(px + d, P.y + d, P.w - 2 * d, P.h - 2 * d, K[c])`; then `rows =
  [...centred(ch.title, P.cols), ...T.pic_none]`, `top = P.y + Math.floor((P.h - rows.length * L.gap) / 2)`, each non-empty row
  centred on the page at `top + n * L.gap`, ink `K.grey`; then the count (below);
- `text`: row `n` of `page.rows` at `y = L.text_y + n * L.gap`, `tx = x + L.margin`: a title row (`title: true`) centred on the
  page, ink `K.brown`; otherwise, if it has a `cap`, the capital at `(tx, y + 1)` with `{ink: K.brown, scale: L.cap_scale}`; and if
  its `text` is not empty, the text at `(tx + row.col * engine.text.width(' '), y)`, ink `K.ink`; then the count;
- **the count** (on `pic` and `text` pages): `T.count` with `{n}` = `i + 1` and `{total}` = the number of pages, centred on the
  page at `y = L.foot_y`, ink `K.foot`.

**Keys in the book.** `right`: if `page + 2 < total`, show `page + 2` (step 797 adds the turning sheet; here it may change at
once); `left`: if `page - 2 >= 0`, show `page - 2`; else nothing. `b`: opened from the shelf, back to the shelf with the cursor on
this book; opened alone (`{text}`), close the page. `up`, `down`, `a`: nothing.

**Acceptance test.** `node plans/v2-book-reader/tests/step-796.mjs` (about 40 s: stand-ins, then the real game, the spreads compared
with the approved mock-up's screenshots at every pixel). Syntax first: `node --check pages/reader.js`.
