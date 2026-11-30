# Step 490: input.js part 2: keys, and a held arrow repeats

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D35 and DESIGN 4.4). Every
file is an ES module with **named exports only**. Comments say why, briefly. Already here: `config.js`, `gfx/`, `core/`,
`input.js` part 1 (`createInput(config)` with `push`, `pop`, `top`, `press`, `poll`).

**File.** `input.js` only. Keep part 1 as it is (and `createInput` must still work in Node, where there is no `window`).

**Do.**

Keys feed `press` (part 2 of 3):

- In `createInput`, when `window` exists (`typeof window !== 'undefined'`), listen to `keydown` and `keyup` on `window`. The action
  of a key is `config.KEYS[event.code]` (arrows, Z/Space = `a`, X/Escape = `b`, Enter = `start`). A key not in `config.KEYS` is
  ignored (not even `preventDefault`). For the game's keys call `event.preventDefault()` on both events. Never write key names in
  this file: they come from `config.KEYS`.
- On `keydown` of a game key (ignore events with `event.repeat` true, the browser's own repeat): call `press(action)` at once.
- `a`, `b` and `start` never repeat: holding one gives one press.
- **A held direction repeats.** The direction last pressed is "held" until its key goes up. `poll()` (called every frame) presses
  the held direction again each time `config.REPEAT_MS` has gone by: the first repeat `REPEAT_MS` after the key went down, then
  every `REPEAT_MS` (measure with `performance.now()`). Holding an arrow for 525 ms gives about 4 presses. When a second arrow goes
  down while the first is still held, only the second repeats. When the held key goes up, nothing more comes.

**Acceptance test.** `node plans/v2-base-a/tests/step-490.mjs` (headless Chromium, about 10 s). Syntax first: `node --check input.js`.
