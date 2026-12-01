# game-v2: The Cinder King's own engine

Design (approved 27 Nov 2026): ../docs/design-records/engine-v2.md and ../docs/designs/engine-v2/ (DESIGN.md; one spec page per file in
APPENDIX-D-FILES.md). Every file here is written by the local model through a card (or DeepSeek as the fallback), reviewed by DeepSeek,
checked by Claude. `core/` holds pure logic that runs in Node: no browser things, no Phaser, named exports only.

## Build a game

The engine builds with any game folder (one that holds `data/game.json`; design ../docs/designs/engine-rework/design.md, "How a game
is built"):

```
node build.mjs --content <game folder> --out <dir>    # a folder that runs from any static server: index.html, dist/game.js, vendor/, assets/, data/
node build.mjs --content <game folder> --bundle-only  # only <game folder>/dist/game.js (or --out <dir>)
npm run ship      # this folder as a game: ship/ (the Powerboat port's folder)
npm run bundle    # dist/game.js only
```

`../tools/build.mjs` is the same tool. The bundle's global name is `Game` (the page calls `Game.start()`). The engine's own pictures
(the fonts and the four HUD icons) are copied first and the game folder's `assets/` over them. The sample game:
`node build.mjs --content test/sample-game --out /tmp/sample`. During development CinderKing still runs unbundled from `index.html`.
