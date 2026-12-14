// main.js: the coordinator (page D37). Starts everything in order, holds no rule or drawing of its own.
import * as config from './config.js';
import { makeClock } from './core/clock.js';
import { boot } from './gfx/screen.js';
import { createText } from './gfx/text.js';
import { createDraw } from './gfx/draw.js';
import { createFx } from './gfx/fx.js';
import { createInput } from './input.js';
import { createTouch, wantsTouch } from './touch.js';
import { installHook } from './hook.js';
import { loadContent, resolve, checkWorld } from './core/content.js';
import { newState, setAt } from './core/state.js';
import { makeRng } from './core/rng.js';
import { readSave } from './core/store.js';
import { patchesOn } from './core/story.js';
import { cond, setHeroMax } from './core/cond.js';
import { outfit, derive } from './core/hero.js';
import { createAudio } from './audio.js';
import { createMap } from './systems/map.js';
import { createActors } from './systems/actors.js';
import { createTalk } from './systems/talk.js';
import { createTriggers } from './systems/triggers.js';
import { createWalk } from './systems/walk.js';
import { createPeople } from './systems/people.js';
import { createBattle, told } from './systems/battle.js';
import { createDefeat } from './systems/defeat.js';
import { createRunner } from './systems/runner.js';
import { createHud } from './pages/hud.js';
import { createGains } from './systems/gains.js';
import { createArena } from './systems/arena.js';
import { createEmote } from './systems/emote.js';
import { createVista } from './systems/vista.js';
import * as parts from './pages/parts.js';
import { openTitle, openCredits } from './pages/title.js';
import { openMenu, openJournal, openSave } from './pages/menu.js';
import { openGear } from './pages/gear.js';
import { openSheet } from './pages/sheet.js';
import { openBag } from './pages/bag.js';
import { openBuy, openSell } from './pages/trade.js';
import { openLoot } from './pages/loot.js';
import { openWorldMap } from './pages/worldmap.js';
import { openCover, openBook } from './pages/reader.js';
import { createHint } from './systems/hint.js';
import { createAnimals } from './systems/animals.js';
import { applyEffect, EFFECTS } from './core/effects.js';
import { reportWarnings, SCHEMA_CONFIG } from './core/schema-check.js';
// The engine's schema file (step 932, design schema-check D6): imported, so the bundle holds it and the game fetches nothing more.
import schema from './core/schema.json' with { type: 'json' };

// onFrame: called every frame by the screen; ticks the clock and polls input.
function onFrame() {
  clock.tick();
  input.poll();
  for (const f of everyFrame) f();
}

// What runs every frame after the clock and input: the hint arrow (V2HA), the animals (V2AN).
const everyFrame = [];

// Module-scoped references so onFrame can see them.
let clock, input, screen, text, draw, fx, content, state;

/**
 * Build the runner's table of handlers (D20). Each handler takes a step
 * and returns a promise that ends when the command has finished.
 */
