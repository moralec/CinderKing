# Step 357: an empty bag says so

Feature: **items** (code)

**The change.** In `js/packpage.js`, `Pages.Items.a()` sets `Pack.open = true` even when the bag holds nothing; the menu then hides its box
and the list draws nothing, so the screen goes blank. With an empty bag it must say so and stop.

**File.** `js/packpage.js` only.

**Do.** As the FIRST line inside `a() {` of `Pages.Items` (about line 42), add:

```
    if (!Pack.rows().length) { say(['The bag is empty.']); return; }
```

Nothing else changes.

**Contract.** A new game (empty bag): START, the cursor to Items, A: a message "The bag is empty." shows; after it, the menu is still on
screen and B closes it. With things in the bag, A on Items still opens the list.

**Acceptance test.** `node plans/ck141-bag-fixes/tests/chunk-357.mjs`.
