# Step 770: data: the item card's words and numbers, icons for the list, quest items' notes, thrown ranges

Feature: **engine v2** (data). The game's own engine (design: CinderKing docs/designs/engine-v2/). This step changes **only JSON
data** of the build folder; no code. Every word below is the old game's own (approved by the author on the item card, CK-42 / CK-55 /
CK-121, 23-25 Nov), carried over as it was. Keep every other key of every file exactly as it is; keep the files valid JSON (one space
indent, as they are written now).

The exact values are also in `plans/v2-items-card/assets/data-770.json` (the test compares the files with it): copy them from there.

**Files.** `data/texts.json`, `data/layouts.json`, `data/items.json`, `data/srd/items.json`. Change nothing else.

**Do.**

1. `data/texts.json`: add a new top-level key `"card"` whose value is the object `"texts.card"` of the asset file (the item card's
   words: kinds, facts, the Rowan table, the sentences, the money row and the keys; `{name}` in a template is filled in by the code).
   Add three keys to the existing object `"items"` (keep its keys): `"look": "A: look  B: back"`, `"worn_mark": "E"`,
   `"count_mark": "x{n}"`.
2. `data/layouts.json`: add a new top-level key `"card"` whose value is the object `"layouts.card"` of the asset file. Add to the
   existing object `"items"` (keep its keys): `"gap": 16`, `"row_cols": 34`, `"icon_dx": 8`, `"icon_dy": -4`, `"icons": {"potion":
   "ui:potion", "shield": "ui:shield"}` (the picture for an item with no `icon` of its own, by its `kind`).
3. `data/items.json`, in `list`: the entry with `"id": "brass-key"` gets `"use_note": "It should open Father's old chest by my bed."`
   and `"used_note": "It opened Father's chest. His gear is mine now."`; the entry `"moonpetal-draught"` gets `"use_note": "Orwyn's
   moonpetal draught. He says I'll need it more than he will."` (Rowan's own words for what a quest thing is for, from the old
   game's `data/world.json` `quest_items`). Keep everything else of those entries.
4. `data/srd/items.json`, in `items`: the thrown weapons get their SRD range in feet as `"range": [near, far]`: `dagger` `[20, 60]`,
   `handaxe` `[20, 60]`, `light-hammer` `[20, 60]`, `spear` `[20, 60]`, `trident` `[20, 60]`, `javelin` `[30, 120]`. Add the key
   after `"properties"`; change nothing else in the file.

**Acceptance test.** `node plans/v2-items-card/tests/step-770.mjs` (seconds). It also runs `node test/data-check.mjs`.
