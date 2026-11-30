# Step 312: no cellar door in the town; the way out of the cellar is the Kettle's stairs

Feature: **kettle** (a data edit, then two lines of code)

**The change** (the author, 25 Nov: "the entrance to the cellar is still behind Pella"). The town loses its cellar door (town 30,17,
which the picture of Brindlemere V2.0 does not draw): stepping there is plain ground. The cellar's door becomes the Kettle's stairs, so
leaving the cellar by its way out (kettle-cellar 7,8) brings Rowan back up the stairs into the Brass Kettle at 14,6. The move table says
it: a move value may have a third member, the map the thing moves to (`[x, y, map]`).

**Files.** `data/brindlemere.json`, `js/brindlemere.js`.

**Do.**
1. `data/brindlemere.json`, `"warps"` (the town's doors and roads): delete the one entry whose `"to"` is `"kettle-cellar"` (at
   `"x": 30, "y": 17`), and the comma before it. The other six stay as they are.
2. `data/brindlemere.json`, `"move"`: two values get the Kettle as a third member:
   - `"25,4": [30, 17]` becomes `"25,4": [14, 7, "brass-kettle"]` (the cellar's door: now the stairs)
   - `"25,5": [30, 18]` becomes `"25,5": [14, 6, "brass-kettle"]` (where the cellar's way out lands: above the stairs)

   Nothing else in the file changes; `"rooms"` (step 311) stays.
3. `js/brindlemere.js`, two added lines, nothing removed:
   - in `mv(o)`, after `o.x = n[0];` and `o.y = n[1];`: `if (n[2]) o.map = n[2];`
   - where the warps of the other maps into the town are moved, after `w.tx = d.move[key][0];` and `w.ty = d.move[key][1];`:
     `if (d.move[key][2]) w.to = d.move[key][2];`

**Contract.** In a new game: up from town 30,18 the hero steps onto 30,17 and stays in the town; `window.__game.doors` has no door on
town 30,17, and has the cellar's door on brass-kettle 14,7; down from kettle-cellar 7,7 onto its way out (7,8) the hero comes up into
the Brass Kettle at 14,6; `Brindle.missing` stays empty. The Rats in the Kettle can be played with the keys from start to end: Pella at
the bar, the stairs down, the rat, the way back up, Pella again.

**Traps.** The cellar's way out is a warp of ANOTHER map into the town (`MAPS['kettle-cellar'].warps`, made by `js/houses.js` with
`to: 'town', tx: 25, ty: 5`): it needs the second added line, or it still lands in the town. The cellar's door in `Houses.doors` and
in `Buildings.list` is moved by `mv`: it needs the first. Keep the `done` set: an object is moved once.

**Acceptance test.** `node plans/ck122-kettle-cellar/tests/chunk-312.mjs` (about 5 min).
