# Step 351: the doors on the new houses, Wick on the square

Feature: **highmarrow** (a few lines of code)

**The change.** The four doors of Highmarrow move onto the houses of the new map, and everything that stood in the old zone moves with
them, by the file's `move` table: the house 10,6 -> 16,12, Hammerfall's Smithy 6,6 -> 33,17, the Crossroads Inn 17,6 -> 29,17, the
Loremistress's Hall 20,6 -> the door of her tower, 41,15; the cells below the doors (where each room's way out lands) move with them;
Wick the Crier 18,7 -> the square, 38,19; the old start of the zone 12,8 -> 31,24; the two free slots move too.

**Files.** `js/highmarrow.js` only.

**What exists.** `js/brindlemere.js` does exactly this for the town (its `mv` with a `WeakSet`, the lists it walks, `Brindle.missing`):
read it and follow it, for map `'highmarrow'`. Names: see the overview (`Houses.doors`, `Buildings.list`, `Folk.place`, `ACTORS`,
`hook.npcs`, `START`, `G`, the room warps).

**Do.** In the SETUP of `js/highmarrow.js`, after the warps of step 350 and before the `console.error` line, ADD:

```
done = new WeakSet()
mv(o): o already in done: return; add it
       n = d.move[o.x + ',' + o.y]; n: o.x = n[0]; o.y = n[1]   else: Highmarrow.missing.push(o.x + ',' + o.y)
every warp w of m.warps whose w.to is not 'forest': mv(w)                      // the four doors
every key k of MAPS except 'highmarrow' and 'forest', every warp w of MAPS[k].warps (none: skip) with w.to === 'highmarrow':
    key = w.tx + ',' + w.ty; d.move[key]: w.tx, w.ty = d.move[key]   else: Highmarrow.missing.push('warp ' + o.name + ' ' + key)
every object of Houses.doors, Buildings.list, Object.values(Folk.place), ACTORS, hook.npcs, m.slots with map === 'highmarrow'
    (m.slots: all of them): mv(it)
START.map === 'highmarrow': mv(START)
G.map === 'highmarrow' and d.move[G.px + ',' + G.py]: G.px, G.py = that
```

**Contract.** After START: `MAPS.highmarrow` has door warps at 16,12 (`highmarrow-house`), 33,17 (`hammerfall-smithy`), 29,17
(`crossroads-inn`) and 41,15 (`quill-hall`), each cell a `D`; each room's warp out leads to the cell below its door, facing down;
`Houses.doors` holds the four new cells; Wick (`Folk.place['town-crier-wick']` and his actor) is at 38,19; `Highmarrow.missing` is empty
and nothing is printed. With the keys: from 33,18 up: into Hammerfall's Smithy; out again: back on 33,18; the same for the inn (29,18),
the tower (41,16) and the house (16,13); Wick answers A from 38,20 facing up.

**Traps.** A list may hold the same object twice (the `WeakSet` moves it once). The Thornwood warp was set in step 350: leave it. `G`
uses `px`, `py`, not `x`, `y`.

**Acceptance test.** `node plans/ck75-highmarrow-v2/tests/chunk-351.mjs` (about 4 min).
