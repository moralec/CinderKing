# Step 605: main.js part 2a: content, state and every system at boot; Rowan on the start place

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

`start()` grows (part 2a; keep part 1's order and imports, add these imports: `loadContent` from `./core/content.js`,
`newState` from `./core/state.js`, `makeRng` from `./core/rng.js`, `cond` from `./core/cond.js`, and the six `create...`
functions of the systems and `createHud` named above). In this order:

1. As part 1: `clock`, `input`, `screen = await boot(...)`, `text`, `draw`, `fx`.
2. `content = await loadContent(screen.getJson)`; `state = newState(content.game, content.srd.rules)`;
   `rng = makeRng(state.rng)`.
3. `engine` is the Engine of D0: `{config, content, state, clock, rng, screen, text, draw, fx, input, audio: null, map: null,
   actors: null, talk: null, runner: null, triggers: null, walk: null, battle: null, defeat: null, hud: null, pages: {}, ready:
   false}` (the ones still `null` belong to later cards or are set just below).
4. The systems, each given the engine: `engine.map = createMap(engine)`, then `actors`, `talk`, `triggers`, `walk`, `hud`
   (`createHud`), in that order.
5. `engine.runner = createRunner({}, (when) => cond(when, engine.state, engine.content.pack.quests), input)`: the table of handlers
   is empty in this step (step 606 fills it). Read `engine.state` inside the function, never a copy (a load replaces the state).
6. Push `engine.walk.mode` on the input (instead of part 1's empty walking mode), then `installHook(engine)` as before.
7. New game: `await engine.walk.enter(content.game.start.at, null)` (the map, its people and Rowan on the start place, faded in).
8. As part 1: wait for the next frame, `engine.ready = true`, return `engine`.

**Acceptance test.** `node plans/v2-talk-b/tests/step-605.mjs` (about 15 s: headless Chromium opens `assets/main.html`, which runs
`start()` on the card's game tree; Rowan stands at Brindlemere's start, the people where the pack puts them, the HUD drawn; real
arrow keys walk him into his house). Syntax first: `node --check main.js`.
