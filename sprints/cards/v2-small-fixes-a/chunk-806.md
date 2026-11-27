# Step 806: systems/walk.js: hold B to run (half the step time, cell after cell while the arrow is held)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2JF): change only the file this step names, and keep everything else in it as it is.

**What the author asked** (CK-163, 27 Nov: "Hold B to run in the map makes sense"): holding B on the map makes Rowan run, twice the
walking speed; B does nothing else on the map. The pad's B (button 1) is B too (`input.js` maps it).

**What is there** (steps 804-805): `engine.input.down(action)` is `true` while that action is held; `engine.actors.step(who, dir, ms)`
takes `ms` milliseconds (no `ms`: `engine.config.WALK_MS`).

**The file today** (`systems/walk.js`, D17): `createWalk(engine)` returns `{mode, refresh, enter, busy, encounters}`. Its `press(action)`
handles A (things, people), START (the menu) and the arrows; every other action (B) falls through to `if (!dir) return;`, so B already
does nothing. An arrow turns Rowan and then: a door or an exit (`stepRowan(dir)` then `enter`), a solid cell or someone solid (no step),
or a free cell (`await stepRowan(dir)`, `setAt(...)`, then the encounter check, which may `await engine.battle.fight(...)`). `stepRowan(dir)`
sets `stepping` and calls `engine.actors.step('rowan', dir)`. After the arrow's `try/finally` (`_busy = false`), a `pending` arrow kept
during the step is pressed (`await press(next)`): that is how a held arrow (repeated by `input.js` every 150 ms) walks without a stop.

**File.** `systems/walk.js` only.

**Do.**

1. **Running** is "`engine.input` has a function `down` and `engine.input.down('b')` is true" (an input with no `down` is never
   running: old stand-ins still walk). In `stepRowan(dir)`: when running, `engine.actors.step('rowan', dir, engine.config.WALK_MS / 2)`;
   otherwise `engine.actors.step('rowan', dir)` as today. This covers every step Rowan takes for an arrow (free cell, door, exit).
2. **Running on.** A step of 90 ms is shorter than the 150 ms repeat, so a held arrow would stop on every cell. After the arrow's
   `try/finally`, where `pending` is pressed: when there is **no** `pending`, and this press **stepped onto a free cell** (step 6 of the
   arrow, not a door or an exit, not blocked), and **no fight** started after it, and it is still running, and `engine.input.down(dir)`
   is true (the same arrow still held): `await press(dir)` (the next step at once). A blocked cell takes no step, so he stops there; when
   the arrow or B is let go, the chain ends.
3. **B does nothing else**: keep it that way (no step, no script, no menu for B).

No time in the code: half of `engine.config.WALK_MS`.

**Acceptance test.** `node plans/v2-small-fixes-a/tests/step-806.mjs` (seconds: the real walk on the real `data/maps/brindlemere.tmj`
with stand-ins). Syntax first: `node --check systems/walk.js`.
