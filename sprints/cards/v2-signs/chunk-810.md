# Step 810: data: the two signs' spots on the Brindlemere map (crossroads-sign 36,31; notice-sign 55,19)

Feature: **engine v2** (data). The game's own engine (design: CinderKing docs/designs/engine-v2/). This step changes **only JSON
data** of the build folder; no code. A spot is a named cell of a map that the story pack places things on (`"at": "brindlemere#<spot>"`).
The two signs painted on Brindlemere (`plans/v2-signs/assets/the-two-signs.png`: the signpost at the crossroads, the notice board by
Fenn's store) need a spot each.

**The file** `data/maps/brindlemere.tmj` is a Tiled map, one line of JSON. Its layer named `"places"` (`"type": "objectgroup"`) holds
the objects: doors, exits, a block, zones and spots. A spot is a point object, e.g. `{"name": "maren-door", "type": "spot", "x": 112,
"y": 288, "point": true, "id": 19}`: `x` and `y` are pixels, the cell times 16. The map's top level has `"nextobjectid"`, the id the
next new object gets.

**File.** `data/maps/brindlemere.tmj` only. Keep every other object, layer and key exactly as it is; keep it valid JSON (it may stay on
one line).

**Do.**

1. Append two objects to the `objects` of the `"places"` layer (they are also in `plans/v2-signs/assets/spots-810.json`):
   - `{"name": "crossroads-sign", "type": "spot", "x": 576, "y": 496, "point": true, "id": <nextobjectid>}` (cell 36, 31);
   - `{"name": "notice-sign", "type": "spot", "x": 880, "y": 304, "point": true, "id": <nextobjectid + 1>}` (cell 55, 19).
2. Raise the top-level `"nextobjectid"` by 2.

The two cells are the signs' posts and are solid on the walk layer; leave the walk layer as it is (Rowan reads a sign from the cell
next to it).

**Acceptance test.** `node plans/v2-signs/tests/step-810.mjs` (seconds; the map parsed by `core/tiled.js`; it also runs
`node test/data-check.mjs`).
