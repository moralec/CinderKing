# Step 580: systems/runner.js part 1: run a script, one command after another (createRunner, run, running)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` is an ES
module with **named exports only** (no default export), no `Phaser`, no `window`, no `document`, so its tests can run it in Node.
No story word, person, item or place in code. Errors are thrown as `Error` with a message naming the value. Comments say why,
briefly. Files from earlier cards are here: `core/` (cards V2CA to V2CE and V2WA), the base (`config.js`, `gfx/`, `input.js`,
`hook.js`, `main.js`; card V2BA) and `systems/map.js`, `actors.js`, `walk.js` (cards V2WA, V2WB).

**Words used here.** A **script** is a list of **steps**. A step is one command object whose **first key is its word**:
`{"say": ["Hello."], "who": "orwyn"}` is a `say`, `{"set-flag": "morning"}` a `set-flag`, `{"if": "morning", "do": [...], "else":
[...]}` an `if` (the command list: DESIGN 5.2, APPENDIX-A A4.4).

**File.** `systems/runner.js` only. Change nothing else.

**Do.**

Create `systems/runner.js` (part 1 of 3; about 120 lines in all). It runs a script, one command after another, each to its end.
It **does not know how any command is done**: it is given a table of handlers. It imports nothing. Export:

- `createRunner(handlers, cond, input)`: `handlers` is an object mapping a command word to a function `async (step) => ...`;
  `cond` is a function `(when) => boolean` (used from step 581); `input` is optional (used from step 582). Returns
  `{run, running, mode}`:
  - `mode`: the object `{name: 'script', press(action) {}, busy() { return true; }}`. `press` does nothing: a command that waits
    for a key (the talk box) pushes its own mode above this one. `busy()` is always true (while a script runs the game is not idle).
  - `run(steps)`: an async function; its promise resolves when the script has ended.
    - `steps` that is not an array: reject with `Error('not a script: <the value as JSON>')`.
    - For each step in order: its word is `Object.keys(step)[0]`; `handler = handlers[word]`; if there is no such function, reject
      with `Error('unknown command: "<word>"')` and run nothing after it. Otherwise `await handler(step)`, with the **step object
      itself**, and only then go on to the next step. What a handler returns is not used. A handler that throws (or rejects) stops the
      script: `run` rejects with that error.
    - An empty list resolves at once.
  - `running()`: `true` from the start of a `run` until it has ended (resolved or rejected), else `false`. Make sure it is
    `false` again even when the script fails.

**Acceptance test.** `node plans/v2-talk-a/tests/step-580.mjs` (seconds; Node, with handlers that record what they are asked).
Syntax first: `node --check systems/runner.js`.
