# M0 spike result (27 Nov 2026)

Throw-away code by DeepSeek (deepseek-v4-pro via opencode) in ~/Work/cinder-spike from SPIKE.md; checks by Claude.

| Check | Result | Evidence |
|---|---|---|
| a. The suite drives a v2 build | PASS (first cut) | tests/lib/harness.mjs serve + tests/lib/driver.mjs real keys on index.html and index-bundle.html: ready, screen 320x240 (scale 3), two ArrowUp presses moved Rowan two tiles, mode/idle/drawn() read through window.__game, no page errors. A full `ui.*` test needs T-01 (the spike has no title). |
| b. The bundle runs in Powerboat | PASS | ~/Work/powerboat-test/phase-a/run.sh with GAME = the bundle: the map at 320x240 scaled to 640x480, scripted keys move Rowan, the camera follows, he passes behind the trees (over layer); no errors in log.txt (spike1). Saves were not in the spike (Phase A proved localStorage). Frame rate on the PC (software GL) says nothing about the device. |
| c. A painted map from a Tiled file | PASS | tools/tmj.py made data/brindlemere.tmj from r04 (ground and over as whole image layers, walk tile layer, objects: 3 people, 11 doors); our own reader src/tiled.js; walking one tile a step on the walk grid. Assumed letters: . walk, T solid, W water, D door. |
| d. One script from JSON | PASS | DeepSeek's smoke (13 checks per page, rerun by Claude): Maren's two pages; Pella's greeting, three replies, the happy line, set-flag fed, the second talk reads the fed branch; the door narration; back to idle. |

Lessons for the real build: the harness's serve() returns url ending in index.html; the bitmap font and interiors were out of scope.
