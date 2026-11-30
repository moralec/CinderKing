# Step 862: pages/reader.js, a book opened from the shelf loads its own pictures

Change `pages/reader.js` only. Touch no other file.

When the reader opens on a shelf, it loads the pictures of the first book only (`bookId = shelf[cursor]; await
loadBookPictures(bookId);` with cursor 0). Moving down the shelf and pressing A on another book draws that book straight away, so a
second book with pictures (book 2 since 28 Nov) throws `unknown key: "book:assets/books/greenway.png"` (gfx/draw.js), draws nothing,
and the page no longer answers B.

In the shelf mode's `press(action)`, the `'a'` branch is today:

```js
        } else if (action === 'a') {
          // Open the chosen book.
          isShelf = false;
          page = 0;
          drawBook();
```

Make it load the chosen book's pictures first, then draw:

```js
        } else if (action === 'a') {
          // Open the chosen book, once its pictures are loaded.
          isShelf = false;
          page = 0;
          loadBookPictures(bookId).then(drawBook);
```

(`loadBookPictures` is the function already in the file; loading a picture already loaded is free.) Nothing else changes.

## Test

`node plans/v2-book-pics/tests/step-862.mjs` (from the build folder; real game in headless Chromium). Exit 0 = pass.
