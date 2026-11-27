# Step 805: systems/actors.js: step(who, dir, ms), a step may take a given time

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2JF): change only the file this step names, and keep everything else in it as it is.

**Why.** Running (step 806) makes Rowan's steps take half the time. `systems/actors.js` (D16) times a step by `engine.config.WALK_MS`
(180 ms) only.

**The file today**: `createActors(engine)` returns `{setPlaces, setThings, put, face, at, where, setOutfit, step, walkTo}`. `step(who,
dir)` (a promise) throws `Error(who + ' is not on the map')` for someone not on the map, moves the person one cell at once in the
state, then, by the clock (`await engine.clock.after(1)` in a loop), draws them part way (`k = min(1, (now - t0) / WALK_MS)`, the camera
following Rowan) until `k` reaches 1, with the walking frames in the first half.

**File.** `systems/actors.js` only.

**Do.**

1. `step(who, dir, ms)`: a third argument. `ms` `undefined` or `null`: the step takes `engine.config.WALK_MS`, as today. A number
   above 0: the step takes `ms` milliseconds (the same drawing, `k = min(1, (now - t0) / ms)`). Anything else (0, below 0, not a
   number, `NaN`) throws `Error('bad step time: <ms>')` (the message must contain "step time"), after the not-on-the-map check.
2. Nothing else changes: `walkTo` keeps calling `step(who, dir)` (scripts walk at the walking pace).

**Acceptance test.** `node plans/v2-small-fixes-a/tests/step-805.mjs` (seconds: the real actors with stand-ins and the game's own clock
moved by hand). Syntax first: `node --check systems/actors.js`.
