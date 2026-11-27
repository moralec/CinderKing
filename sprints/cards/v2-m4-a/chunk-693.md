# Step 693: gfx/fx.js part 2b: lightning (flash, and the timed flash of an overlay)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file is an ES module with
**named exports only** (no default export, no classes of our own). Only `gfx/` files, `input.js` and `audio.js` may name `Phaser`;
nobody imports it. No story word, person, item or place coordinate in code; numbers that are content come from `engine.content`.
Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/`
(`rng.js`, `clock.js`, `state.js`, `bag.js`, `cond.js`, `story.js`, `hero.js`, `effects.js`, `textfit.js`, `shop-rules.js`,
`battle-rules.js`, `tiled.js`, `content.js`, `store.js`), the base (`config.js`, `gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`,
`gfx/fx.js` part 1, `input.js`, `hook.js` part 1, `main.js` part 1, `index.html`; card V2BA), `systems/map.js`, `systems/actors.js`
(V2WA), `systems/walk.js` parts 1-2, `pages/parts.js`, `pages/hud.js` (V2WB, V2TB), `systems/runner.js`, `systems/talk.js`,
`systems/triggers.js` (V2TA, V2TB), the pages (V2PA, V2PB) and `systems/battle.js`, `systems/defeat.js` (V2XA).

**What fx.js has from part 1** (card V2BA step 488): it imports only `FADE_MS` from `../config.js`; `createFx(screen, draw, clock)`
makes one black rectangle on `'fade'` and returns `{fade, isBlack, fading}`. It draws only through `draw` (`draw.rect(layer, x, y,
w, h, colour, alpha)` gives a handle with `move(x, y)`, `show(on)`, `alpha(a)`, `destroy()`; later parts of one layer draw in front of
earlier ones) and times only with `clock` (`clock.now()`, `clock.after(ms)`: a promise resolved by the first frame at or after
`now() + ms`; `await clock.after(0)` waits one frame). No `setTimeout`, `setInterval`, `requestAnimationFrame`, Phaser tweens,
`screen.scene` or `screen.layer`; never the numbers 320 or 240 (use `screen.w`, `screen.h`).

**The overlays** (`data/overlays.json`, APPENDIX-A A8; the caller passes one entry, a *def*, or `null`):
`"storm": {"tint": "#28324a", "alpha": 0.45, "rain": {"drops": 60, "angle": 20}, "flash": {"every": [3000, 6000], "ms": 90, "sound":
"thunder"}}`, `"storm-indoor": {"tint": "#28324a", "alpha": 0.25, "flash": {"every": [4000, 8000], "ms": 90, "sound": "thunder"}}`,
`"night": {"tint": "#101a40", "alpha": 0.6}`. Every part of an overlay is drawn on the layer `'light'`.

**File.** `gfx/fx.js` only. Change nothing else.

**Do.**

Add to `gfx/fx.js` (part 2b; keep part 1 and `overlay`'s tint):

- `extras` (the fourth argument of `createFx`, optional): `random`, a function giving a number in [0, 1) (default `Math.random`;
  `main.js` passes the game's dice), and `sound(id)`, called to play a sound (may be missing).
- `flash(ms)`: a promise. Draws a white rectangle over the whole screen on `'light'` (`draw.rect('light', 0, 0, screen.w, screen.h,
  0xffffff, 1)`) at once, so it is in front of the tint; waits `ms` milliseconds by the clock (`ms` missing: 90); destroys it; then
  resolves.
- **The timed flash.** When `overlay(def)` gets a def with `flash` (`{every: [a, b], ms, sound}`), it starts a loop that runs while
  that overlay is on: wait `a + random() * (b - a)` ms (`clock.after`); if the overlay is still the same one, call
  `extras.sound(flash.sound)` (when both are there), then `await flash(flash.ms)`; repeat (the next wait starts when the flash has
  ended). The loop stops as soon as `overlay` is called again (with `null` or another def): give each overlay a number and let the
  loop check it after every wait.

**Acceptance test.** `node plans/v2-m4-a/tests/step-693.mjs` (seconds; Node, with a stand-in draw and the real clock on a hand-moved time). Syntax first: `node --check gfx/fx.js`.
