# Step 763: data/shops.json: Mabel's torches and rations in packs (and the data check reads a pack)

Feature: **engine v2** (data). A data step: write exactly what is given here.

**The rule** (the author, 27 Nov): a shop never shows a price under 1 gp. Weapons cheaper than 1 gp (the club, the quarterstaff) are
simply 1 gp each, and stay plain ids. A cheap thing that is not a weapon is sold as a pack: a ware may be `{"id": ..., "pack": N}`
instead of a plain id. `core/shop-rules.js` (step 761) prices and sells these.

**Files.** `data/shops.json` and `test/data-check.mjs`. Change nothing else.

**Do.**

1. Replace the whole of `data/shops.json` with exactly this (one space indent, as the other data files):

```json
{
 "shops": 1,
 "fenn-store": {
  "keeper": "mabel-fenn",
  "wares": [
   "dagger",
   "club",
   "quarterstaff",
   "shortbow",
   "leather-armor",
   "shield",
   "rope-hempen-50-feet",
   {"id": "torch", "pack": 10},
   {"id": "rations-1-day", "pack": 2},
   "potion-of-healing"
  ]
 }
}
```

2. In `test/data-check.mjs`, the line that checks the shop's wares,

```js
for (const w of content.shops['fenn-store'].wares) check(!!content.items[w], `shop ware "${w}" not in items`);
```

   becomes (a ware may be an object now; its id is `w.id`):

```js
for (const w of content.shops['fenn-store'].wares) { const id = typeof w === 'string' ? w : w.id; check(!!content.items[id], `shop ware "${id}" not in items`); }
```

**Acceptance test.** `node plans/v2-shop-packs/tests/step-763.mjs` (seconds). It also runs `node test/data-check.mjs`.
