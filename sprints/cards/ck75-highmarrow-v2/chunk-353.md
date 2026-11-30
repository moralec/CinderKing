# Step 353: Highmarrow drawn from its painting

Feature: **paint** (copies and a data edit)

**The change.** Highmarrow is drawn from its painting (made by the map machine, approved by the author) and its over picture (the roofs,
the tower tops and the tree tops Rowan walks behind).

**Files.** `assets/paint/highmarrow.png`, `assets/paint/highmarrow-over.png` (copies); `data/paint.json` (one entry added).

**Do.**

```
cp plans/ck75-highmarrow-v2/assets/highmarrow.png assets/paint/highmarrow.png
cp plans/ck75-highmarrow-v2/assets/highmarrow-over.png assets/paint/highmarrow-over.png
```

In `data/paint.json`, add to `maps` (keep `town` and `crypt` as they are):
`"highmarrow": { "image": "assets/paint/highmarrow.png", "over": "assets/paint/highmarrow-over.png" }`

**Contract.** The files are the copies (same bytes); the picture is 1024 x 768 (64 x 48 tiles of 16 px); in Highmarrow the map is drawn
from it, the tiles hidden, the over picture above Rowan; the town and the crypt are still drawn from theirs.

**Acceptance test.** `node plans/ck75-highmarrow-v2/tests/chunk-353.mjs` (about 3 min).
