# Step 692: gfx/fx.js part 2a: the light over the map (overlay: the tint)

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

Add to `gfx/fx.js` (part 2a; keep `fade`, `isBlack`, `fading` as they are):

- `createFx(screen, draw, clock, extras)` takes an optional fourth argument `extras` (`{random, sound}`, used from step 693); the
  returned object gains `overlay`.
- `overlay(def)`: returns nothing. First it removes everything the last overlay drew (destroy its handles; keep them in one list).
  Then:
  - `def` `null`: nothing more (no light).
  - `def` not an object (an id string, a number, `undefined`): throw `Error('bad overlay: <def as JSON>')`.
  - `def.tint` set: one rectangle over the whole screen, `draw.rect('light', 0, 0, screen.w, screen.h, <tint as a number>,
    def.alpha)` (the tint is `'#rrggbb'`: `parseInt(tint.slice(1), 16)`; `alpha` missing is 1). No `tint`: no rectangle.
- A new overlay always replaces the old one. The walk calls `overlay` on every refresh; the `overlay` command of a script too.

**Acceptance test.** `node plans/v2-m4-a/tests/step-692.mjs` (seconds; Node, with a stand-in draw and the real clock on a hand-moved time). Syntax first: `node --check gfx/fx.js`.
