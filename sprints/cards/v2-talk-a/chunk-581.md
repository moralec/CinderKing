# Step 581: systems/runner.js part 2: if, run and choice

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

The runner does three commands itself (part 2; keep everything of part 1). Before looking up a handler, check the word:

- **`if`**: `{"if": <when>, "do": [...], "else": [...]}`. If `cond(step.if)` is true, run `step.do` (or nothing when it is
  missing), else `step.else` (or nothing). The branch runs **in place**: its commands run one after another, then the script goes
  on with the step after the `if`. Branches may hold more `if`, `run` and `choice` steps.
- **`run`**: `{"run": "<scene id>"}`. `script = await handlers.scene(step.run)` (the handler table has a function `scene(id)`
  that returns the scene's list of steps, or throws for an id it does not know); run that script in place, then go on. There is no
  command word `scene`: a step `{"scene": ...}` is an unknown command.
- **`choice`**: `{"choice": [{"say": "Eat", "when": ..., "do": [...]}, ...], "ask": ...}`. The replies shown are those of
  `step.choice` whose `when` is missing or for which `cond(reply.when)` is true, in their order (the reply objects themselves,
  not copies). `i = await handlers.choice(step, shown)` (the talk box shows them and returns the index picked **in `shown`**). If
  `i` is not a whole number from 0 to `shown.length - 1`, throw `Error('choice out of range: <i>')`. Then run `shown[i].do` in
  place (nothing when it has no `do`) and go on.

"In place" means inside the same `run`: write one inner async function that runs a list of steps (the loop of part 1) and call it
for the branch, the scene and the reply. Do not call `run` for them (from step 582 `run` queues scripts, and a script would wait for
itself). An error anywhere inside stops the whole script and `run` rejects with it.

**Acceptance test.** `node plans/v2-talk-a/tests/step-581.mjs` (seconds; Node, with recording handlers and a `cond` over a set
of flags). Syntax first: `node --check systems/runner.js`.
