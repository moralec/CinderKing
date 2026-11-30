# Card V2MP: map patches, the east gate open (steps 913-914)

The author, 30 Nov, on the east gate at the end of the Prologue: shown open once the crypt quest opens the road, the gate hidden
behind the stone ("This is approved"). The picture is hand-made (art/maps/patches/brindlemere-east-gate-open.png, 38 x 34, at map
pixel 910,158). This card adds *map patches*: small pictures drawn over a map's ground while a condition holds. Reusable for any
later change to a place (a door broken in, a bridge repaired).

| step | files | what |
|---|---|---|
| 913 | core/story.js, systems/map.js | `patchesOn(pack, mapId, state)`; `engine.map.setPatches(list)` |
| 914 | systems/walk.js | refresh shows the map's patches |

Data (Claude, after landing): `pack.patches: [{map, id, image, at, when}]` from the story emitter; the gate's `when` is the
gate's own `until`.

**Tests:** `tests/step-913.mjs`, `tests/step-914.mjs`; each FAILS on the tree and PASSES with the reference (`gate-patch.diff`).
