// main.js: the coordinator (page D37). Starts everything in order, holds no rule or drawing of its own.
import * as config from './config.js';
import { makeClock } from './core/clock.js';
import { boot } from './gfx/screen.js';
import { createText } from './gfx/text.js';
import { createDraw } from './gfx/draw.js';
import { createFx } from './gfx/fx.js';
import { createInput } from './input.js';
import { installHook } from './hook.js';
import { loadContent } from './core/content.js';
import { newState } from './core/state.js';
import { makeRng } from './core/rng.js';
import { cond } from './core/cond.js';
import { createMap } from './systems/map.js';
import { createActors } from './systems/actors.js';
import { createTalk } from './systems/talk.js';
import { createTriggers } from './systems/triggers.js';
import { createWalk } from './systems/walk.js';
import { createRunner } from './systems/runner.js';
import { createHud } from './pages/hud.js';
import { applyEffect, EFFECTS } from './core/effects.js';
import { resolve } from './core/content.js';

// onFrame: called every frame by the screen; ticks the clock and polls input.
function onFrame() {
  clock.tick();
  input.poll();
}

// Module-scoped references so onFrame can see them.
let clock, input, screen, text, draw, fx, engine, content, state, rng;

/**
 * Wrapper around screen.getJson: reads every file from the build
 * folder (which has the complete manifest and all data files) while
 * the <base> points at the game tree.  The game tree's game.json
 * omits several file entries that loadContent requires.  But
 * cast.json and the story pack must come from the game tree —
 * the build versions list people whose pictures do not exist in
 * the tree.
 */
function buildJson(path) {
  if (path === 'data/game.json') return screen.getJson('/data/game.json');
  if (path === 'data/cast.json') return screen.getJson(path);
  if (path === 'data/story/P.json') return screen.getJson(path);
  return screen.getJson('/' + path);
}

/**
 * Build the runner's table of handlers (D20). Each handler takes a step
 * and returns a promise that ends when the command has finished.
 */
function handlersFor(engine) {
  return {
    // The six state words: set-flag, quest, note, give, take, heal (shared handler).
    'set-flag': async (step) => {
      const r = applyEffect(step, engine.state, engine.content);
      const lines = r.lines.slice();
      if (r.questAdded) {
        lines.push(engine.content.texts.quest_added.replace('{name}', r.questAdded));
      }
      for (const line of lines) {
        await engine.talk.say([{ text: line }], null, null);
      }
    },
    'quest': async (step) => {
      const r = applyEffect(step, engine.state, engine.content);
      const lines = r.lines.slice();
      if (r.questAdded) {
        lines.push(engine.content.texts.quest_added.replace('{name}', r.questAdded));
      }
      for (const line of lines) {
        await engine.talk.say([{ text: line }], null, null);
      }
    },
    'note': async (step) => {
      const r = applyEffect(step, engine.state, engine.content);
      const lines = r.lines.slice();
      if (r.questAdded) {
        lines.push(engine.content.texts.quest_added.replace('{name}', r.questAdded));
      }
      for (const line of lines) {
        await engine.talk.say([{ text: line }], null, null);
      }
    },
    'give': async (step) => {
      const r = applyEffect(step, engine.state, engine.content);
      const lines = r.lines.slice();
      if (r.questAdded) {
        lines.push(engine.content.texts.quest_added.replace('{name}', r.questAdded));
      }
      for (const line of lines) {
        await engine.talk.say([{ text: line }], null, null);
      }
    },
    'take': async (step) => {
      const r = applyEffect(step, engine.state, engine.content);
      const lines = r.lines.slice();
      if (r.questAdded) {
        lines.push(engine.content.texts.quest_added.replace('{name}', r.questAdded));
      }
      for (const line of lines) {
        await engine.talk.say([{ text: line }], null, null);
      }
    },
    'heal': async (step) => {
      const r = applyEffect(step, engine.state, engine.content);
      const lines = r.lines.slice();
      if (r.questAdded) {
        lines.push(engine.content.texts.quest_added.replace('{name}', r.questAdded));
      }
      for (const line of lines) {
        await engine.talk.say([{ text: line }], null, null);
      }
    },
    // say: show pages through the talk box.
    say: async (step) => {
      await engine.talk.say(step.say, step.who ?? null, step.mood ?? null);
    },
    // choice: show a question with replies; runner runs the picked one's do.
    choice: async (step, shown) => {
      return engine.talk.choose(step.ask ?? null, shown.map((r) => r.say), null, null);
    },
    // hint: a short line over the map.
    hint: async (step) => {
      await engine.talk.hint(step.hint, step.ms ?? null);
    },
    // wait: pause by the clock.
    wait: async (step) => {
      await engine.clock.after(step.wait);
    },
    // fade: fade out or in.
    fade: async (step) => {
      await engine.fx.fade(step.fade, step.ms);
    },
    // overlay: null removes the overlay; an id applies it; unknown id throws.
    overlay: async (step) => {
      if (step.overlay === null) {
        engine.fx.overlay(null);
      } else {
        const def = engine.content.overlays[step.overlay];
        if (!def) throw new Error('unknown overlay: "' + step.overlay + '"');
        engine.fx.overlay(def);
      }
    },
    // place: put a person on the map or off it.
    place: async (step) => {
      if (step.at === null) {
        await engine.actors.put(step.place, null);
      } else {
        const p = resolve(engine.content, step.at);
        if (p.map === engine.map.current().id) {
          await engine.actors.put(step.place, p.x, p.y, step.facing ?? p.facing, step.pose ?? null);
        }
        // On another map: do nothing (the pack's places draw people when that map is entered).
      }
    },
    // move: walk along a path or to a place.
    move: async (step) => {
      if (step.path) {
        for (const dir of step.path) {
          await engine.actors.step(step.move, dir);
        }
      } else {
        const p = resolve(engine.content, step.to);
        if (p.map !== engine.map.current().id) {
          throw new Error('not on this map: "' + step.to + '"');
        }
        await engine.actors.walkTo(step.move, p.x, p.y);
      }
    },
    // face: turn a person.
    face: async (step) => {
      engine.actors.face(step.face, step.dir);
    },
    // travel: go to another map.
    travel: async (step) => {
      await engine.walk.enter(step.travel, engine.map.current().id);
      if (step.travel.facing) {
        engine.actors.face('rowan', step.travel.facing);
      }
    },
    // scene: not a command — the runner asks it for run.
    scene: (id) => engine.content.pack.scenes[id],
    // sound, loop, cover: placeholders until audio.js and cover page come (card V2MA).
    sound: async () => {},  // replaced by audio.js (card V2MA)
    loop: async () => {},   // replaced by audio.js (card V2MA)
    cover: async () => {},  // replaced by cover page (card V2MA)
  };
}

