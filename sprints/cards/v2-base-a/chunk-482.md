# Step 482: gfx/screen.js part 1: boot, whole-step scaling, the eight layers

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D31). Every file is an ES
module with **named exports only** (no default export, no classes of our own). **Phaser** is the global `Phaser` (the page loads
`vendor/phaser.min.js` with a plain script tag): only `gfx/` files and `input.js` may name it, and nobody `import`s it. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Already here: `config.js`, `vendor/phaser.min.js`,
`assets/fonts/`, `core/clock.js` and the other `core/` files.

**What `gfx/screen.js` is.** The one place the game's canvas is made: a 320x240 picture shown as large as fits, in whole steps only,
with eight layers to draw on. The other drawing files (`text.js`, `draw.js`, `fx.js`) draw through the `Screen` it returns.

**File.** `gfx/screen.js` only. Change nothing else.

**Do.**

Create `gfx/screen.js` (part 1 of 2; about 160 lines in all). It imports nothing (the config is passed in). Export:

- `boot(config, onFrame)`: returns a **promise of a `Screen`**. `config` is everything `config.js` exports (`SCREEN`, `LAYERS`,
  `RENDERER`, ...); `onFrame(time, delta)` is a function to call every frame.
  - Make one `new Phaser.Game({...})`: `width: config.SCREEN.W`, `height: config.SCREEN.H`, `pixelArt: true`, `roundPixels: true`,
    `backgroundColor: '#000000'`, `parent: document.body`, `scale: {mode: Phaser.Scale.NONE}`, `banner: false`, and `type` from
    `config.RENDERER`: `'auto'` is `Phaser.AUTO`, `'canvas'` is `Phaser.CANVAS`, `'webgl'` is `Phaser.WEBGL`. Any other value: the
    promise rejects with `Error('unknown renderer: "<value>"')` and no game is made.
  - One scene, written as a plain object `{key, create, update}` (no class). In `create`, make one Phaser layer per name of
    `config.LAYERS`, in that order (`this.add.layer()`), and give each the depth of its place in the list (0, 1, 2, ...), so a later
    layer always draws in front of an earlier one. `update(time, delta)` calls `onFrame(time, delta)`.
  - **Whole-step scaling.** The canvas stays `SCREEN.W` x `SCREEN.H` pixels; it is shown at `s` times that size, where `s` is the
    largest whole number (at least 1) with `SCREEN.W * s <= window.innerWidth` and `SCREEN.H * s <= window.innerHeight`. Set the
    canvas style: `position: absolute`, `width` and `height` in px (`SCREEN.W * s`, `SCREEN.H * s`), `image-rendering: pixelated`,
    `left: floor((innerWidth - SCREEN.W * s) / 2)` px and `top: floor((innerHeight - SCREEN.H * s) / 2)` px (centred). Work it out
    again on every `resize` of the window. Examples: a 640x480 window shows 2x, 1280x960 shows 4x, 1000x700 shows 2x, 500x400 1x.
  - When the layers are made, resolve with the `Screen`, an object with:
    - `w`, `h`: `SCREEN.W` and `SCREEN.H`.
    - `scale`: the current `s` (a getter, so it is right after a resize).
    - `layer(name)`: the Phaser layer of that name; an unknown name throws `Error('unknown layer: "<name>"')`.
    - `scene`: the Phaser scene (only the `gfx/` files use it, to make Phaser objects).

Never write the numbers 320 or 240 in this file: they come from `config.SCREEN`. Part 2 adds loading pictures and the font.

**Acceptance test.** `node plans/v2-base-a/tests/step-482.mjs` (headless Chromium, about 10 s). Syntax first: `node --check gfx/screen.js`.
