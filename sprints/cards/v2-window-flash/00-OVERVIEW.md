# Card V2WF: the storm's flash only at the windows (step 907)

The author, 30 Nov, playing the storm night in Rowan's house: "Game still has the old full screen flashing lights instead of only the
window". The script (PROLOGUE-SCRIPT.md): "Inside, the storm night: rain on the roof, a flash at the window now and then." Today
`gfx/fx.js` `flash(ms)` always lights the whole screen.

| step | file | what |
|---|---|---|
| 907 | `gfx/fx.js` | `flash(ms, areas, alpha)`: white only over the given screen boxes; the overlay's flash loop asks `extras.flashAreas(def.flash)` when `def.flash.at` is set |

**Why fx.js asks a function and knows no maps.** fx.js draws on the screen and knows nothing of maps or the camera (it must stay so:
gfx/ imports no system). main.js (Claude's) gives `createFx` one more extra, `flashAreas(flash)`, which turns the current map's spots
named `flash.at` (the window) into screen boxes through the camera, `flash.size` cells tall. It is asked at every flash, so a moving
camera is followed.

**After landing (Claude):** main.js `flashAreas`; `data/overlays.json` storm-indoor `flash.at: "window"`, `size: [1, 2]`, `alpha`;
a `window` spot in Rowan's house (art/machine/rooms/rowan-house.json, data/maps/rowan-house.tmj; the window is at 7,0..1).

**Test:** `tests/step-907.mjs` (Node, the m4 fakes and the hand clock). FAILS on the current tree (the loop never asks; the whole screen
flashes) and PASSES with the reference (`fx.js.diff`). Steps 692 and 693 (the overlay and the flash) still pass with it.
