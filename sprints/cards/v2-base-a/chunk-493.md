# Step 493: main.js part 1 and index.html: boot to an empty walking mode

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D37 and DESIGN 4.5, 7.2). Every
file is an ES module with **named exports only**. Comments say why, briefly. Already here, with their exports:

- `config.js` (`SCREEN`, `LAYERS`, `KEYS`, `PAD`, `REPEAT_MS`, `FADE_MS`, `RENDERER`, `FONT`, ...); `core/clock.js` (`makeClock()`:
  `{now(), after(ms), tick()}`).
- `gfx/screen.js`: `boot(config, onFrame)`, a promise of the `Screen`. `gfx/text.js`: `createText(screen)`. `gfx/draw.js`:
  `createDraw(screen)`. `gfx/fx.js`: `createFx(screen, draw, clock)`. `input.js`: `createInput(config)` (`push`, `pop`, `top`,
  `press`, `poll`). `hook.js`: `installHook(engine)`.

**What `main.js` is.** The coordinator: it starts everything in order and holds no rule and no drawing of its own. Part 1 boots the
base to an empty screen in the walking mode; later cards add the content, the systems, the pages and the title.

**Files.** `main.js` and `index.html` (both at the top of the folder). Change nothing else.

**Do.**

1. Create `main.js` (part 1; about 180 lines when complete). It imports only these: everything of `./config.js` as one object
   (`import * as config from './config.js'`), `makeClock` from `./core/clock.js`, `boot` from `./gfx/screen.js`, `createText` from
   `./gfx/text.js`, `createDraw` from `./gfx/draw.js`, `createFx` from `./gfx/fx.js`, `createInput` from `./input.js`,
   `installHook` from `./hook.js`. No Phaser, no `window.__game`, no screen number. Export:
   - `start()`: an async function, returns a promise of the **engine**. In this order:
     1. `clock = makeClock()`; `input = createInput(config)`.
     2. `screen = await boot(config, onFrame)`, where `onFrame` calls `clock.tick()` then `input.poll()` (every frame).
     3. `text = createText(screen)`, `draw = createDraw(screen)`, `fx = createFx(screen, draw, clock)`.
     4. `engine = {config, clock, screen, text, draw, fx, input, ready: false}`.
     5. Push the walking mode: `{name: 'walk', press() {}}` (empty for now: `systems/walk.js` will replace it).
     6. `installHook(engine)`.
     7. Wait for the next frame (`await clock.after(0)`), then set `engine.ready = true`.
     8. Return `engine`.
   - Nothing runs when the file is imported: only `start()` starts the game.
2. Create `index.html`, the page of the game during development (modules, no build): `<!doctype html>`, `<meta charset="utf-8">`,
   `<link rel="icon" href="data:,">`, the title `The Cinder King`, a style with `html, body { margin: 0; height: 100%; background:
   #000; overflow: hidden; }`; in the body first `<script src="vendor/phaser.min.js"></script>`, then one
   `<script type="module">` that imports `start` from `./main.js` and calls it, logging with `console.error` if it fails.

At a 1280x960 window, `window.__game` must then say `ready` true, `mode` `'walk'`, `idle` true, `screen` `{w: 320, h: 240, scale:
4}`, `drawn()` `[]`, with no errors on the page.

**Acceptance test.** `node plans/v2-base-a/tests/step-493.mjs` (headless Chromium, seconds). Syntax first: `node --check main.js`.
