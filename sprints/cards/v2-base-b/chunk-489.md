# Step 489: input.js part 1: the stack of modes

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D35 and DESIGN 4.4). Every
file is an ES module with **named exports only**. Errors are thrown as `Error` with a message naming the value. Comments say why,
briefly. Already here: `config.js` (`KEYS`, `PAD`, `REPEAT_MS`, ...), `gfx/`, `core/`.

**What `input.js` is.** The game has seven actions: `up`, `down`, `left`, `right`, `a`, `b`, `start`. Whatever has the screen
(walking, a script, a page, a battle, the title) is a **mode** `{name, press(action)}`; the modes are a stack and **only the top
mode gets a press**. Keys and game pads (parts 2 and 3) turn into presses.

**File.** `input.js` (at the top of the folder, next to `config.js`) only. Change nothing else.

**Do.**

Create `input.js` (part 1 of 3; about 170 lines in all). It imports nothing (the config is passed in). It must work in Node with no
`window` (part 1 does not touch `window` at all). Export:

- `createInput(config)`: returns `{push, pop, top, press, poll}`.
- `push(mode)`: puts `mode` on top. A mode needs a string `name` and a function `press`; otherwise throw an `Error` (naming the
  mode's name when it has one, or saying "mode" when it has none).
- `pop(mode)`: takes `mode` off the top. If `mode` is not the top mode, throw `Error('not the top mode: "<name>"')` (the name of the
  `mode` given) and change nothing.
- `top()`: the top mode, or `null` when the stack is empty.
- `press(action)`: hands `action` to the top mode's `press`; with no mode, nothing happens. An action that is not one of the seven
  throws `Error('unknown action: "<action>"')`. A mode may push another mode from inside its `press`; the next press goes to the new
  top.
- `poll()`: called every frame by the screen; in part 1 it does nothing.

**Acceptance test.** `node plans/v2-base-b/tests/step-489.mjs` (seconds). Syntax first: `node --check input.js`.
