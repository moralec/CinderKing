# Step 691: audio.js part 2: loading the files a scene will need (ready)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file is an ES module with
**named exports only** (no default export, no classes of our own). Only `gfx/` files, `input.js` and `audio.js` may name `Phaser`;
nobody imports it. No story word, person, item or place coordinate in code; numbers that are content come from `engine.content`.
Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/`
(`rng.js`, `clock.js`, `state.js`, `bag.js`, `cond.js`, `story.js`, `hero.js`, `effects.js`, `textfit.js`, `shop-rules.js`,
`battle-rules.js`, `tiled.js`, `content.js`, `store.js`), the base (`config.js`, `gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`,
`gfx/fx.js` part 1, `input.js`, `hook.js` part 1, `main.js` part 1, `index.html`; card V2BA), `systems/map.js`, `systems/actors.js`
(V2WA), `systems/walk.js` parts 1-2, `pages/parts.js`, `pages/hud.js` (V2WB, V2TB), `systems/runner.js`, `systems/talk.js`,
`systems/triggers.js` (V2TA, V2TB), the pages (V2PA, V2PB) and `systems/battle.js`, `systems/defeat.js` (V2XA).

**What audio.js uses.** The Phaser scene of the screen, `screen.scene` (`gfx/screen.js` keeps it there): `scene.load.audio(key,
url)`, `scene.load.on(event, f)` / `off(event, f)` / `once(event, f)` (events `'loaderror'`, called with the file (it has `key`),
and `'complete'`), `scene.load.start()`; `scene.cache.audio.exists(key)`; `scene.sound.add(key, {loop, volume})`, which gives a sound
with `play()`, `stop()`, `setVolume(v)`, `destroy()` and `once('complete', f)`. Nothing else of Phaser, no `window`, no `document`:
the tests give a stand-in scene that records every call. The audio data is `data/audio.json` (APPENDIX-A A8):
`{"audio": 1, "sounds": {"thunder": "assets/sfx/thunder.ogg", "bell": ..., "door": ...}, "loops": {"rain": "assets/sfx/rain.ogg",
"birdsong": ...}}`. A sound or loop's key in Phaser is `'sfx:<id>'` (`'sfx:rain'`).

**File.** `audio.js` only. Change nothing else.

**Do.**

Add to the object `createAudio` returns (part 2; keep `sound`, `loop`, `volume`):

- `ready(ids)`: a promise. `ids` is a list of sound or loop ids (a map's or a scene's); an id that is in neither list rejects with
  `Error('unknown sound: "<id>"')`. Load, in one go, the files of those ids that are not loaded yet and have not failed before:
  for each, `scene.load.audio('sfx:<id>', <its path>)`; then listen for `'loaderror'` and, once, for `'complete'`, and call
  `scene.load.start()` once. Resolve on `'complete'` (and take the `'loaderror'` listener off). With nothing to load, resolve at once
  and do not call `start()`.
- **A missing file is silence and one log line:** for each file that fails (`'loaderror'` with its key), `console.log('no sound
  file: "<path>"')` once, remember it as failed (later `ready` calls never ask for it again, and log nothing), and still resolve.
- After loading: if the loop asked for (part 1) is not playing and its file is now loaded, start it (`{loop: true, volume}`, `play()`).
  So the storm's rain starts when its file arrives.

**Acceptance test.** `node plans/v2-m4-a/tests/step-691.mjs` (seconds; Node, with a stand-in scene whose door.ogg fails to load). Syntax first: `node --check audio.js`.
