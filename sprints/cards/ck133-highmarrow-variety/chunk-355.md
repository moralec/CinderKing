# Step 355: more variety of houses in Highmarrow

Feature: **paint** (copies)

**The change.** Highmarrow's painting and its over picture are replaced by the author's approved versions: the same town, twelve designs of
house instead of four.

**Files.** `assets/paint/highmarrow.png`, `assets/paint/highmarrow-over.png` (replaced by copies).

**Do.**

```
cp plans/ck133-highmarrow-variety/assets/highmarrow.png assets/paint/highmarrow.png
cp plans/ck133-highmarrow-variety/assets/highmarrow-over.png assets/paint/highmarrow-over.png
```

Nothing else. `data/paint.json` already points at these two files.

**Contract.** The files are the copies (same bytes); the picture is 1024 x 768; in Highmarrow the map is drawn from it, the tiles hidden,
the over picture above Rowan; the road up, the doors and the tower are where they were.

**Acceptance test.** `node plans/ck133-highmarrow-variety/tests/chunk-355.mjs` (about 3 min).
