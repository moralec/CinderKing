# Step 601: systems/walk.js part 2a: A on a thing runs its entry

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

`mode.press('a')` now acts on what Rowan faces (part 2a; keep everything of part 1: `enter`, `refresh`, `busy`, the arrows). Add
to the imports `entryFor` from `../core/story.js` and `markUsed` from `../core/state.js`.

- As for an arrow: **while `busy()` is true a press is ignored**, and `busy()` is true from the start of the press to its end.
- The cell he faces: from `engine.actors.where('rowan')`, one tile in his `facing`. `o = engine.actors.at(x, y)`; `null`: nothing
  happens. A thing is used from the side, so a solid thing (a chest) answers too.
- `o.kind === 'thing'`: `thing` is the pack's thing with that id (`engine.content.pack.things`; none: nothing happens).
  `e = entryFor(thing, engine.state, engine.content.pack.quests)` (the first true entry not used up); `null`: nothing happens.
  Build one script from the entry and run it with `await engine.runner.run(script)`:
  1. If the entry has a `choice`: when it also has an `ask`, `{say: pages}` (every page; left out when there are none) then
     `{choice: e.choice, ask: e.ask}`; with no `ask`, the pages but the last as `{say: [...]}` (left out when there are none),
     then `{choice: e.choice, ask: <the last page, or null when there are no pages>}`.
  2. Else, if it has pages: `{say: e.pages}` (no `who`: things speak in narration).
  3. Then every step of `e.do` (when it has one).
  After the script: if the entry is `once`, `markUsed(engine.state, thing.id)`. Then `await refresh()` (after every script the
  places, things, blocks and light are worked out again: a coin taken is no longer drawn).
- `o.kind === 'person'`: step 602.
- `refresh()` also refreshes the HUD: at its end, `await engine.hud.refresh()` when `engine.hud` is set (the gold may have
  changed).

The coin in the reeds: "A coin, half in the mud.", then its `do` gives a gold piece ("Rowan received 1 gp." comes from the `give`
handler, not from the walk); it is `once`, so the next A says "Just mud now.".

**Acceptance test.** `node plans/v2-talk-b/tests/step-601.mjs` (seconds; Node, with the real core files and runner, and stand-ins
for the map, actors, fades and talk box that record what they are asked). Syntax first: `node --check systems/walk.js`.
