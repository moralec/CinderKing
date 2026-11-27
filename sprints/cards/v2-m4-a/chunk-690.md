# Step 690: audio.js part 1: sounds, loops and the volume (createAudio, sound, loop, volume)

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

**File.** `audio.js` (at the top of the folder) only. Change nothing else.

**Do.**

Create `audio.js` (part 1 of 2; about 90 lines in all; page D36). It imports nothing. Export:

- `createAudio(screen, audioData)`: returns `{sound, loop, volume}` (part 2 adds `ready`). Creating it loads and plays nothing.
- `sound(id)`: plays a sound once. `id` must be a key of `audioData.sounds`, else throw `Error('unknown sound: "<id>"')` (a loop's
  id is not a sound). If its file is loaded (`scene.cache.audio.exists('sfx:<id>')`): `s = scene.sound.add('sfx:<id>', {volume})`
  with the volume now, `s.once('complete', () => s.destroy())`, `s.play()`. If the file is not loaded: nothing (silence, no error).
- `loop(id)`: `loop(null)` stops the loop playing (`stop()` then `destroy()`) and forgets it; with none, nothing. Otherwise `id` must
  be a key of `audioData.loops`, else throw `Error('unknown loop: "<id>"')`. The loop already asked for (the same id): nothing. Any
  other: the old loop is stopped and destroyed first; then the new id is remembered as the loop, and if its file is loaded it is
  added with `{loop: true, volume}` and played. (A loop whose file is not loaded yet is remembered silently; part 2 starts it when
  its file arrives.)
- `volume(v)`: `v` a number from 0 to 1, else throw `Error('bad volume: <v>')`. Kept for every later sound and loop (it starts at
  1), and set on the loop playing now (`setVolume(v)`).

**Acceptance test.** `node plans/v2-m4-a/tests/step-690.mjs` (seconds; Node, with a stand-in scene that records every call). Syntax first: `node --check audio.js`.
