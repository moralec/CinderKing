# Step 340: the Hollow Crypt's floor 1, its stair up and the way in

Feature: **crypt** (a data file to copy; a new file)

**The change** (the author, 25 Nov: "could be wired in right away; the layout will stay as is"). The crypt becomes the 24 x 16 floor of
its painting: walls, coffins, pillars and the throne solid, the rubble room where the dead attack, the halls open. The way out is the
stair up in the back wall (11,2 and 12,2), back to Thornwood below the gate (27,14), as before. Every way in (the gate in Thornwood)
lands at the foot of the stair, 11,3, facing down into the hall; a defeat inside the crypt wakes Rowan there too (its `spawn`).

**Files.** `data/crypt.json` (a copy); `js/crypt.js` (new); `index.html` (its tag just before `js/title.js`, after `js/brindlemere.js`).

**What exists.** `js/brindlemere.js` does the same for the town: read it first and follow it. `SETUP` (functions run once at boot, in
order, after `DB.world` is loaded: push yours from this file at load time and it runs after every other); `BootScene.prototype.preload`;
`MAPS` (every map: `rows`, `legend`, `warps`, `spawn`).

**Do.**
1. Copy: `cp plans/ck74-crypt-floor1/assets/crypt.json data/crypt.json`
2. `js/crypt.js`:

```
const Crypt = { data: null, missing: [] }
wrap BootScene.prototype preload: old.call(this); this.load.json('crypt', 'data/crypt.json');
      once 'filecomplete-json-crypt': Crypt.data = data
SETUP.push(function crypt() {
  d = Crypt.data; none: return
  m = MAPS.crypt
  m.rows = d.rows.slice()
  m.legend = { ...m.legend, ...d.legend }            // a new object: the old room's letters stay, T and G are added
  m.warps = d.warps.map(w => ({ ...w }))
  m.spawn = { x: d.arrive.x, y: d.arrive.y }
  every map o of MAPS, every warp w of o.warps (none: skip) with w.to === 'crypt':
      w.tx = d.arrive.x; w.ty = d.arrive.y; w.facing = d.arrive.facing
  Crypt.missing.length: console.error('crypt: no new place for ' + Crypt.missing.join(' '))     // stays the LAST line of the SETUP
})
```

3. `index.html`: `<script src="js/crypt.js"></script>` on its own line just before `<script src="js/title.js"></script>`.

**Contract.** After START: `MAPS.crypt` is 24 x 16 and its rows are the file's; its legend has `T` (solid) and `G` (grass: 1); its spawn is
11,3; its warps are the file's two; the crypt gate of Thornwood leads to crypt 11,3 facing down. With the keys: the gate opened with the
Crypt Key, up through it, Rowan stands at crypt 11,3; three steps left stop at 9,3 (the coffins); up onto 11,2 or 12,2: Thornwood 27,14;
eight steps down from 11,3: the lower hall, 11,11.

**Traps.** `js/realm.js` sets `MAPS.crypt.spawn` in its own SETUP: yours runs later (the tag is near the end), so set it there, not at
load time. Warps of other maps use `tx`, `ty`, not `x`, `y`. Do not touch `js/world.js` or `CRYPT_LEGEND` itself.

**Acceptance test.** `node plans/ck74-crypt-floor1/tests/chunk-340.mjs` (about 4 min).
