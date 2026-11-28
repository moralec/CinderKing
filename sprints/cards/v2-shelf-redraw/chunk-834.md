# Step 834: pages/reader.js: the shelf page is drawn anew, not over the old one

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `pages/` draw **only through the engine object** they are given (`engine.draw`,
`engine.text`), so their tests run them in Node with stand-ins. Comments say why, briefly. Every file of the game exists and is
reviewed (cards V2CA to V2BR): change only the file this step names, and keep everything else in it as it is.

**What is wrong** (found 28 Nov after card V2BR). In `openBook` of `pages/reader.js`, every handle drawn goes into the list `handles`,
and `destroyAll()` destroys them all ("a redraw destroys them all and draws the view again"). `drawBook` calls `destroyAll()` first;
`drawShelf` does not. So when the shelf is drawn again (Down or Up on the shelf, or B from an open book back to the shelf), the new
shelf is drawn over the old one: 44 rectangles and every word twice instead of 22 rectangles and one set of words.

**File.** `pages/reader.js` only, and in it only `drawShelf`.

**Do.** `drawShelf` calls `destroyAll()` before it draws anything, as `drawBook` does. Nothing else changes: the shelf's look, the
cursor, the keys, the open book and the page turn stay exactly as they are.

**Acceptance test.** `node plans/v2-shelf-redraw/tests/step-834.mjs` (it runs card V2BR's tests of steps 795, 796 and 797; about a
minute). Syntax first: `node --check pages/reader.js`.
