# Step 260: Credits on the title

Feature: **title** (a change of one file)

**The change** (card CK-77, the author: "Load and Credits leave the menu: Continue and Credits are on the title screen"). Today the
title shows "Press START" on a fresh page, and ">Continue / New game" with a save; the credits are read from the Start menu. From this
step the title always shows its entries, with **Credits** last:

- no save: `>New game`, ` Credits` (cursor on New game);
- with a save: `>Continue`, ` New game`, ` Credits`.

Up and Down go round **all** the entries. START or A on Credits opens the credits **over the title** (the title stays on, so the
status bar stays hidden and the dark title shows below the credits box); A turns the pages, A on the last page or B goes back to the
title with the cursor still on Credits.

**Files.** `js/title.js`.

**Do.** Exactly these four changes, nothing else:
1. `entries()` returns `Save.read() ? ['Continue', 'New game', 'Credits'] : ['New game', 'Credits']` (never `null` any more).
2. In `choose()`, right after `const pick = ...`: `if (pick === 'Credits') { Credits.show(() => Title.draw()); return; }` (no
   `Title.hide()`: the title stays on).
3. In `UI_BUILD`, right after `Title.box = ...`: `Credits.box.setDepth(21);` (the credits box is drawn over the title's depth 20).
4. The mode `'title'`: `on: () => Title.on && !Credits.open` (the credits' own mode takes A and B while they are read), and its `dir`
   counts the entries: `const n = Title.entries().length; Title.i = (Title.i + (d === 'down' ? 1 : -1) + n) % n;`

**Contract.** A fresh page shows `>New game` and ` Credits`; Down: `>Credits`; Down again: `>New game`. START on Credits: the first
credits page ("A: next" and "1/6"), no HP, gold or place drawn, the title dark below the box; A turns 1, 2, ... 6; A on 6 or B on any
page: the title again, `>Credits`. START on New game starts the game as before. With a save: `>Continue`, ` New game`, ` Credits`;
START on Continue loads it as before.

**Traps.**
1. Do not read `window.__game` in title.js (reading it closes the title: the last lines of the file).
2. Keep `Title.show()`, `hide()`, `begin()`, the `cinder-new` reload and the embers as they are; `ui.title.*` tests use them.
3. Do not touch js/credits.js: `Credits.show(then)` already calls `then()` when the credits close.

**Acceptance test.** `node plans/ck77-start-menu/tests/chunk-260.mjs` (about 3 min): the entries, the arrows, the credits over the
title, back, New game, Continue; then the suite's `ui.title.new`, `ui.title.continue`, `ui.title.nostatus` (must pass),
`ui.title.animated`, `credits.srd.named`, `credits.unaffiliated` and the core.
