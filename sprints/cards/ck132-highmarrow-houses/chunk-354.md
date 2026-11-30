# Step 354: Highmarrow's houses repainted

Feature: **paint** (copies)

**The change.** Highmarrow's painting and its over picture are replaced by the author's approved versions: the same town, the houses now in
the wall's limestone and grey slate.

**Files.** `assets/paint/highmarrow.png`, `assets/paint/highmarrow-over.png` (replaced by copies).

**Do.**

```
cp plans/ck132-highmarrow-houses/assets/highmarrow.png assets/paint/highmarrow.png
cp plans/ck132-highmarrow-houses/assets/highmarrow-over.png assets/paint/highmarrow-over.png
```

Nothing else. `data/paint.json` already points at these two files.

**Contract.** The files are the copies (same bytes); the picture is 1024 x 768; in Highmarrow the map is drawn from it, the tiles hidden,
the over picture above Rowan; the road up, the doors and the tower are where they were.

**Acceptance test.** `node plans/ck132-highmarrow-houses/tests/chunk-354.mjs` (about 3 min).
