# Step 410: core/clock.js: a clock the screen ticks (makeClock)

Feature: **engine v2** (code). The game is being rewritten as a small engine (design: CinderKing docs/designs/engine-v2/). Every file
of `core/` is plain JavaScript: an ES module with **named exports only** (no default export), no classes needed, **no browser
things** (no `window`, `document`, `Phaser`), so it runs in Node. Errors are thrown as `Error` with a message naming the value.
Comments say why, briefly.

**File.** `core/clock.js` only. Create the folder if it is missing. Change nothing else.

**Do.**

Create `core/clock.js` (about 40 lines). One export:

- `makeClock(now)`: `now` a function returning milliseconds (default `() => performance.now()`). Returns `{now(), after(ms), tick()}`:
  - `now()`: calls the given `now`.
  - `after(ms)`: returns a Promise that resolves once `ms` milliseconds have passed since `after` was called, **checked only on `tick()`** (nothing uses timers: the screen calls `tick()` every frame).
  - `tick()`: resolves every waiting `after` whose time has come (in the order they are due); the others keep waiting.

**Acceptance test.** `node plans/v2-core-a/tests/step-410.mjs` (seconds). Syntax first: `node --check core/clock.js`.
