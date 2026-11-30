# Step 358: the Items list keeps its panel

Feature: **items** (code)

**The change.** In `js/itemslist.js` the list's glyph layer is the panel itself: `ItemList.g = g` (about line 166), where `g` is the graphics
the cream panel was just drawn on, and every redraw clears `ItemList.g`, so the panel is wiped and the rows sit on the bare map.

**File.** `js/itemslist.js` only.

**Do.** Change that one line to:

```
  ItemList.g = ui.add.graphics();
```

so the glyphs get their own layer and the panel `g` stays. Nothing else changes (the container line after it already lists `g`, the text,
then `ItemList.g`).

**Contract.** With things in the bag, START, Items, A: the list shows its rows on the cream panel (the panel graphics is drawn and is not
the glyph layer); the cursor, the item card, drinking and wearing work as before.

**Acceptance test.** `node plans/ck141-bag-fixes/tests/chunk-358.mjs`.
