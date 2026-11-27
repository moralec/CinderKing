# Step 701: main.js part 2d: start(): everything wired, then the title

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

**The files `start()` now uses, by their exports only:** `./core/content.js` `loadContent(getJson)`; `./core/state.js` `newState(game,
rules)`; `./core/rng.js` `makeRng`; `./core/cond.js` `cond`; `./audio.js` `createAudio(screen, audioData)`; `./systems/map.js`
`createMap`, `./systems/actors.js` `createActors`, `./systems/talk.js` `createTalk`, `./systems/triggers.js` `createTriggers`,
`./systems/walk.js` `createWalk`, `./systems/battle.js` `createBattle`, `./systems/defeat.js` `createDefeat`, `./pages/hud.js`
`createHud` (each `create...(engine)`); `./systems/runner.js` `createRunner(handlers, cond, input)`; `./pages/parts.js` (the module,
`import * as parts`); `./pages/title.js` `openTitle`, `openCredits`; `./pages/menu.js` `openMenu`, `openJournal`, `openSave`;
`./pages/items.js` `openItems`, `openGear`; `./pages/sheet.js` `openSheet`; `./pages/shop.js` `openShop`; `./pages/reader.js`
`openCover`, `openBook`. A page's `open...(engine, args)` pushes its own mode and resolves when it closes; `openTitle` resolves
`'new'` or `'continue'`.

**File.** `main.js` only. Change nothing else.

**Do.**

Rewrite `start()` (part 2d; keep `buildHandlers`, `newGame`, `continueGame`). In this order:

1. `clock = makeClock()`; `input = createInput(config)`; `screen = await boot(config, onFrame)` (`onFrame`: `clock.tick()` then
   `input.poll()`); `text = createText(screen)`, `draw = createDraw(screen)`.
2. `fx = createFx(screen, draw, clock, {random: () => engine.rng.next(), sound: (id) => engine.audio.sound(id)})` (the extras read
   `engine` when they are called, so declare `let engine` before).
3. `content = await loadContent((p) => screen.getJson(p))`. Its `content.items` is already ONE table, id to item (the SRD's items and the story's `data/items.json`; card V2WA, page D13): use it as it is, never build or convert it here.
4. `state = newState(content.game, content.srd.rules)`.
5. `engine = {config, content, state, clock, rng: makeRng(state.rng), screen, text, draw, fx, input, storage:
   globalThis.localStorage, ready: false, pages: {parts, openTitle, openCredits, openMenu, openJournal, openSave, openItems, openGear,
   openSheet, openShop, openCover, openBook}}`.
6. `engine.audio = createAudio(screen, content.audio)`; then `engine.map`, `engine.actors`, `engine.talk` (each `create...(engine)`);
   `engine.runner = createRunner(buildHandlers(engine), (when) => cond(when, engine.state, engine.content.pack.quests), input)`;
   then `engine.triggers`, `engine.walk`, `engine.battle`, `engine.defeat`, `engine.hud`.
7. **No empty walking mode any more** (part 1 pushed one): the title is the first mode.
8. `installHook(engine)`; `await clock.after(0)`; `engine.ready = true`.
9. Start the play without waiting for it, logging an error with `console.error`: `pick = await engine.pages.openTitle(engine)`;
   `'continue'` runs `continueGame(engine)`, anything else `newGame(engine)`.
10. Return `engine`.

At a 640x480 window the page must then show `window.__game` `ready` true and `mode` `'title'`, no HUD; A on the title enters
Brindlemere in the walking mode with the HUD (gold 15, the place's name), with no errors on the page.

**Acceptance test.** `node plans/v2-m4-a/tests/step-701.mjs` (about 20 s: headless Chromium on the real index.html and every system of the build folder, the card's game tree as data/ and assets/, and stand-ins for the six page files of cards V2PA and V2PB). Syntax first: `node --check main.js`.
