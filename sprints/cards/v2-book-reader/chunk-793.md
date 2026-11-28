# Step 793: core/bookpages.js, part 2: paginate(book, L), a book as the pages of the two-page view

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

**File.** `core/bookpages.js` (step 792 wrote `centred` and `chapterRows`; keep them as they are). It imports nothing.

**Data.** A book is `{title, blurb, chapters: [{title, paras, pic?}]}`. A book **has pictures** when any of its chapters has the key
`pic` (its value may be `null`: a picture still to come; `"pic" in chapter`). `L.rows` (19) is the rows of a text page.

**Do.** Export `paginate(book, L)`: a list of pages `{kind, ch, rows}` (exactly these keys, in this order); `kind` is one of
`'endpaper' 'title' 'pic' 'blank' 'text' 'end'`; `ch` is the chapter's index, or `null` for the endpaper, title and end pages;
`rows` is a list (`[]` on every page but a text page).

1. A book with pictures starts `endpaper`, `title` (the title page is then a right page); a book without starts `title` only.
2. For each chapter `ci`, in order:
   - with pictures: if the number of pages so far is **odd** (the next page would be a right page), push `{kind: 'blank', ch: ci, rows:
     []}`; then push `{kind: 'pic', ch: ci, rows: []}` (the picture is always on a left page, facing the chapter's first page);
   - then `chapterRows(chapter, L)` cut into text pages of `L.rows` rows (the last one may be shorter), each `{kind: 'text', ch: ci,
     rows: [...]}`; every chapter starts on a fresh page.
3. Last, `{kind: 'end', ch: null, rows: []}`.

A book with no chapters (missing or empty) throws an `Error` naming the book's title.

Example (`{cols: 10, rows: 3, cap_cols: 3, indent: 2}`, two chapters with `pic: null`, the first one short, the second three pages
long): `endpaper title pic0 text0 text0 blank1 pic1 text1 text1 text1 end`; the same book without `pic` keys: `title text0 text0
text1 text1 text1 end`.

**Acceptance test.** `node plans/v2-book-reader/tests/step-793.mjs` (seconds; the build's three books against
`plans/v2-book-reader/assets/pages-expected.json`). Syntax first: `node --check core/bookpages.js`.