export function buildHandlers(engine) {
  // The six state words (EFFECTS: set-flag, quest, note, give, take, heal) share one handler: the change through core/effects.js,
  // then each line it gives (a received line, "Quest added") as narration, one A each.
  const effect = async (step) => {
    const r = applyEffect(step, engine.state, engine.content, engine.rng);
    // a meal with no Hit Die left: the hero says he is tired, in his own words (texts.rest.tired; the author, 11 Dec)
    if (r.tired) await handlers.say({ say: [engine.content.texts.rest.tired], who: engine.content.cast.hero.id, mood: 'calm' });
    // a flag can show or hide a map patch at once, mid-scene (the author, 11 Dec: Rowan asleep in his bed on the storm night)
    if (step['set-flag'] && engine.map && engine.map.current() && typeof engine.map.setPatches === 'function') {
      await engine.map.setPatches(patchesOn(engine.content.pack, engine.map.current().id, engine.state));
    }
    const lines = r.lines.slice();
    if (r.questAdded) {
      lines.push(engine.content.texts.quest_added.replace('{name}', r.questAdded));
    }
    // what Rowan gains shows as pop-ups by him (card V2GP; the author, 30 Nov: "way too many text"), with the HUD moving at once
    if (engine.hud) await engine.hud.refresh();
    if (engine.gains && Array.isArray(r.gains) && r.gains.length) engine.gains.show(r.gains);
    // the quest-added line goes by itself (layouts.talk.game.auto_ms; play notes 7 Dec #7); the other lines wait for A
    const autoMs = ((engine.content.layouts.talk || {}).game || {}).auto_ms;
    for (const line of lines) {
      const added = r.questAdded && line === lines[lines.length - 1];
      await engine.talk.say([{ text: line }], null, null, added ? { auto: autoMs } : {});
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
      // a choice may be asked by someone (a thing's question is Rowan's own since 29 Nov: the narrator is gone)
      return engine.talk.choose(step.ask ?? null, shown.map((r) => r.say), step.who ?? null, step.mood ?? null);
    },
    // hint: a short line over the map.
    hint: async (step) => {
      await engine.talk.hint(step.hint, step.ms ?? engine.config.HINT_MS);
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
        } else {
          throw new Error('place on another map: "' + step.at + '"');
        }
      }
    },
    // move: walk along a path or to a place.
    move: async (step) => {
      if (step.path) {
        for (const dir of step.path) {
          await engine.actors.step(step.move, dir);
        }
      } else if (step.to) {
        const p = resolve(engine.content, step.to);
        if (p.map !== engine.map.current().id) {
          throw new Error('not on this map: "' + step.to + '"');
        }
        await engine.actors.walkTo(step.move, p.x, p.y);
      } else {
        throw new Error('move needs a path or to: "' + step.move + '"');
      }
      heroMoved(step.move);
    },
    // emote: a mark over a person's head for a moment ("!" when not given; Pokémon's emote_exclamation_mark).
    emote: async (step) => {
      if (engine.emote) await engine.emote.show(step.emote, step.mark ?? '!');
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
    // scene: not a command — the runner asks it for run; throws for unknown id.
    scene: (id) => {
      const s = engine.content.pack.scenes[id];
      if (!s) throw new Error('unknown scene: "' + id + '"');
      return s;
    },
    // sound, loop: play audio from audio.js.
    sound: async (step) => {
      engine.audio.sound(step.sound);
    },
    loop: async (step) => {
      engine.audio.loop(step.loop);
    },
    // cover, open: a page pushes its own mode and resolves when it is closed; the script waits for it (every command waits for the
    // one before, D20), so the walk does not come back under a shop or a book, and New game enters the map only after the cover.
    // a vista with words (the author, 12 Dec): the picture stays while the lines show over it, then fades
    vista: async (step) => {
      if (!engine.vista) return;
      const during = step.say ? () => engine.talk.say(step.say, step.who ?? null, step.mood ?? null, { skip: true }) : null;
      await engine.vista.play(step.vista, { during });
    },
    cover: async (step) => {
      await engine.pages.openCover(engine, { id: step.cover });
    },
    open: async (step) => {
      // a shop opens the item screen to buy or to sell (card V2OP: one talk reply each); the old shop page without a mode was
      // removed (engine audit H1, 14 Dec: no story opened it)
      if (step.open === 'shop' && step.with && step.with.mode === 'buy') {
        await engine.pages.openBuy(engine, step.with);
      } else if (step.open === 'shop' && step.with && step.with.mode === 'sell') {
        await engine.pages.openSell(engine, step.with);
      } else if (step.open === 'shop') {
        throw new Error('a shop opens with mode "buy" or "sell" (got ' + JSON.stringify(step.with && step.with.mode) + ')');
      } else if (step.open === 'loot') {
        // a barrel, crate, sack or chest painted on the map (card V2OP): {id, title, items}
        await engine.pages.openLoot(engine, step.with);
      } else if (step.open === 'book') {
        await engine.pages.openBook(engine, step.with);
      } else {
        throw new Error('unknown page: "' + step.open + '"');
      }
    },
    // battle: the win/lose branch runs in place, inside the script running this handler, before the handler resolves (waiting on
    // engine.runner.run would queue it behind that script). runner.inPlace runs steps with the runner's table and conditions and no
    // queue, so a fight in the branch runs its own branch the same way (engine audit B4, 13 Dec: through one inner runner, a second
    // fight's branch queued behind the first and the script never ended).
    battle: async (step) => {
      const levelBefore = engine.state.hero.level;
      const r = await engine.battle.fight(step.battle, { boss: !!step.boss, as: step.as ?? null, ...(step.backdrop ? { backdrop: step.backdrop } : {}) });
      told(engine, { foe: step.battle, result: r, levelBefore });   // the tips a random fight gives (engine audit B6)
      const branch = r === 'won' ? step.win : r === 'lost' ? step.lose : null;
      if (!branch) return;
      await engine.runner.inPlace(branch);
    },
  };
  for (const word of EFFECTS) handlers[word] = effect;
  return handlers;
}

