# Step 350: Highmarrow on its 64 x 48 map, the road up from Thornwood and back down

Feature: **highmarrow** (a data file to copy; a new file)

**The change** (the author, 25 Nov: "Yes let's go with this"). Highmarrow becomes the 64 x 48 map of its painting: the rock and the
walls solid, the lanes, the square and the road open. The only road is the one from the south: up from Thornwood, Rowan arrives at the
foot of the road, 31,46, facing up; the two cells at the bottom edge (31,47 and 32,47) lead back down to Thornwood, where they led
before. A defeat or a set-up travel into Highmarrow puts him at 31,24, inside the gate (its `spawn`).

**Files.** `data/highmarrow.json` (a copy); `js/highmarrow.js` (new); `index.html` (its tag just before `js/title.js`, after `js/crypt.js`).

**What exists.** `js/crypt.js` does the same for the crypt: read it first and follow it. `SETUP` (functions run once at boot, in order,
after `DB.world` is loaded: push yours from this file at load time and it runs after every other); `BootScene.prototype.preload`;
`MAPS` (every map: `rows`, `legend`, `warps`, `exits`, `spawn`).

**Do.**
1. Copy: `cp plans/ck75-highmarrow-v2/assets/highmarrow.json data/highmarrow.json`
2. `js/highmarrow.js`:

```
const Highmarrow = { data: null, missing: [] }
wrap BootScene.prototype preload: old.call(this); this.load.json('highmarrow', 'data/highmarrow.json');
      once 'filecomplete-json-highmarrow': Highmarrow.data = data
SETUP.push(function highmarrow() {
  d = Highmarrow.data; none: return
  m = MAPS.highmarrow
  down = m.warps.find(w => w.to === 'forest')                  // the old road south: where it leads in Thornwood (to, tx, ty, facing)
  m.rows = d.rows.slice()
  m.legend = { ...d.legend }                                   // a new object: the new map's own three letters
  m.exits = { ...d.exits }
  m.spawn = { x: d.spawn.x, y: d.spawn.y }
  m.warps = m.warps.filter(w => !['hollowhorn-hills', 'gallows-heath', 'larkspur-fields', 'forest'].includes(w.to))   // the doors stay
  for each cell c of d.south: m.warps.push({ x: c.x, y: c.y, to: down.to, tx: down.tx, ty: down.ty, facing: down.facing })
  for each zone z of ['hollowhorn-hills', 'larkspur-fields', 'gallows-heath']:            // their roads to Highmarrow are gone
      o = MAPS[mapOf(z)]; o.warps = o.warps.filter(w => w.to !== 'highmarrow')
  MAPS.forest.warps (the map under the key 'forest'), every warp w with w.to === 'highmarrow':
      w.tx = d.arrive.x; w.ty = d.arrive.y; w.facing = d.arrive.facing
  Highmarrow.missing.length: console.error('highmarrow: no new place for ' + Highmarrow.missing.join(' '))   // stays the LAST line
})
```

3. `index.html`: `<script src="js/highmarrow.js"></script>` on its own line just before `<script src="js/title.js"></script>`.

**Contract.** After START: `MAPS.highmarrow` is 64 x 48 and its rows are the file's; its legend is the file's three letters; its spawn is
31,24; its exits are the file's (north, east, west null); it has two warps to Thornwood (31,47 and 32,47, to forest 8,1 facing down) and
none to Hollowhorn Hills, Gallows Heath or Larkspur Fields; Thornwood's road north (forest 8,0) leads to highmarrow 31,46 facing up; no warp of hollowhorn-hills, larkspur-fields or gallows-heath
leads to `highmarrow` (step 352 gives those cells a line). With
the keys: from forest 8,1 one step up: highmarrow 31,46; up the road to the gate, through it, into the town (31,24); back down the road
and one step down from 31,46: forest 8,1.

**Traps.** `js/exits.js` built the road warps in its own SETUP: yours runs later (the tag is near the end), so replace them there, not at
load time. Warps of other maps use `tx`, `ty`, not `x`, `y`. The doors' warps (to the four rooms) must stay in `m.warps` (step 351 moves
them). Do not touch `js/realm.js`, `js/exits.js` or `data/world.json`.

**Acceptance test.** `node plans/ck75-highmarrow-v2/tests/chunk-350.mjs` (about 4 min).
