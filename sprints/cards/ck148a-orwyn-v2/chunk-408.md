# Step 408: data/sprites.json: a picture for the moonpetal draught

Feature: **story** (data)

**The change.** Step 373 added a new item, the moonpetal draught (Orwyn's potion, `moonpetal-draught`). Every thing a quest gives has a
picture (the game's check `data.sprites.questitems`); this one has none yet.

**File.** `data/sprites.json` only.

**Do.** In `data/sprites.json`, in the `"items"` block, **just after** the line that starts `"healing-draught":`, add this line (keep the
comma style of the lines around it):

```
"moonpetal-draught": ["Potion", 38],
```

**Contract.** `data/sprites.json` is valid JSON; `items["moonpetal-draught"]` is `["Potion", 38]`; the game's check
`data.sprites.questitems` passes (every quest thing has a picture).

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-408.mjs` (2 to 4 min). JSON first:
`python3 -c "import json; json.load(open('data/sprites.json'))"`.
