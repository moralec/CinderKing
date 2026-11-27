# Step 698: main.js part 2a: the runner's commands, part 1 (buildHandlers: state, words, light, time)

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

**The runner** (`systems/runner.js`, card V2TA: `createRunner(handlers, cond, input)`) runs a script and does `if`, `run` and `choice`
itself; every other command word is a function of the **handler table** `main.js` builds: `async (step) => ...`, given the step
object (`{"say": [...], "who": "orwyn"}`). It also asks `handlers.scene(id)` for a scene's steps, and `handlers.choice(step, shown)`
for the index of the reply picked among the `shown` replies. Used here: `core/effects.js` (`EFFECTS`: `['set-flag', 'quest', 'note',
'give', 'take', 'heal']`; `applyEffect(step, state, content)` changes the state and returns `{lines, questAdded, levels}`),
`engine.talk` (card V2TA: `say(pages, who, mood)`, `choose(ask, replies)` a promise of an index, `hint(text, ms)`), `engine.fx`
(`fade(dir, ms)`, `overlay(def)`), `engine.clock.after(ms)`, `engine.hud.refresh()`, `engine.content` (`texts.quest_added`:
`"Quest added: {name}"`, `overlays`, `pack.scenes`), `engine.config.HINT_MS`.

**File.** `main.js` only. Change nothing else.

**Do.**

Add to `main.js` (part 2a; keep `start` of part 1) and export `buildHandlers(engine)`: it returns a new object, the handler
table. Each handler reads `engine.state`, `engine.talk` ... when it runs (never copies them when the table is built). This step:

- For each word of `EFFECTS`: `r = applyEffect(step, engine.state, engine.content)`; if `r.lines` has lines, `await
  engine.talk.say(<each line as {text: line}>, null, null)` (narration); if `r.questAdded` (the quest's name), `await
  engine.talk.say([{text: texts.quest_added with {name} replaced}], null, null)`; then `await engine.hud.refresh()` when there is
  `engine.hud`. Errors are passed on.
- `say`: `engine.talk.say(step.say, step.who ?? null, step.mood ?? null)`.
- `choice(step, shown)`: `engine.talk.choose(step.ask ?? null, <the say of each shown reply>)`; return the index it gives.
- `hint`: `engine.talk.hint(step.hint, step.ms ?? engine.config.HINT_MS)`.
- `fade`: `engine.fx.fade(step.fade, step.ms)`.
- `overlay`: `null` gives `engine.fx.overlay(null)`; else the def `engine.content.overlays[step.overlay]`, or throw
  `Error('unknown overlay: "<id>"')`; `engine.fx.overlay(def)`.
- `wait`: `engine.clock.after(step.wait)`.
- `scene(id)`: returns `engine.content.pack.scenes[id]`, or throws `Error('unknown scene: "<id>"')`.

**Acceptance test.** `node plans/v2-m4-a/tests/step-698.mjs` (seconds; Node, with the card's content, the real core files and stand-ins that record what they are asked). Syntax first: `node --check main.js`.