/**
 * Start the engine: boot the screen, create subsystems, push the walking mode,
 * and return a ready engine object. Nothing runs when the file is imported —
 * only `start()` starts the game.
 */
export async function start() {
  // 1. Create the clock and input subsystem.
  clock = makeClock();
  input = createInput(config);

  // 2. Boot the screen with onFrame as the frame callback.
  screen = await boot(config, onFrame);

  // 3. Create text, drawing, and effects subsystems.
  text = createText(screen);
  draw = createDraw(screen);
  fx = createFx(screen, draw, clock);

  // 4. Load content, create state, create RNG.
  content = await loadContent(buildJson);
  state = newState(content.game, content.srd.rules);
  rng = makeRng(state.rng);

  // 5. Assemble the full engine (D0).
  engine = {
    config, content, state, clock, rng, screen, text, draw, fx, input,
    audio: null, map: null, actors: null, talk: null, runner: null,
    triggers: null, walk: null, battle: null, defeat: null, hud: null,
    pages: {}, ready: false,
  };

  // 6. Create the systems in order: map, actors, talk, triggers, walk, hud.
  engine.map = createMap(engine);
  engine.actors = createActors(engine);
  engine.talk = createTalk(engine);
  engine.triggers = createTriggers(engine);
  engine.walk = createWalk(engine);
  engine.hud = createHud(engine);

  // 7. Create the runner with the real handler table (step 606).
  engine.runner = createRunner(
    handlersFor(engine),
    (when) => cond(when, engine.state, engine.content.pack.quests),
    input,
  );

  // 8. Push the walking mode (from systems/walk.js) and install the hook.
  input.push(engine.walk.mode);
  installHook(engine);

  // 9. New game: run the pack's start script under black, then enter the start place.
  await fx.fade('out', 1);
  await engine.runner.run(content.pack.start || []);

  // 10. Enter the start place (fades in Rowan on the map).
  await engine.walk.enter(content.game.start.at, null);

  // 11. Draw the HUD (place name, gold, HP, XP).
  await engine.hud.refresh();

  // 12. Wait for the next frame, mark ready, return the engine.
  await clock.after(0);
  engine.ready = true;
  return engine;
}
