# Step 792: core/bookpages.js (new), part 1: chapterRows(chapter, L), a chapter as the rows the book prints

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

**File.** `core/bookpages.js`, a new file. It imports nothing.

**Data.** A chapter is `{title, paras: [string, ...], pic?}`. `L` is `layouts.book` (step 791), of which this step reads only
`L.cols` (17: letters a row), `L.cap_cols` (3) and `L.indent` (2).

**Do.** Export two functions:

- `centred(str, cols)`: the string's words (split on a single space `' '`) wrapped into rows of at most `cols` letters, as a list
  of strings: a row takes words while `row.length + 1 + word.length <= cols`; a word is never cut (a word longer than a row stands on
  its own row). This is the mock-up's `wrap`/`centred`.
- `chapterRows(ch, L)`: the chapter as a list of rows `{text, col, title, cap}` (exactly these four keys, in this order):
  1. the title: `centred(ch.title, L.cols)`, each row `{text, col: 0, title: true, cap: null}`;
  2. one blank row `{text: '', col: 0, title: false, cap: null}`;
  3. the **first paragraph** with a drop capital: `cap = p[0]` (its first letter); the words are `p.slice(1).split(' ')` (so a
     one-letter first word leaves an empty first word, and the first row starts with the space: "A broken twig" gives `' broken'`);
     wrap them with room `L.cols - L.cap_cols` for rows 0 and 1 and `L.cols` after; rows 0 and 1 have `col: L.cap_cols`, later rows
     `col: 0`; row 0 has `cap` (the letter), every other row `cap: null`; `title: false`;
  4. **each later paragraph**: words `p.split(' ')`, room `L.cols - L.indent` for its first row and `L.cols` after; its first row
     `col: L.indent`, the rest `col: 0`; `title: false, cap: null`.

  The wrapping rule is the same as `centred` with a room per row: a row takes the next word while `row.length + 1 + word.length <=
  room`. A chapter with no `paras` (missing or empty) throws an `Error` whose message names the chapter's title.

Example (`{cols: 10, cap_cols: 3, indent: 2}`, title "Bells and Moss", paras "Hello there old friend", "Two more words"): rows
`Bells and` (title), `Moss` (title), `''`, `ello` (col 3, cap H), `there` (col 3), `old friend` (col 0), `Two more` (col 2),
`words` (col 0).

**Acceptance test.** `node plans/v2-book-reader/tests/step-792.mjs` (seconds; checks every chapter of the build's three books against
`plans/v2-book-reader/assets/pages-expected.json`, the mock-up's own output). Syntax first: `node --check core/bookpages.js`.
