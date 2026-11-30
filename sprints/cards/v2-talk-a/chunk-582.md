# Step 582: systems/runner.js part 3: a queue of scripts, and the script mode on the input stack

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

Scripts wait for each other, and while any runs the script mode is on top of the input stack (part 3; keep everything of parts 1
and 2). `input` (the third argument of `createRunner`) is the game's input (`input.js`: `push(mode)`, `pop(mode)`); it may be
left out (then nothing is pushed).

- **A queue.** `run(steps)` puts the script at the end of a queue and returns a promise for **that** script. If nothing is running
  it starts at once; otherwise it starts when every script queued before it has ended. So a script started while another runs (a
  trigger, a second key) runs after it, never in the middle of it. Each script's promise resolves when that script ends, or rejects
  with its own error; **a failed script does not stop the queue**: the next one still runs.
- **The script mode.** When running starts (the queue was empty), `input.push(mode)`; when the last queued script has ended
  (resolved or rejected), `input.pop(mode)`. Push once and pop once however many scripts ran in between.
- `running()` is `true` from the moment running starts until the last queued script has ended.

A handler must not `await` a `run` of its own (that script is queued behind the one running the handler): the walk only drains its
triggers when `running()` is false.

**Acceptance test.** `node plans/v2-talk-a/tests/step-582.mjs` (seconds; Node, with a stand-in input that records pushes and pops).
Syntax first: `node --check systems/runner.js`.
