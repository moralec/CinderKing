# Step 302: which exit is closed on a tile?

Feature: **world** (one file)

**The change.** `Closed.at(map, x, y)` says whether the tile is a closed exit, and with which line.

**Files.** `js/closed.js`.

**Provides (exact names).** `Closed.at(map, x, y)`, beside `Closed.reached(flag)` (step 301, unchanged).

**Do.** Add to the object `Closed`:

```
  at(map, x, y) {
    for (const e of DB.world.closed || []) {
      if (Closed.reached(e.until) || mapOf(e.zone) !== map) continue          // open already, or another map
      for (const side of Object.keys(e.exits || {})) {
        const x0 = MAPS[map] && MAPS[map].exits && MAPS[map].exits[side]
        if (x0 && x0.x === x && x0.y === y) return { zone: e.zone, side, says: e.exits[side] }
      }
    }
    return null
  }
```

Read `MAPS[map].exits` **when `at` is called**, never copy it at load: `js/brindlemere.js` replaces the town's exits in its SETUP.

**Contract.** A new game: `Closed.at('town', 47, 11)` is `{ zone: 'brindlemere', side: 'east', says: 'The Thornwood is dark under its
old trees. Orwyn wants you home by dusk.' }`, and so for north, south and west with their lines; a tile that is no exit, another map
(`'forest'`), the house's door: null. After Elder Maren gives her quest: null on every exit.

**Acceptance test.** `node plans/ck71a-prologue-exits/tests/chunk-302.mjs` (about 3 min).
