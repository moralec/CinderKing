# Card V2VS: the vistas (step 911)

The author, 30 Nov: "a full screen image like the ones on the chapter ... to mark that an important section is starting"; "I would
just not use text at all. Maybe an image with a ken burns effect. Like imagine the crypt from the distance, with rain and storm
lights"; on the moving mock-up (https://claude.ai/artifact/XpdrZmgk47tz3dME1fnCzq): "This is awesome and approved".

| step | file | what |
|---|---|---|
| 911 | `systems/vista.js` (new) | `createVista(engine)` -> `{play(id), active()}`: a picture wider than the screen on 'over', panned eased from `from` to `to`, its sounds at their times, fades in and out, A skips; no words, the HUD hidden |

The picture sits on 'over', under 'light', so the scene's overlay (the storm's rain and flashes) falls over it, as in the mock-up
(`assets/vista-game.png` is the reference drawn in the real game). Data: `content.vistas` (assets/vistas.json).

**After landing (Claude):** main.js makes `engine.vista = createVista(engine)` and the scene step `{"vista": id}` calls
`engine.vista.play(id)`; data/vistas.json and assets/vistas/storm-crypt.png go in; the night scene plays it after Orwyn sends Rowan home
(the storm overlay without its tint while it shows).

**Test:** `tests/step-911.mjs` (the real game, headless). It FAILS on the current tree and PASSES with the reference (`vista.js.ref`).