/**
 * What loadContent is given (step 932, design schema-check D1, D4): the schema file and the check mode of the settings given
 * (by default core/schema-check.js SCHEMA_CONFIG).
 * @param {{SCHEMA_CHECK: string}} [cfg]
 * @returns {{schema: Object, check: string}}
 */
export function contentOptions(cfg = SCHEMA_CONFIG) {
  return { schema, check: cfg.SCHEMA_CHECK };
}

// The page's loading screen, if it has one (#boot): its data-stage follows the start (screen, content, ready) for the page to show.
function bootStage(stage) {
  const el = typeof document !== 'undefined' && document.getElementById('boot');
  if (el) el.dataset.stage = stage;
}

// With a loading screen, wait for the first tap, key or pad press, then let the audio run and take the screen away. Nothing is
// pushed on the input yet, so that press reaches no mode.
function startGate(screen, input) {
  const el = typeof document !== 'undefined' && document.getElementById('boot');
  if (!el) return Promise.resolve();
  bootStage('ready');
  return new Promise((resolve) => {
    const padWas = input.onPad;
    const go = () => {
      window.removeEventListener('keydown', go, true);
      window.removeEventListener('pointerdown', go, true);
      input.onPad = padWas;
      const sm = screen.scene && screen.scene.sound;
      if (sm && sm.context && sm.context.state === 'suspended') sm.context.resume().catch(() => {});
      el.remove();
      resolve();
    };
    window.addEventListener('keydown', go, true);
    window.addEventListener('pointerdown', go, true);
    input.onPad = () => { if (padWas) padWas(); go(); };
  });
}

/**
 * Start the engine: boot the screen, create subsystems, open the title,
 * and return a ready engine object. Nothing runs when the file is imported —
 * only `start()` starts the game.
 */
