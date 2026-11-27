# Book reader mock-up (card CK-164)

A small playable mock-up of the open-book reader, to try how the books look, page and close before we write the longer books.
It is a standalone dev page, not part of the game: plain Canvas 2D on the game's 320 x 240 screen (shown in whole steps, like
the game) and the game's own pixel font. No engine code was changed.

**Open it:** serve `game-v2/` over http (any static server, or the test below) and open `/dev/book-mock.html`.
Files: `game-v2/dev/book-mock.html`, `game-v2/dev/book-mock.js`, test `game-v2/dev/book-mock-test.mjs`.

## Controls

| | Keyboard | Game pad |
|---|---|---|
| Pick a book on the shelf | Up / Down | d-pad |
| Open it | A (Space or Z) | A |
| Next / previous spread | Right / Left | d-pad |
| Close the book (back to the shelf) | B (Escape or X) | B |
| Switch layout (two pages / one large page) | Tab | SELECT |

## What to try

1. Open *A Child's History of Aldermoor*: title page on the left, chapter 1 on the right with its drop capital and brown title.
2. Page forward with Right (a short page turn), then back with Left. The page count sits at the foot of each page ("2 / 7").
3. Press Tab: the same text on one large page (wider lines, fewer turns). The corner label says **2 PAGES** or **1 PAGE**.
   Your place in the book is kept when you switch.
4. Close with B, pick another book, open it.

## The text, and how much of it there is

Only approved text: story/BOOKS.md, word for word (the test checks every word is kept whole and in order). Each chapter starts
on a new page. At this size the approved chapters fill few pages:

| Book | Two pages (17 letters a row) | One page (35 letters a row) |
|---|---|---|
| A Child's History of Aldermoor | 7 pages (5 of text) | 5 pages (3 of text) |
| The Warden's Book of the Greenway | 5 pages (3 of text) | 5 pages (3 of text) |
| The Hearth Book | 6 pages (4 of text) | 5 pages (3 of text) |

Every book ends on a grey page "(more chapters to come)", marked as a placeholder of the mock-up: the longer books of CK-164 are
not written yet. Each page holds 19 rows of text, about 50 words in two-page view and 100 in one-page view.

The line under each book title on the shelf is the description from BOOKS.md (the object as Rowan sees it); it is not printed in
the book.

## Screenshots (3x)

- `shelf.png`: the bookshelf, a coloured book icon per title
- `spread-1.png`: the first spread, with the hint line "B: close   </>: turn"
- `page-turn.png`: a page-turn frame (slowed with `?turnms=400`)
- `spread-mid.png`, `spread-end.png`: further in, and the placeholder page
- `single-page.png`: the single large page
- `hearth-book.png`: another book opened

Re-run: `node game-v2/dev/book-mock-test.mjs` (headless Chromium; 28 checks, no page errors).
