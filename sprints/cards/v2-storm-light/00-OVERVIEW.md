# Card V2SL: storm light: a strike lights the room, brightest from the window (steps 981-982)

Design storm-light (docs/design-records/storm-light.md, approved 8 Dec: "approved"; draft docs/designs/storm-light/design.md).
Needs nothing queued before it; it touches no file of the arena cards.

**Why.** The author, after playing on the handheld (7 Dec evening; story/PLAY-NOTES-2026-12-07.md, row 22): "Thunder should light
the entire room (and more one area direct to the window!)". On the mock-up (https://claude.ai/artifact/9VUngEEtUP5KvRh3TRJskq):
"Visually both look great"; the new thunder claps liked by ear ("I like the new thunder").

| step | files | what |
|---|---|---|
| 981 | `core/content.js`, `main.js`, `hook.js` | the overlays' flash checks (old fields and strikes); `mapArea()` for createFx (the map's area on the screen); `window.__game.fx.lastStrike` |
| 982 | `gfx/fx.js` | a flash with `strikes`: one picked by weight on the looks dice; the room (or the whole screen) lit at its strength with flickers and a fade; at the window the box, a glow and a beam of rows; all made once and gone at once when the overlay changes; the thunder after `delay_ms`, kept across an overlay with a flash, dropped by one without; the next wait after the light |

**Old data.** A flash with no `strikes` runs today's code unchanged: steps 693 (v2-m4-a) and 907 (v2-window-flash) pass on the
reference. `fx.flash(ms, areas, alpha)` does not change (the arena's warning calls it).

**Data, after the card lands** (not before: today's engine would ignore `strikes` and flash with no thunder):
`assets/overlays.json` is CinderKing's `data/overlays.json` with the new `storm-indoor`, `storm` and `storm-vista` flashes (the
design's "Data"); copy it over `cinderking/data/overlays.json` once V2SL has landed. The two new claps (`thunder-near`,
`thunder-far`) are already in `cinderking/assets/sfx` and `data/audio.json` (8 Dec; tools/sfx/make_sfx_storm.py --all).

**Tests:** `tests/step-981.mjs` (the checks on the engine's sample game: 4 that load, 27 that fail naming their field; mapArea from
main.js's own text on a small room, a scrolled big map, its edge, no map; the hook's copy and null) and `tests/step-982.mjs` (on the
fakes of v2-window-flash: the pick by weight, every part's place and strength, k(t) through spans, gap, fade and end, the places
following the camera, the next wait, no `at`, no mapArea, the beam cut to the area, white and no fade by default, the overlay changing
mid-strike with the thunder dropped or kept, flash() unchanged). Each fails before its step (981: 31 failures on the base; 982: fails
on the base with step 981 applied) and passes after; the reference diffs rebuild the four files exactly.
Older tests (every landed card's step tests not superseded, then test/review): 270 pass, 9 fail on the base and on the reference,
the same 9 known failures (898, 927, 691, 699, 701, 868, 947, 763, r15).

**Checked in the browser:** the CinderKing build on the reference engine with `assets/overlays.json`, Rowan's room on the storm
night (save P-5-storm): near, middle and far strikes seen through `window.__game.fx.lastStrike`; the room lit, the window white with
its glow and the beam across the floor; 1.5 s after a strike only the room's tint is left; no errors.

**How a step is measured:** syntax first (`timeout 20 node --check <file>`), then the step's test in the build folder. Touch only
the files your step names; never edit a test.