export async function start() {
  // 1. Create the clock and input subsystem.
  clock = makeClock();
  input = createInput(config);
  // on a phone, the controls drawn over the page (touch.js); nowhere else
  if (wantsTouch()) createTouch(input, config);

  // 2. Boot the screen with onFrame as the frame callback.
  screen = await boot(config, onFrame);
  bootStage('screen');

  // 3. Create text and drawing subsystems.
  text = createText(screen);
  draw = createDraw(screen);

  // 4. Declare engine before fx so extras can reference it.
  let engine;

  // 5. Create effects subsystem with extras that read engine at call time.
  // the flashes' timing draws from the looks dice, never the world's (design action-battle, step 955)
  fx = createFx(screen, draw, clock, { random: () => engine.looks.next(), sound: (id) => engine.audio.sound(id),
    // a flash `at` a spot lights only that spot's box on the screen (step 907; the author, 30 Nov: the storm flashes at the window)
    flashAreas: (f) => {
      const m = engine.map.current(), s = m && m.spots && m.spots[f.at];
      if (!s) return [];
      const T = engine.config.TILE, [bx, by, bw, bh] = f.box || [0, 0, T, T];
      const p = engine.map.toScreen(s.x * T + bx, s.y * T + by);
      return [[p.x, p.y, bw, bh]];
    },
    // the current map's top-left on the screen, its id and size in pixels, and where Rowan is drawn (a moving light, the crypt)
    mapOrigin: () => (engine.map.current() ? engine.map.toScreen(0, 0) : null),
    mapSize: () => { const m = engine.map.current(); return m ? { id: m.id, w: m.w * m.tile, h: m.h * m.tile } : null; },
    heroAt: () => { const p = engine.actors && engine.actors.pixelOf(engine.content.cast.hero.id); return p ? engine.map.toScreen(p.x, p.y) : null; },
    // the current map's area on the screen, cut to the screen: [x, y, w, h], or null with no map (design storm-light: a strike
    // `at` a spot lights the room, not the black around a small room)
    mapArea: () => {
      const m = engine.map.current();
      if (!m) return null;
      const a = engine.map.toScreen(0, 0), b = engine.map.toScreen(m.w * m.tile, m.h * m.tile);
      const x0 = Math.max(0, a.x), y0 = Math.max(0, a.y), x1 = Math.min(screen.w, b.x), y1 = Math.min(screen.h, b.y);
      return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
    } });

  // 6. Load content, create state, create RNG.
  content = await loadContent((p) => screen.getJson(p), contentOptions(SCHEMA_CONFIG));
  bootStage('content');
  // what the schema check found: on the console only, never on the screen (design schema-check D3)
  reportWarnings(content.warnings, (m) => console.warn(m), SCHEMA_CONFIG.SCHEMA_WARN_SHOW);
  state = newState(content.game, content.srd.rules);

  // 7. Assemble the full engine (D0).
  engine = {
    config, content, state, clock, rng: makeRng(state.rng), screen, text, draw, fx, input,
    // the looks dice (design action-battle, step 955): screen flashes and gain specks draw from these, seeded from Math.random at
    // boot and never saved, so a storm or a pop-up never moves the world's dice (engine.rng) and a seeded play-through repeats
    looks: makeRng(Math.floor(Math.random() * 2147483647)),
    storage: globalThis.localStorage, ready: false,
    pages: { parts, openTitle, openCredits, openMenu, openJournal, openSave, openGear,
      openSheet, openCover, openBook, openBag, openBuy, openSell, openLoot,
      // the map on X (design map-screen)
      openWorldMap },
  };

  // the `hurt` condition's max HP (card V2HC): asked with the state cond is given, so a loaded save is read as it is
  setHeroMax((s) => derive(s.hero, engine.content.items, engine.content.srd.rules).maxHp);

  // 8. Create the systems in order: audio, map, actors, talk, runner, triggers, people, walk, battle, defeat, hud.
  engine.audio = createAudio(screen, content.audio);
  // The handheld reads only the pad, and a pad press is not a key to the browser: each one asks the audio to resume, in case the
  // browser held it until a gesture (Phaser unlocks on the first key or click by itself). A touch control press asks too.
  input.onPad = () => { const sm = screen.scene && screen.scene.sound; if (sm && sm.context && sm.context.state === 'suspended') sm.context.resume(); };
  // Sounds and loops are small: loaded before their first use (docs/designs/music: before 2 Dec nothing loaded them, so none was
  // heard), but once the title is up, not before it: some seventy files fought the title's own for the line, and a phone saw black
  // for seconds (the author, 10 Dec: "the game takes a few seconds to load"). Not waited for: a sound asked for before its file is in
  // is silence, as a missing file is. Each person's greeting and short line (docs/designs/narration) is kept decoded likewise.
  const preloadSounds = () => {
    engine.audio.ready([...Object.keys(content.audio.sounds || {}), ...Object.keys(content.audio.loops || {})]).catch((e) => console.log(e.message));
    const spokenIds = [];
    for (const [who, d] of Object.entries(content.pack.spoken || {})) {
      const v = content.cast.people[who] && content.cast.people[who].voice;
      for (const k of ['hello', 'again']) { const id = engine.audio.voiceFor(v, d[k]); if (id) spokenIds.push(id); }
    }
    engine.audio.keepVoices(spokenIds).catch((e) => console.log(e.message));
  };
  engine.map = createMap(engine);
  engine.actors = createActors(engine);
  // a mark over a person's head for a moment (the "!" of someone who has seen the hero; docs/designs/npc-approach/DESIGN.md)
  engine.emote = createEmote(engine);
  engine.talk = createTalk(engine);
  // Quit (the author, 30 Nov: "Most games have an exit and we do not have that"): on the handheld (Powerboat, which gives the page
  // window.close) the Start menu ends with Quit; it asks first (B is "Not now"), then closes the game back to the handheld's menu. A
  // browser tab cannot close itself, so there the entry is not shown. Words: texts.quit, texts.menu.quit, texts.menu_help.quit.
  if (globalThis.__powerboat && engine.content.texts.quit) {
    const M = engine.content.layouts.menu, grow = M.gap;
    if (!M.entries.includes('quit')) {
      M.entries = [...M.entries, 'quit'];
      M.panel = [M.panel[0], M.panel[1], M.panel[2], M.panel[3] + grow];
      M.list = [M.list[0], M.list[1], M.list[2], M.list[3] + grow];
    }
    engine.pages.openQuit = async (e) => {
      const q = e.content.texts.quit;
      if ((await e.talk.choose(q.ask, [q.yes, q.no])) === 0) globalThis.close();
    };
  }
  engine.runner = createRunner(buildHandlers(engine), (when) => cond(when, engine.state, engine.content.pack.quests), input);
  // A key press whose script failed (input.js press, engine audit B7): logged, and the screen not left black once nothing runs.
  input.onFail = (e, action) => {
    console.error('a key press (' + action + ') failed: ' + ((e && e.message) || e));
    if (engine.fx.isBlack() && !engine.runner.running()) engine.fx.fade('in').catch(() => {});
  };
  engine.triggers = createTriggers(engine);
  // the people of the map (step 945, design behaviour-pieces D7): made before the walk, whose refresh hands them the places
  engine.people = createPeople(engine);
  engine.walk = createWalk(engine);
  engine.battle = createBattle(engine);
  engine.defeat = createDefeat(engine);
  engine.hud = createHud(engine);
  // the gain pop-ups (card V2GP, approved 30 Nov): numbers and icons by Rowan, every frame
  if (engine.content.layouts && engine.content.layouts.gains) {
    engine.gains = createGains(engine);
    everyFrame.push(() => engine.gains.update());
  }
  // the arena's screen (design action-battle, step 962): when the game has its look (layouts.json arena), made here and stepped
  // every frame with the frame's time from the clock; it steps only while a fight is open (systems/battle.js opens it, card V2AM)
  if (engine.content.layouts && engine.content.layouts.arena) {
    engine.arena = createArena(engine);
    let lastFrame = null;
    everyFrame.push(() => {
      const now = clock.now();
      const ms = lastFrame === null ? 0 : now - lastFrame;
      lastFrame = now;
      engine.arena.update(ms);
    });
  }
  // the gold arrow over what A would use (author 28 Nov, mockup B; card V2HA)
  // (a build without the hint's look or without animals, e.g. an older test stage, simply has none)
  if (engine.content.layouts && engine.content.layouts.hint) {
    engine.hint = createHint(engine);
    everyFrame.push(() => engine.hint.update());
  }
  // the world of the map on X (design map-screen): game.json files.world, optional; checked here, as it is read (a broken one stops
  // the start with the field named, as a broken game.json does)
  const worldFile = ((engine.content.game || {}).files || {}).world;   // game.json files.world
  // the vistas (card V2VS; the author, 30 Nov: "This is awesome and approved"): wordless full-screen pictures at key moments
  const vistaFile = ((engine.content.game || {}).files || {}).vistas;   // game.json files.vistas
  // the animals of the maps (CK-90; card V2AN): their data, their sheets, then every frame
  const animalFile = ((engine.content.game || {}).files || {}).animals;   // game.json files.animals
  // engine audit D6: the three asked for together
  const [world, vistas, animalData] = await Promise.all([worldFile ? screen.getJson(worldFile) : null,
    vistaFile ? screen.getJson(vistaFile) : null, animalFile ? screen.getJson(animalFile) : null]);
  if (worldFile) {
    checkWorld(world, engine.content.game, engine.content.layouts, worldFile);
    engine.content.world = world;
  }
  if (vistaFile) { engine.content.vistas = vistas; engine.vista = createVista(engine); }
  if (animalData && animalData.kinds) {
    engine.animals = createAnimals(engine, animalData);
    // engine audit D6: the sheets load behind the title (no map with animals is shown before it); the herds appear once they are in
    engine.animals.load().catch((e) => console.warn('animals: a sheet did not load: ' + (e && e.message)));
    everyFrame.push(() => engine.animals.update());
  }

  // 9. Install the hook and mark ready.
  installHook(engine);
  await clock.after(0);
  engine.ready = true;

  // 10. The play starts without start() waiting for it: start() resolves with the engine while the title is up (D37; the page and
  // the review harness read the engine then). The title resolves 'new' or 'continue'; an error is logged, not lost.
  (async () => {
    // A page with a loading screen (#boot: the test site's, cinderking/web/index.html) is told the game is ready, and the title waits
    // for a tap, a key or a pad press there: the browser plays no sound before one, so the title's tune is heard from its start
    // (the author, 10 Dec: "audio only is starting on the first key press"). The engine's own page and the handheld have no #boot.
    await startGate(screen, input);
    const titled = engine.pages.openTitle(engine);
    for (let i = 0; i < 100 && !(input.top() && input.top().name === 'title'); i++) await new Promise((r) => setTimeout(r, 30));
    preloadSounds();
    const pick = await titled;
    if (pick === 'continue') await continueGame(engine);
    else await newGame(engine);
  })().catch((e) => console.error(e));

  return engine;
}

