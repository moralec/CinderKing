# Step 483: gfx/screen.js part 2: loading pictures, sheets and JSON; the font at boot

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D31). Every file is an ES
module with **named exports only**. **Phaser** is the global `Phaser`; only `gfx/` files and `input.js` may name it. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Already here: `config.js`, `vendor/phaser.min.js`,
`assets/fonts/press-start-8.png` and `.json`, `gfx/screen.js` part 1, `core/`.

**File.** `gfx/screen.js` only. Keep part 1 (`boot`, scaling, the layers, `w`, `h`, `scale`, `layer`, `scene`) as it is.

**Do.**

Add to the `Screen` that `boot` resolves with (part 2 of 2):

- `loadImage(key, url)`: loads a picture as the texture `key`; returns a promise resolved when it is ready. Use the scene's loader
  at run time (`scene.load.image(key, url)`, then `scene.load.start()`, and wait for its `complete` event). If the file cannot be
  loaded (the loader's `loaderror` event for that key) the promise **rejects** with an `Error` naming `url`. If `key` is already
  loaded it resolves at once.
- `loadSheet(key, url, fw, fh)`: the same for a sprite sheet cut into frames of `fw` x `fh` pixels
  (`scene.load.spritesheet(key, url, {frameWidth: fw, frameHeight: fh})`).
- Loads asked while another load is running must still work (callers may ask for two at once with `Promise.all`): run them one
  after another (keep a queue: each load starts when the one before it has ended, failed or not).
- `has(key)`: `true` when the texture `key` exists.
- `free(key)`: removes the texture `key` (frees its memory); a key that is not loaded does nothing.
- `getJson(path)`: `fetch`es `path` and returns a promise of the parsed JSON; a missing file (response not ok) rejects with an
  `Error` naming `path`.
- **The font at boot.** Before `boot` resolves, load the bitmap font named in `config.FONT`: the picture `FONT.image` as the texture
  `FONT.key`, and the JSON `FONT.data`; then register it as a bitmap font under the same key:
  `scene.cache.bitmapFont.add(FONT.key, Phaser.GameObjects.RetroFont.Parse(scene, {...json, image: FONT.key}))`. If the font cannot
  be loaded, the boot promise rejects. Never write the font's file names in this file: they come from `config.FONT`.

**Acceptance test.** `node plans/v2-base-a/tests/step-483.mjs` (headless Chromium, seconds). Syntax first: `node --check gfx/screen.js`.
