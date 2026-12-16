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
import { bootStage, startGate, installQuit } from './platform.js';
import { loadContent, resolve, checkWorld } from './core/content.js';
import { newState, setAt } from './core/state.js';
import { makeRng } from './core/rng.js';
import { readSave } from './core/store.js';
import { cond, setHeroMax } from './core/cond.js';
import { outfit, derive } from './core/hero.js';
import { createAudio } from './audio.js';
import { createMap } from './systems/map.js';
import { createActors } from './systems/actors.js';
import { createTalk } from './systems/talk.js';
import { createTriggers } from './systems/triggers.js';
import { createWalk } from './systems/walk.js';
import { createPeople } from './systems/people.js';
import { createBattle } from './systems/battle.js';
import { createDefeat } from './systems/defeat.js';
import { createRunner } from './systems/runner.js';
import { createHud } from './pages/hud.js';
import { createGains } from './systems/gains.js';
import { createArena } from './systems/arena.js';
import { createEmote } from './systems/emote.js';
import { createCheck } from './systems/check.js';
import { createVista } from './systems/vista.js';
import * as parts from './pages/parts.js';
import { openTitle, openCredits } from './pages/title.js';
import { openPractice } from './pages/practice.js';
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
import { buildHandlers } from './systems/handlers.js';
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
 * What loadContent is given (step 932, design schema-check D1, D4): the schema file and the check mode of the settings given
 * (by default core/schema-check.js SCHEMA_CONFIG).
 * @param {{SCHEMA_CHECK: string}} [cfg]
 * @returns {{schema: Object, check: string}}
 */
export function contentOptions(cfg = SCHEMA_CONFIG) {
  return { schema, check: cfg.SCHEMA_CHECK };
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
  state = newState(content.game);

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
  engine.check = createCheck(engine);
  engine.talk = createTalk(engine);
  installQuit(engine);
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
    // the fights-only game (the author, 15 Dec): the page asks for it (?arena, or window.CK_ARENA) and gets the fights' list, no title
    if (globalThis.CK_ARENA || (globalThis.location && /[?&]arena\b/.test(globalThis.location.search || ''))) { preloadSounds(); await openPractice(engine); return; }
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
