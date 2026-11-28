# Engine v2, card KS (queue round V2KS): the keepsakes in the bag (steps 850, 851)

CK-165: eight keepsakes lie about Brindlemere (story/drafts/KEEPSAKES.md; things on the map and items of `kind: "keepsake"`,
wired by the story compiler 28 Nov, to review). In the bag they should come last, and the Items page should say how many of
them Rowan has found.

**Step 850** (model): `core/bag.js` rows: keepsakes after the bag's other things, each part by name.
**Step 851** (model): `pages/items.js` writeBox: line 2 of the box reads `texts.items.keepsakes` ("Keepsakes {n}/{all}") on the
Items page when the bag holds one; the Gear page never.

**Checked 28 Nov** in scratch copies of game-v2 (with the text under texts.json "items"): both steps fail today and pass with a
reference (then thrown away).
