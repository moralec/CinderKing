# Step 699: main.js part 2b: the runner's commands, part 2 (people, travel, sound, pages, battle)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file is an ES module with
**named exports only** (no default export, no classes of our own). Only `gfx/` files, `input.js` and `audio.js` may name `Phaser`;
nobody imports it. No story word, person, item or place coordinate in code; numbers that are content come from `engine.content`.
Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/`
(`rng.js`, `clock.js`, `state.js`, `bag.js`, `cond.js`, `story.js`, `hero.js`, `effects.js`, `textfit.js`, `shop-rules.js`,
`battle-rules.js`, `tiled.js`, `content.js`, `store.js`), the base (`config.js`, `gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`,
`gfx/fx.js` part 1, `input.js`, `hook.js` part 1, `main.js` part 1, `index.html`; card V2BA), `systems/map.js`, `systems/actors.js`
(V2WA), `systems/walk.js` parts 1-2, `pages/parts.js`, `pages/hud.js` (V2WB, V2TB), `systems/runner.js`, `systems/talk.js`,
`systems/triggers.js` (V2TA, V2TB), the pages (V2PA, V2PB) and `systems/battle.js`, `systems/defeat.js` (V2XA).

**What main.js is** (page D37; part 1 is card V2BA step 493): the coordinator. It starts everything in order and holds no rule
and no drawing of its own: no Phaser, no `window.__game`, no screen number. Part 1's `start()` boots the screen, makes the clock,
input, text, draw and fx, pushes an empty walking mode, installs the hook and sets `engine.ready`. These steps make it the whole game:
the content, the state, every system and page, the runner's table of commands, and the title.

**Used here:** `core/content.js` `resolve(content, 'map#name')` (`{map, x, y, facing}`; the map must be loaded), `core/state.js`
`setAt(state, map, x, y, facing)`, `core/cond.js` `cond(when, state, quests)`, `systems/runner.js` `createRunner(handlers, cond)`;
`engine.actors` (`put(who, x, y, facing, pose)` with `x` `null` taking someone off; `step(who, dir)`, `walkTo(who, x, y)` promises;
`face(who, dir)`; `where(who)` `{x, y, facing}`), `engine.map.current()` (its `id`), `engine.walk.enter(ref, from)`, `engine.audio`
(`sound(id)`, `loop(id | null)`), `engine.pages` (`openCover(engine, {id})`, `openShop(engine, {shop})`, `openBook(engine, {text})`),
`engine.battle.fight(foeId, {boss, as})` (a promise of `'won' | 'lost' | 'fled'`). Rowan is `engine.content.cast.hero.id`.

**File.** `main.js` only. Change nothing else.

**Do.**

Add to the table `buildHandlers(engine)` returns (part 2b; keep everything of 2a):

- `place`: `step.at` `null`: `await engine.actors.put(step.place, null)`. Else `p = resolve(content, step.at)`; a place on another
  map than `engine.map.current().id` throws `Error('place on another map: "<at>"')`; `await engine.actors.put(who, p.x, p.y,
  step.facing ?? p.facing, step.pose ?? null)`; for Rowan also `setAt(state, p.map, p.x, p.y, <that facing>)`.
- `move`: with `step.path`, `await engine.actors.step(who, dir)` for each direction in turn; with `step.to`, `p = resolve(...)`
  and `await engine.actors.walkTo(who, p.x, p.y)`; neither: throw `Error('move needs a path or to: "<who>"')`. For Rowan, afterwards
  `setAt` from `engine.actors.where(who)` on the current map.
- `face`: `engine.actors.face(step.face, step.dir)`; for Rowan, `setAt` from `where` (so the state's facing follows).
- `travel`: `await engine.walk.enter(step.travel, engine.map.current().id)`; with `step.facing`, then face Rowan that way (and `setAt`).
- `sound`: `engine.audio.sound(step.sound)`; `loop`: `engine.audio.loop(step.loop)`.
- `cover`: `engine.pages.openCover(engine, {id: step.cover})`.
- `open`: `'shop'` gives `engine.pages.openShop(engine, step.with)`, `'book'` gives `engine.pages.openBook(engine, step.with)`;
  anything else throws `Error('unknown page: "<open>"')`.
- `battle`: `r = await engine.battle.fight(step.battle, {boss: !!step.boss, as: step.as ?? null})`; then the branch `step.win` when
  `r` is `'won'`, `step.lose` when `'lost'`, none when `'fled'` (or missing). **The branch runs in place**, before the handler
  resolves: a handler must not wait on `engine.runner.run` (that script would queue behind the one running the handler), so make,
  once, an inner runner of the same table with no input, `createRunner(table, (when) => cond(when, engine.state,
  engine.content.pack.quests))`, and `await` its `run(branch)` (it does `if`, `run` and `choice` too).

**Acceptance test.** `node plans/v2-m4-a/tests/step-699.mjs` (seconds; Node, with the card's content, the real core files and runner, and stand-ins that record what they are asked). Syntax first: `node --check main.js`.
