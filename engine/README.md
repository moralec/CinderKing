# engine: The Cinder King's own engine

Design (approved 27 Nov 2026): ../docs/design-records/engine-v2.md and ../docs/designs/engine-v2/ (DESIGN.md; one spec page per file in
APPENDIX-D-FILES.md). Every file here is written by the local model through a card (or DeepSeek as the fallback), reviewed by DeepSeek,
checked by Claude. `core/` holds pure logic that runs in Node: no browser things, no Phaser, named exports only.

## Build a game

The engine builds with any game folder (one that holds `data/game.json`; design ../docs/designs/engine-rework/design.md, "How a game
is built"):

```
node build.mjs --content <game folder> --out <dir>    # a folder that runs from any static server: index.html, dist/game.js, vendor/, assets/, data/
node build.mjs --content <game folder> --bundle-only  # only <game folder>/dist/game.js (or --out <dir>)
npm run bundle    # dist/game.js only (here, in this folder)
(cd ../cinderking && npm run ship)   # CinderKing built into ship/ here (the Powerboat port's folder)
```

`../tools/build.mjs` is the same tool. The bundle's global name is `Game` (the page calls `Game.start()`). The engine's own pictures
(the fonts and the four HUD icons) are copied first and the game folder's `assets/` over them. The sample game:
`node build.mjs --content test/sample-game --out /tmp/sample`.

This folder holds no game (design ../docs/designs/game-folder/DESIGN.md, step R1): CinderKing's data and pictures are in
`../cinderking/`. The sample game in `test/sample-game/` is the engine's test fixture, kept inside the engine as Solarus keeps
`tests/testing_quest` (step R1b, 2 Dec, when this folder got its name: docs/WHERE.md). During development the suite serves this folder with a game folder laid over it (`node ../tests/run.mjs --v2
--content ../cinderking`): `/data/` from the game, `/assets/` from the game then the engine's own pictures (`engine-assets.mjs`), the
rest from here. The review tests and the cards' step tests run in a laid-out copy (the engine with the game's `data/` and
`assets/` copied over it), as `../sprints/v2pipe.sh` makes. `node test/data-check.mjs --content <game folder>` checks a game folder.
