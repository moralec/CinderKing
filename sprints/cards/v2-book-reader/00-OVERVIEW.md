# Engine v2, card BR (book reader; queue round V2BR, after V2PP2): the open-book reader of the approved mock-up, with book 1 (steps 790-798)

Board card CK-164 (books). The author, 27 Nov: the reader mock-up "is approved" (`game-v2/dev/book-mock.html`, board/designs/book-reader/);
book 1, *A Child's History of Aldermoor* (story/drafts/BOOK-1-childs-history.md, 12 chapters): "Its great. you can wire it in. One at
the time"; "make sure all chapters have pictures" (game-v2/dev/book-pics/, 12 two-ink prints). Books 2 and 3 keep their approved three
chapters; book 2's full draft waits for the author.

**What changes for the player.** A on the bookshelf of Rowan's house opens a shelf page (a book icon per book in its cover colours,
the chosen book's line below, "A: open"), no "Which book?" box. A opens the book on a two-page spread: endpaper and title page, then
each chapter with its picture on the left page facing its first page (drop capital in brown, later paragraphs indented, a page count
at each page's foot), Right/Left turn a page with a four-frame turning sheet, B back to the shelf, B again to walk.

**Steps** (in this order: the data the reader reads lands before the reader):

| Step | File | By | What |
|---|---|---|---|
| 792 | core/bookpages.js (new) | model | `centred`, `chapterRows`: a chapter as rows (title, drop capital, indents) |
| 793 | core/bookpages.js | model | `paginate`: a book as the pages of the two-page view |
| 790 | data/books.json, data/story/P.json | model (copies assets) | book 1 in the new shape with pictures; the bookshelf opens `{shelf: [...]}` |
| 791 | data/layouts.json, data/texts.json | model (copies an asset) | `layouts.book`, `texts.book` of the mock-up |
| 795 | pages/reader.js | model | the shelf page |
| 796 | pages/reader.js | model | the open book, Right/Left, B |
| 797 | pages/reader.js | model | the page turn |
| 798 | test/data-check.mjs | model (copies an asset written by Claude) | the books section checks the new shape |

**Done outside the card** (Claude, 28 Nov): step 794 (`gfx/text.js` `write(..., {scale})`, a cloud file in D32; committed ccfbe61, its
test passes on the real game); the story compiler writes the new book shape and the shelf (tools/story/sheet.py: a chapter may give
`paras` and `pic`; compile.py; emit_engine.py `reader_books`, `book_pic`, the bookshelf's `{open: book, with: {shelf}}`; unit tests),
the sheet's book 1 from the approved draft (story/sheets/P.json, the draft added as quotable text); the 12 pictures copied to
game-v2/assets/books/ (the model cannot copy a picture). The card's assets P-790.json and books-790.json are that compiler's output;
data-check-798.mjs is Claude's data check.

**Checked 28 Nov** in scratch copies of game-v2 (the reference implementation was then thrown away): every step's test fails on HEAD
(794 passes: already in) and passes with the reference; the data check passes on the reference (books checked: 3); the compiler's
tests pass (112). The reader's pages carry the mock-up's numbers exactly (from `layouts.book`), so the tests compare the real game's
screen with the mock-up's screenshots at every pixel.

**After the card lands**: V2PP2's step 832 (the pack exactly as P-832.json) is superseded by 790's pack (the same pack plus the books).
Any older step test of the old reader (chapter list, "Which book?") is superseded too: the regression run lists them.

**Spec changes to fold into the design** (after the card): A (the book shape `{title, blurb, chapters: [{title, paras, pic?}]}`, the
`open` command's `{shelf}`), D30 (`pages/reader.js` openBook), a new D-page for `core/bookpages.js`, `layouts.book` (A8).
