# Step 311: stairs down to the cellar, inside the Brass Kettle

Feature: **kettle** (a data edit, then a few lines of code)

**The change** (the author, 24 Nov). The Brass Kettle gets stairs in its floor at 14,7, in the bottom right corner of the room. Walking
onto them takes Rowan down into the Kettle's cellar. Only the town's own data file can say this (the Kettle's room is shared with the
other inns of the game, so `data/rooms.json` does not change): `data/brindlemere.json` gets a `rooms` entry, and `js/brindlemere.js`
reads it.

**Files.** `data/brindlemere.json`, `js/brindlemere.js`.

**Do.**
1. `data/brindlemere.json`: add a last key `"rooms"` after `"move"` (mind the comma after the `}` of `"move"`):

```json
 "rooms": {
  "brass-kettle": {
   "legend": {"v": {"g": 109, "top": "d:39"}},
   "set": [[14, 7, "v"]],
   "warps": [{"x": 14, "y": 7, "to": "kettle-cellar", "tx": 7, "ty": 7, "facing": "up"}]
  }
 }
```

   `legend` adds the tile `v` (the Kettle's floor, 109, with the stairs, frame 39 of the dungeon sheet, drawn over it); `set` puts it at
   14,7; `warps` makes it lead down to the cellar. Nothing else in the file changes.
2. `js/brindlemere.js`: inside `SETUP.push(function brindlemere() { ... })`, just BEFORE the lines that report `Brindle.missing`
   (`if (Brindle.missing.length) { console.error(...) }`), add:

```
for every room name of d.rooms (none: skip):
  r = d.rooms[room]; m = MAPS[room]
  m missing: Brindle.missing.push('room ' + room); next room
  Object.assign(m.legend, r.legend || {})
  every [x, y, ch] of r.set || []: m.rows[y] = m.rows[y].slice(0, x) + ch + m.rows[y].slice(x + 1)
  m.warps = m.warps.concat((r.warps || []).map(w => ({ ...w })))
```

**Contract.** In the Brass Kettle the tile 14,7 shows the stairs (`dun` frame 39) and is walkable; from the door (a new arrival at 7,7),
seven steps right lead onto it and into the cellar at kettle-cellar 7,7. The rest of the Kettle is unchanged (16 x 9, its door out at
7,8). Nothing else of the town moves.

**Traps.** `js/rooms.js` makes each room's `rows` and `legend` before this SETUP runs (it is pushed earlier); change them here, after it,
not in `data/rooms.json`. Copy each warp (`{ ...w }`): the data must stay as loaded.

**Acceptance test.** `node plans/ck122-kettle-cellar/tests/chunk-311.mjs` (about 3 min).
