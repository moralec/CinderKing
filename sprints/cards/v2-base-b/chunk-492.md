# Step 492: hook.js part 1: window.__game (ready, idle, mode, screen, drawn)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D39 and APPENDIX-A A10). Every
file is an ES module with **named exports only**. Comments say why, briefly. Already here: `config.js`, `gfx/screen.js`,
`gfx/text.js`, `gfx/draw.js`, `gfx/fx.js`, `input.js`, `core/`.

**What `hook.js` is.** The test suite reads the game only through `window.__game`, so it never reaches inside the game. `hook.js` is
the only file that touches `window.__game`; no engine file uses it. It only **reads** the engine; it never changes it.

**File.** `hook.js` (at the top of the folder) only. Change nothing else.

**Do.**

Create `hook.js` (part 1; about 220 lines when all of A10 is in). It imports nothing (everything comes through the engine) and does
not use Phaser. Export:

- `installHook(engine)`: sets `window.__game` to a new object; returns nothing. `engine` is the object `main.js` builds; the hook
  uses only `engine.ready` (a boolean), `engine.screen` (`w`, `h`, `scale`), `engine.text.drawn()`, `engine.draw.drawn()`,
  `engine.fx.fading()` and `engine.input.top()` (the top mode or `null`; a mode may have a `busy()` function).

`window.__game` has exactly these five members in part 1. The first four are **getters** (read from the engine each time, never
copied once; with no setter, so a test cannot change the engine through them), written in an object literal (`get ready() {...}`):

- `ready`: `engine.ready === true` (true once the first screen is drawn).
- `idle`: `true` when the game waits for a key and nothing is moving: `ready` is true, no fade runs (`engine.fx.fading()` false),
  and the top mode is not busy (it has no `busy` function, or `busy()` returns false).
- `mode`: the top mode's `name` (`'walk'`, `'page:items'`, ...), or `null` when no mode is pushed.
- `screen`: a new object `{w, h, scale}` from `engine.screen` (so changing it changes nothing in the game).
- `drawn()` (a function): every text on the screen now (`engine.text.drawn()`), then every picture part (`engine.draw.drawn()`),
  in one new list of copies (so changing it changes nothing in the game).

**Acceptance test.** `node plans/v2-base-b/tests/step-492.mjs` (Node, seconds, with a pretend `window` and engine). Syntax first:
`node --check hook.js`.
