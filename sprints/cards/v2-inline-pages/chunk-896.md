# Step 896: pages/reader.js, the bookshelf inline

Change `pages/reader.js` only, and only `drawShelf()` and the line `const H = L.shelf;` (now `L.bookshelf`). The open book is not touched.

**What it is:** the bookshelf in the item screen's frame (board/designs/inline-all "The bookshelf", approved 29 Nov): ground, panel, strip,
"THE BOOKSHELF" (`texts.book.shelf`) at `H.title` in `parts.title_ink`; one row a book as today (cursor, little cover from `L.icon`, title) at
`H.top + i * H.row`, x from `H.cursor_x`, `H.icon_x`, `H.name_x`; the chosen book's `blurb` in the strip: `rows(blurb, H.about_cols,
H.about_cols, 0)` from `../core/textfit.js` (already imported), row n at `H.lines[n]`, at most `H.lines.length` rows, ink `K.ink`.
No keys line: `T.open` ("A: open") is no longer drawn.

Frame: `drawRect(0, 0, 320, 240, H.ground)`, then `handles.push(panel(engine, H.panel, {style: parts.card}))` and the same for `H.strip`
(`panel` is already imported from `./parts.js`; its handle has `destroy`, so `destroyAll()` clears it).

Keys: unchanged (up/down move, A opens, B in a book goes back to the shelf on the same book, B on the shelf closes).

Reference: `reader.diff`. Data: `data-proposal/install.py` (adds layouts.book.bookshelf; texts.book.shelf "THE BOOKSHELF", open "",
hint "" (no keys line in the open book either)). Test: `node plans/v2-inline-pages/tests/step-896.mjs` (sets the layout and words at runtime).
