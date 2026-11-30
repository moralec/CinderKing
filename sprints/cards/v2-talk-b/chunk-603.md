# Step 603: systems/walk.js part 2c: triggers on entering a map, and after every script

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` is an ES
module with **named exports only** (no default export). It draws **only through the engine object**: no `Phaser`, no `window`, no
`document`, so its tests can run it in Node with stand-ins. No story word, person, item or place coordinate in code. Errors are thrown
as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/` (`story.js`,
`state.js`, `tiled.js`, `content.js`, ...), `systems/map.js`, `actors.js` (card V2WA), `systems/walk.js` part 1 (card V2WB: `enter`,
`refresh`, `busy` and the arrow keys), `systems/runner.js`, `systems/talk.js` (card V2TA), `systems/triggers.js` (step 600), the base.

**What walk.js uses of the engine**: `engine.map` (`load(id)`, `current()`, `setBlocks(names)`, `solid(x, y)`), `engine.actors`
(`setPlaces`, `setThings`, `put` (promises), `face(who, dir)`, `step(who, dir)` (a promise), `at(x, y)`: `{kind: 'person' | 'thing',
id, solid}` or `null`, `where(who)`: `{x, y, facing}`), `engine.fx` (`fade('out' | 'in')` a promise, `overlay(def)`, `isBlack()`),
`engine.runner` (`run(steps)`: a promise, resolved when the script has ended; `running()`), `engine.talk` (`say(pages, who, mood)`
and `choose(ask, replies, who, mood)`: promises; `choose` resolves with the index picked), `engine.triggers` (`fire(kind, detail)`,
`drain()` a promise, `waiting()`), `engine.content` (`pack`, `overlays`, `maps`), `engine.state`. A **script** is a list of steps,
each an object whose first key is its word (`{"say": [pages], "who": "orwyn"}`, `{"choice": [...], "ask": page}`, `{"set-flag":
"x"}`); a **page** is a string (the speaker's words) or `{text}` (narration).

**File.** `systems/walk.js` only. Change nothing else.

**Do.**

Triggers (part 2c; keep everything of parts 1, 2a and 2b). DESIGN 4.3: on arriving, the map is loaded and people placed while the
screen is black; an `enter` trigger's script starts there, still under black, and the screen fades in when the script says
`{"fade": "in"}` or ends. Triggers never interrupt a script.

1. **`enter(ref, from)`**: after Rowan is put and `setAt` is done (part 1), and before the fade in:
   `engine.triggers.fire('enter', {map: <the map id>, from})`; then, **only if `engine.runner.running()` is false** (an enter made by
   a `travel` inside a script must not wait for that script), when `engine.triggers.waiting()` is above 0:
   `await engine.triggers.drain()` and `await refresh()`. Last, `if (engine.fx.isBlack()) await engine.fx.fade('in')` (instead of
   part 1's plain fade in: a trigger's script may have faded in already).
2. **After every script the walk runs** (a thing's entry, a talk's script, a reply's `do`): before its `refresh()`, if
   `engine.runner.running()` is false, `await engine.triggers.drain()` (the trigger of the map a script travelled to runs now, after
   that script).
3. **A press while triggers wait** (a `wear` trigger fired while a page was open): at the start of `mode.press` (after the busy
   check), if `engine.triggers.waiting()` is above 0 and `engine.runner.running()` is false: `await engine.triggers.drain()`,
   `await refresh()`, and that press does nothing else.
4. `engine.triggers` may be missing (the walking cards' own tests build an engine without it): then there are no triggers, and the
   steps above that call it are skipped (the walk behaves as before).
5. The walking mode gets `busy`: `mode` is `{name: 'walk', press, busy}` with the same `busy` function (the hook reads the top
   mode's `busy()` to know whether the game is idle).

**Acceptance test.** `node plans/v2-talk-b/tests/step-603.mjs` (seconds; Node, as step 601, with the real `systems/triggers.js`).
Syntax first: `node --check systems/walk.js`.
