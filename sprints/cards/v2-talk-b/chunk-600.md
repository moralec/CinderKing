# Step 600: systems/triggers.js: scripts with no key press (createTriggers, fire, drain, waiting)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` is an ES
module with **named exports only** (no default export), no `Phaser`, no `window`, no `document`, so its tests can run it in Node.
No story word, person, item or place in code. Errors are thrown as `Error` with a message naming the value. Comments say why,
briefly. Files from earlier cards are here: `core/` (cards V2CA to V2CE and V2WA: `story.js`, `state.js`, ...), the base (card
V2BA), `systems/map.js`, `actors.js`, `walk.js` (cards V2WA, V2WB), `systems/runner.js` and `systems/talk.js` (card V2TA).

**A trigger** (APPENDIX-A A4.4) is an entry of the pack's `triggers`: `{id, on: 'enter' | 'wear', map, from, items, when, once,
run | do}`. `run` names a scene of the pack (`pack.scenes[id]`, a script); `do` is a script written in place. A `once` trigger is
remembered as used (`used:<id>`) and never fires again. Triggers never interrupt a script: they wait in a queue until the walk drains
them.

**File.** `systems/triggers.js` only. Change nothing else.

**Do.**

Create `systems/triggers.js` (about 90 lines). Import only `triggersFor` from `../core/story.js` (`triggersFor(pack, kind, detail,
state)`: the matching triggers whose `when` is true and that are not used up, in pack order; kind `'enter'` with detail `{map, from}`,
`'wear'` with `{item}`) and `markUsed` from `../core/state.js`. Export:

- `createTriggers(engine)`: returns `{fire, drain, waiting}`. It reads `engine.content.pack` and `engine.state` each time (a load
  replaces the state) and runs scripts only through `engine.runner.run(steps)` (a promise).
  - `fire(kind, detail)`: for each trigger `triggersFor` gives, in order: its script is `trigger.do`, or else
    `engine.content.pack.scenes[trigger.run]` (the scene's list itself, not a copy); if it has neither, throw
    `Error('trigger "<id>" has no script: "<run>"')`. If the trigger is `once`, `markUsed(engine.state, trigger.id)` now (when it is
    queued, so firing again before it runs does not queue it twice). Put the script at the end of the queue. Returns nothing; runs
    nothing.
  - `drain()`: a promise. Takes the scripts off the queue one at a time, from the front, and `await engine.runner.run(script)` each
    before the next (scripts queued meanwhile run too); resolves when the queue is empty (at once when it already is). A `drain()`
    asked while a drain is running returns that drain's promise (nothing runs twice). An error from a script rejects the drain; the
    scripts after it stay queued.
  - `waiting()`: the number of scripts queued.

**Acceptance test.** `node plans/v2-talk-b/tests/step-600.mjs` (seconds; Node, with the card's pack and a stand-in runner that
records what it is asked). Syntax first: `node --check systems/triggers.js`.
