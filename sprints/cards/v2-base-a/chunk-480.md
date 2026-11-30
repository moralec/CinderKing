# Step 480: config.js: every tunable number of the engine

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D38). Every file is an ES
module with **named exports only** (no default export). Comments say why, briefly. Already here: `core/rng.js`, `core/clock.js`,
`core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `config.js` (at the top of the folder, next to `core/`) only. Change nothing else.

**Do.**

Create `config.js` (about 40 lines). It holds every tunable number of the engine that is not story content, and nothing else: no
imports, no functions, no Phaser, no `window`. Every object is frozen with `Object.freeze` (nested objects too), so no file can
change it. Export exactly these names, with these values:

- `SCREEN`: `{W: 320, H: 240}`: the size of the game's picture in pixels.
- `TILE`: `16`: one map cell in pixels.
- `LAYERS`: `['ground', 'actors', 'over', 'light', 'hud', 'box', 'page', 'fade']`: the drawing layers, back to front.
- `WALK_MS`: `180` (one step on the map), `REPEAT_MS`: `150` (a held arrow repeats this often), `FADE_MS`: `300` (a fade when no
  time is given), `HINT_MS`: `2500` (how long a hint stays).
- `KEYS`: keyboard `code` to action: `ArrowUp: 'up'`, `ArrowDown: 'down'`, `ArrowLeft: 'left'`, `ArrowRight: 'right'`,
  `KeyZ: 'a'`, `Space: 'a'`, `KeyX: 'b'`, `Escape: 'b'`, `Enter: 'start'` (these nine, nothing else).
- `PAD`: `{buttons: {0: 'a', 1: 'b', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right'}, stick: 0.5}`: a game pad's
  button numbers (the browser's standard mapping) to actions, and how far the stick must be pushed to count.
- `RENDERER`: `'auto'` (the screen may also be told `'canvas'` or `'webgl'`).
- `FONT`: `{key: 'font', image: 'assets/fonts/press-start-8.png', data: 'assets/fonts/press-start-8.json', size: 8, line: 10}`:
  the bitmap font's picture and data, each letter 8 px wide and tall, rows of text 10 px apart.

**Acceptance test.** `node plans/v2-base-a/tests/step-480.mjs` (seconds). Syntax first: `node --check config.js`.
