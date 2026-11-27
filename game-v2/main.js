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
import { newState, setAt } from './core/state.js';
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
 * Build the runner's table of handlers (D20). Each handler takes a step
 * and returns a promise that ends when the command has finished.
 */
function handlersFor(engine) {
  // The six state words (EFFECTS: set-flag, quest, note, give, take, heal) share one handler: the change through core/effects.js,
  // then each line it gives (a received line, "Quest added") as narration, one A each.
  const effect = async (step) => {
    const r = applyEffect(step, engine.state, engine.content);
    const lines = r.lines.slice();
    if (r.questAdded) {
      lines.push(engine.content.texts.quest_added.replace('{name}', r.questAdded));
    }
    for (const line of lines) {
      await engine.talk.say([{ text: line }], null, null);
    }
  };
  // Rowan placed, walked or turned by a script (the night scene's bed and bedside) is where the game is: the state (a save, the
  // hook's player) must say so too, not the cell he stood on before the script. Other people are not in the state.
  const heroMoved = (who) => {
    if (who !== engine.content.cast.hero.id) return;
    const w = engine.actors.where(who);
    if (w) setAt(engine.state, engine.map.current().id, w.x, w.y, w.facing);
  };
  const handlers = {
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
          heroMoved(step.place);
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
      heroMoved(step.move);
    },
    // face: turn a person.
    face: async (step) => {
      engine.actors.face(step.face, step.dir);
      heroMoved(step.face);
    },
    // travel: go to another map.
    travel: async (step) => {
      await engine.walk.enter(step.travel, engine.map.current().id);
      // The facing is the step's own key ({travel: 'map#place', facing}); step.travel is a string and has none.
      if (step.facing) {
        engine.actors.face(engine.content.cast.hero.id, step.facing);
        heroMoved(engine.content.cast.hero.id);
      }
    },
    // scene: not a command — the runner asks it for run.
    scene: (id) => engine.content.pack.scenes[id],
    // sound, loop, cover: placeholders until audio.js and cover page come (card V2MA).
    sound: async () => {},  // replaced by audio.js (card V2MA)
    loop: async () => {},   // replaced by audio.js (card V2MA)
    cover: async () => {},  // replaced by cover page (card V2MA)
    // open: a placeholder until the pages come (cards V2PA/V2PB); without it the bookshelf in Rowan's house threw "unknown command".
    open: async () => {},
  };
  for (const word of EFFECTS) handlers[word] = effect;
  return handlers;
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
  content = await loadContent(screen.getJson);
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