/**
 * New game: enter the start place, run the pack's start script,
 * refresh the map, set Rowan's facing, show the HUD, then push the walking mode.
 */
export async function newGame(engine) {
  // The chronicle is a dark see-through panel over the map (CK-84); enter the map first
  // so the cover and chronicle lie over Brindlemere, not over black.
  // A black sheet over everything until the cover is up: entering draws the map and Rowan, and the author saw them for a
  // moment before the Prologue cover (28 Nov). The cover pushes its mode and draws its own black at once, so the sheet goes then.
  const S = engine.config.SCREEN;
  const sheet = engine.draw.rect('page', 0, 0, S.W, S.H, 0x000000, 1);
  await engine.walk.enter(engine.content.game.start.at, null);

  // Run the pack's start script (cover is drawn over the map; its own black hides it,
  // and the chronicle's veil shows the map through).
  let ran = false;
  const run = engine.runner.run(engine.content.pack.start || []).finally(() => { ran = true; });
  const coverUp = () => { const top = engine.input.top(); return !!top && String(top.name).startsWith('page:cover'); };
  while (!ran && !coverUp()) await new Promise((r) => setTimeout(r, 0));
  sheet.destroy();
  await run;

  // The script has switched a quest on, so people, things, blocks and light must be
  // worked out again (enter did so before the script ran).
  await engine.walk.refresh();

  // Set Rowan's facing if specified in game.start.
  if (engine.content.game.start.facing) {
    const heroId = engine.content.cast.hero.id;
    engine.actors.face(heroId, engine.content.game.start.facing);
    const pos = engine.actors.where(heroId);
    if (pos) {
      const [map] = engine.content.game.start.at.split('#');
      setAt(engine.state, map, pos.x, pos.y, engine.content.game.start.facing);
    } else {
      setAt(engine.state, engine.state.at.map, engine.state.at.x, engine.state.at.y, engine.content.game.start.facing);
    }
  }

  // Show the HUD (place name, gold, HP, XP).
  await engine.hud.show(true);

  // Push the walking mode last, so the game is idle only once the HUD is drawn; the place's tune takes over from the title's then.
  engine.input.push(engine.walk.mode);
  if (engine.walk.begin) engine.walk.begin();
}

/**
 * Continue from a save: read the save, restore state and RNG,
 * enter the saved place, show the HUD, then push the walking mode.
 * Does not run the start script.
 */
export async function continueGame(engine) {
  const r = readSave(engine.storage, engine.content);
  if (!r) throw new Error('no save to continue');

  // Restore state and RNG from the save.
  engine.state = r.state;
  engine.rng = makeRng(r.state.rng);

  // Log dropped items if any.
  if (r.dropped && r.dropped.length > 0) {
    console.log('dropped: ' + r.dropped.join(', '));
  }

  // Rowan wears what the save says he wears: the sheet is the actors' own, not in the state, so it would stay the last one drawn.
  if (engine.actors.setOutfit) await engine.actors.setOutfit(outfit(engine.state.hero, engine.content.items, engine.content.cast));

  // Enter the saved place.
  await engine.walk.enterSaved(engine.state.at);

  // Show the HUD.
  await engine.hud.show(true);

  // Push the walking mode; the place's tune takes over from the title's.
  engine.input.push(engine.walk.mode);
  if (engine.walk.begin) engine.walk.begin();
}
