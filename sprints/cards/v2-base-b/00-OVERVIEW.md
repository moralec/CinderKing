# Engine v2, base B: drawing, fades, input, the hook, boot, page and bundle (steps 486-494)

The author approved a rewrite of the game as a small engine of our own (CinderKing docs/design-records/engine-v2.md, 27 Nov). These
fifteen steps write its base (APPENDIX-D pages D31-D35, D37-D39): `config.js` (every tunable number), the drawing layer `gfx/screen.js`
(a 320x240 canvas in whole-step scaling, eight layers, loading pictures), `gfx/text.js` (text in the Press Start 2P bitmap font),
`gfx/draw.js` (pictures, sprites, boxes, rectangles), `gfx/fx.js` part 1 (fades), `input.js` (a stack of modes fed by keys and game
pads), `hook.js` part 1 (`window.__game` for the tests) and `main.js` part 1 (boot to an empty walking mode), plus `index.html` and the
bundle step (esbuild to `dist/game.js`). The core files of cards A and B are already here: `core/rng.js`, `core/clock.js`,
`core/state.js`, `core/bag.js`, `core/cond.js`.

**Phaser 3.90** is the drawing library: the page loads `vendor/phaser.min.js` with a plain `<script>` tag, so it is the global
`Phaser`. Only `gfx/` files and `input.js` may name it (engine rule 6); nobody `import`s it. Every file is an ES module with **named
exports only** (no default export, no classes of our own). Sizes come from `config.js`; no other file writes 320 or 240.

**How the drawing steps are tested.** Each test serves this folder, opens a page in headless Chromium and checks through the page and
its pixels. Until `main.js` exists the tests use a test page of the card, `plans/v2-base-b/assets/page.html?use=...`: it loads
Phaser, imports `config.js` and `core/clock.js`, calls `boot(config, onFrame)` from `gfx/screen.js` (its `onFrame` ticks the clock and
calls `input.poll()`), then `createText(screen)`, `createDraw(screen)`, `createFx(screen, draw, clock)`, `createInput(config)` for the
files named in `use`, and puts them on `window.__t`. Never edit `plans/`. Write only the files each step names.
