# Step 606: main.js part 2b: the runner's table of handlers; the pack's start script

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, pages D37 and D20, DESIGN 4.3). Every
file is an ES module with **named exports only**. Comments say why, briefly. **What `main.js` is:** the coordinator. It starts
everything in order and holds **no rule and no drawing of its own**: no Phaser, no `window.__game`, no screen number, no story word.
Part 1 (card V2BA) boots the base to an empty walking mode: `start()` makes the clock and input, `boot`s the screen, makes text, draw
and fx, builds `engine = {config, clock, screen, text, draw, fx, input, ready: false}`, pushes `{name: 'walk', press() {}}`, installs the
hook, waits a frame and sets `ready`.

**Already here, with their exports** (earlier cards): `core/content.js` (`loadContent(getJson)`: a promise of the `Content`;
`resolve(content, 'map#place')`: `{map, x, y, facing}` of a loaded map), `core/state.js` (`newState(game, rules)`), `core/rng.js`
(`makeRng(seed)`), `core/cond.js` (`cond(when, state, quests)`), `core/effects.js` (`EFFECTS`: the six state words `set-flag`,
`quest`, `note`, `give`, `take`, `heal`; `applyEffect(step, state, content)`: `{lines, questAdded, levels}`), `systems/map.js`
(`createMap(engine)`), `systems/actors.js` (`createActors(engine)`: `put(who, x, y, facing, pose)`, `face`, `step`, `walkTo`, `where`),
`systems/walk.js` (`createWalk(engine)`: `{mode, enter(ref, from), refresh, busy}`), `systems/talk.js` (`createTalk(engine)`:
`say(pages, who, mood)`, `choose(ask, replies, who, mood)`, `hint(text, ms)`, `open()`), `systems/runner.js`
(`createRunner(handlers, cond, input)`: `{run, running, mode}`), `systems/triggers.js` (`createTriggers(engine)`), `pages/hud.js`
(`createHud(engine)`: `{refresh, show}`).

**File.** `main.js` only. Change nothing else.

**Do.**

Replace the empty table of step 605 with the real one (part 2b; keep everything else). Add the imports `applyEffect`, `EFFECTS` from
`./core/effects.js` and `resolve` from `./core/content.js`. Write one inner function `handlersFor(engine)` that returns the table
(D20; the commands and their fields: APPENDIX-A A4.4), and pass it to `createRunner`. Each handler takes the step and returns a
promise (or nothing) that ends when the command has ended:

- **The six state words** (`EFFECTS`), one shared handler: `r = applyEffect(step, engine.state, engine.content)`; the lines to show are
  `r.lines`, plus, when `r.questAdded` is set, `engine.content.texts.quest_added` with `{name}` replaced by it. If there are any,
  `await engine.talk.say(<each line as a narration page {text}>, null, null)`.
- `say`: `engine.talk.say(step.say, step.who or null, step.mood or null)`.
- `choice`: `(step, shown) => engine.talk.choose(step.ask or null, shown.map((r) => r.say), null, null)` (the runner passes the
  replies shown and runs the picked one's `do` itself).
- `hint`: `engine.talk.hint(step.hint, step.ms or null)`. `wait`: `engine.clock.after(step.wait)`.
  `fade`: `engine.fx.fade(step.fade, step.ms)`.
- `overlay`: `null` gives `engine.fx.overlay(null)`; an id gives `engine.fx.overlay(engine.content.overlays[id])`; an id the file
  lacks throws `Error('unknown overlay: "<id>"')`.
- `place`: `at` `null`: `engine.actors.put(step.place, null)` (off the map). Else `p = resolve(engine.content, step.at)`; if
  `p.map` is the current map (`engine.map.current().id`): `await engine.actors.put(step.place, p.x, p.y, step.facing or p.facing,
  step.pose or null)`; on another map it does nothing (the pack's places draw people when that map is entered).
- `move`: with `path`, `await engine.actors.step(step.move, dir)` for each direction in turn; with `to`, `p = resolve(...)` (it
  must be on the current map, else throw `Error('not on this map: "<to>"')`) and `await engine.actors.walkTo(step.move, p.x, p.y)`.
- `face`: `engine.actors.face(step.face, step.dir)`.
- `travel`: `await engine.walk.enter(step.travel, engine.map.current().id)`, then, when the step has `facing`,
  `engine.actors.face('rowan', step.facing)`.
- `scene` (not a command: the runner asks it for `run`): `(id) => engine.content.pack.scenes[id]`; an id the pack lacks throws
  `Error('unknown scene: "<id>"')`.
- `sound`, `loop` and `cover`: placeholders until their files come (audio.js and the cover page, card V2MA): each handler does
  nothing and resolves at once (`async () => {}`), with a comment saying which card replaces it. They must be in the table now
  because the pack's start script (`[{quest: 'lost-things', to: 'on'}, {cover: 'prologue'}]`) and the storm scenes use them, and
  New game must not stop on them.
- `open` and `battle` are not in the table yet: their files come in later cards (a script using one fails with "unknown command"
  until then).

Then New game runs the pack's start script under black, before Rowan appears (A4: `start`): between `installHook(engine)` and
`engine.walk.enter(...)`, `await engine.fx.fade('out', 1)` (black at once) and `await engine.runner.run(content.pack.start or [])`.

**Acceptance test.** `node plans/v2-talk-b/tests/step-606.mjs` (about 25 s: headless Chromium on `assets/main.html`; a script of
`place`, `face`, `wait`, `overlay`, `move`, `set-flag`, `if`, `hint`, `fade`, `give`, `travel` run through the runner;
then Pella's hand-over and replies played with real Space, ArrowDown and Escape). Syntax first: `node --check main.js`.
