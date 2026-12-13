// hook.js part 1: window.__game — the test suite reads the game only through here.
// part 2 (step 702): player, party, inventory, gold, battle, menuOpen, menuOptions,
//   dialogueOpen, quests, start, places, flags, credits, blocked, actions.
// set-ups (V2-TRIAGE): party[0].cls/stats/equipment, actions.setHp, actions.winBattle (systems/battle.js win()).
// step 965: battle.arena, actions.arenaStep (design action-battle).

/**
 * Install window.__game so the test suite can read engine state without
 * reaching inside the engine itself (engine rule A10).
 */
import { derive, grantXp as grantXpHero, outfit } from './core/hero.js';
import { add, addGold, count, wear, rows as bagRows } from './core/bag.js';
import { setFlag, moveQuest } from './core/state.js';
import { journal, placesOn } from './core/story.js';
import { resolve } from './core/content.js';
import { writeSave, readSave } from './core/store.js';
import { makeRng } from './core/rng.js';

export function installHook(engine) {
  window.__game = {};

  // `ready` — true once the first screen is drawn.
  Object.defineProperty(window.__game, 'ready', {
    get: function () { return engine.ready === true; },
    configurable: true,
  });

  // `idle` — true when the game waits for a key and nothing is moving.
  Object.defineProperty(window.__game, 'idle', {
    get: function () {
      if (!engine.ready) return false;
      if (engine.fx.fading()) return false;
      var top = engine.input.top();
      // No mode: nothing waits for a key (between the title and the walk, New game runs with no mode while the map loads and the
      // HUD is drawn; the suite read that gap as idle and Rowan as still nowhere, at null,null).
      if (!top) return false;
      if (typeof top.busy === 'function' && top.busy()) return false;
      // a wanderer mid-step is something moving (step 946, design behaviour-pieces D10)
      if (engine.people && engine.people.moving()) return false;
      return true;
    },
    configurable: true,
  });

  // `mode` — the top mode's name, or null when no mode is pushed.
  Object.defineProperty(window.__game, 'mode', {
    get: function () {
      var top = engine.input.top();
      return top ? top.name : null;
    },
    configurable: true,
  });

  // `fx` — the storm's last strike (design storm-light): {index, id, at} (at: the clock's time when its light started), or null
  // before any, so a test can wait for a strike without guessing the looks dice.
  Object.defineProperty(window.__game, 'fx', {
    get: function () {
      var last = engine.fx && typeof engine.fx.lastStrike === 'function' ? engine.fx.lastStrike() : null;
      return { lastStrike: last ? { index: last.index, id: last.id, at: last.at } : null };
    },
    configurable: true,
  });

  // `screen` — a fresh copy of {w, h, scale} from engine.screen.
  Object.defineProperty(window.__game, 'screen', {
    get: function () {
      var s = engine.screen;
      return { w: s.w, h: s.h, scale: s.scale };
    },
    configurable: true,
  });

  // `warnings` (step 933, design schema-check D3) — a fresh copy of what the schema check found in the game's packs at load
  // (content.warnings), each {file, path, what}; [] when there is none.
  Object.defineProperty(window.__game, 'warnings', {
    get: function () {
      var list = (engine.content && engine.content.warnings) || [];
      return list.map(function (w) { return { file: w.file, path: w.path, what: w.what }; });
    },
    configurable: true,
  });

  // `drawn()` — every text on screen, then every picture part.
  window.__game.drawn = function () {
    var texts = engine.text.drawn();
    var parts = engine.draw.drawn();
    var result = [];
    for (var i = 0; i < texts.length; i++) { result.push(texts[i]); }
    for (var j = 0; j < parts.length; j++) { result.push(parts[j]); }
    return result;
  };

  // `party` — a list of one: the hero, with combat stats from hero.derive.
  Object.defineProperty(window.__game, 'party', {
    get: function () {
      var hero = engine.state.hero;
      var d = derive(hero, engine.content.items, engine.content.srd.rules);
      return [{
        name: hero.name,
        level: hero.level,
        xp: hero.xp,
        hp: hero.hp !== null ? hero.hp : d.maxHp,
        maxHp: d.maxHp,
        ac: d.ac,
        attack: d.attack,
        damage: d.damage,
        xpNext: d.xpNext,
        // the class and ability scores (copies: the suite reads them, it writes through actions), and what he wears by slot, as the
        // old hook's equipment {weapon, armor, shield} (null where empty) — T-01 gap 3
        cls: hero.cls,
        stats: Object.assign({}, hero.stats),
        equipment: {
          weapon: hero.worn.weapon || null,
          armor: hero.worn.armor || null,
          shield: hero.worn.shield || null,
        },
      }];
    },
    configurable: true,
  });

  // `inventory` — rows(state, items) from bag.js.
  Object.defineProperty(window.__game, 'inventory', {
    get: function () {
      return bagRows(engine.state, engine.content.items);
    },
    configurable: true,
  });

  // `gold` — engine.state.gold, exact.
  Object.defineProperty(window.__game, 'gold', {
    get: function () {
      return engine.state.gold;
    },
    configurable: true,
  });

  // `battle` — a copy of engine.battle.view().
  Object.defineProperty(window.__game, 'battle', {
    get: function () {
      if (!engine.battle) return { active: false, log: [], lastRoll: null, result: null };
      var v = engine.battle.view();
      var out = { active: v.active, log: v.log.slice(), lastRoll: v.lastRoll, result: v.result };
      // arena: a copy of the arena's view() once an arena fight has opened (design action-battle, step 965); absent before, so
      // a game on the menu battle sees the same four members as before
      if (v.arena) out.arena = JSON.parse(JSON.stringify(v.arena));
      return out;
    },
    configurable: true,
  });

  // `menuOpen` — true when the top mode's name starts with 'page:'.
  Object.defineProperty(window.__game, 'menuOpen', {
    get: function () {
      var top = engine.input.top();
      if (!top) return false;
      return typeof top.name === 'string' && top.name.startsWith('page:');
    },
    configurable: true,
  });

  // `menuOptions` — the words of layouts.menu.entries in texts.menu.
  Object.defineProperty(window.__game, 'menuOptions', {
    get: function () {
      var entries = engine.content.layouts && engine.content.layouts.menu && engine.content.layouts.menu.entries;
      var menuTexts = engine.content.texts && engine.content.texts.menu;
      if (!entries || !menuTexts) return [];
      var result = [];
      for (var i = 0; i < entries.length; i++) {
        result.push(menuTexts[entries[i]]);
      }
      return result;
    },
    configurable: true,
  });

  // `player` — {x, y, map, facing} from engine.state.at (new copy each time).
  Object.defineProperty(window.__game, 'player', {
    get: function () {
      var a = engine.state.at;
      return { x: a.x, y: a.y, map: a.map, facing: a.facing };
    },
    configurable: true,
  });

  // `visited` (design map-screen) — a fresh copy of the maps Rowan has stood on, in the order first entered ([] when none).
  Object.defineProperty(window.__game, 'visited', {
    get: function () {
      return Array.isArray(engine.state.visited) ? engine.state.visited.slice() : [];
    },
    configurable: true,
  });

  // `worldmap` (design map-screen) — while the map page is the top mode, what it shows: {view: 'area'|'world', cursor: [x, y]|null};
  // else null.
  Object.defineProperty(window.__game, 'worldmap', {
    get: function () {
      var top = engine.input.top();
      if (!top || top.name !== 'page:worldmap' || typeof top.view !== 'function') return null;
      return top.view();
    },
    configurable: true,
  });

  // `dialogueOpen` — true while the conversation box is open.
  Object.defineProperty(window.__game, 'dialogueOpen', {
    get: function () {
      if (!engine.talk) return false;
      return engine.talk.open();
    },
    configurable: true,
  });

  // `flags` — a new copy of engine.state.flags.
  Object.defineProperty(window.__game, 'flags', {
    get: function () {
      return engine.state.flags ? engine.state.flags.slice() : [];
    },
    configurable: true,
  });

  // `quests` — the state's quests by id.
  Object.defineProperty(window.__game, 'quests', {
    get: function () {
      // A copy of the state's quests, id -> {stage, done}: the suite reads quests[id].stage and .done to work out a talk's `when`
      // (tests/play.mjs, v2.mjs storyState, lib/v2play.mjs; A10: kept because the suite uses them; D39: tested by the suite itself).
      // Step 702's page asked for journal(pack, state).quests, a list without stages, which the suite cannot read (see the m4 merge).
      var qs = engine.state.quests || {};
      var out = {};
      for (var id in qs) {
        if (Object.prototype.hasOwnProperty.call(qs, id)) out[id] = { stage: qs[id].stage, done: qs[id].done };
      }
      return out;
    },
    configurable: true,
  });

  // `journal` — what the Journal page lists: story.journal(pack, state).quests (step 702's page asked for it under `quests`; the
  // suite already reads `quests` as id -> {stage, done}, so the list has its own name).
  Object.defineProperty(window.__game, 'journal', {
    get: function () {
      return JSON.parse(JSON.stringify(journal(engine.content.pack, engine.state).quests));
    },
    configurable: true,
  });

  // `start` — a copy of engine.content.game.start.
  Object.defineProperty(window.__game, 'start', {
    get: function () {
      return JSON.parse(JSON.stringify(engine.content.game.start));
    },
    configurable: true,
  });

  // `places` — who stands where now on the current map.
  Object.defineProperty(window.__game, 'places', {
    get: function () {
      var map = engine.map && engine.map.current();
      if (!map) return [];
      var entries = placesOn(engine.content.pack, map.id, engine.state);
      var result = [];
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        var resolved = resolve(engine.content, map.id + '#' + e.spot);
        result.push({ who: e.who, x: resolved.x, y: resolved.y, facing: e.facing });
      }
      return result;
    },
    configurable: true,
  });

  // `where(who)` (step 946, design behaviour-pieces D10) — the live cell and facing of a person on the map, {x, y, facing}, or null
  // when they are not on it. `places` gives where the story puts people; a wanderer may stand elsewhere.
  window.__game.where = function (who) {
    var w = engine.actors && engine.actors.where(who);
    return w ? { x: w.x, y: w.y, facing: w.facing } : null;
  };

  // `credits` — a copy of engine.content.texts.credits.
  Object.defineProperty(window.__game, 'credits', {
    get: function () {
      return JSON.parse(JSON.stringify(engine.content.texts.credits));
    },
    configurable: true,
  });

  // `blocked(x, y)` — true when the hero cannot step onto that cell (step 921: the hero by the cast's id).
  window.__game.blocked = function (x, y) {
    if (engine.map && engine.map.solid(x, y)) return true;
    if (engine.actors) {
      var actor = engine.actors.at(x, y);
      if (actor && actor.solid && actor.id !== engine.content.cast.hero.id) return true;
    }
    return false;
  };

  // the outfit changes the equip set-up asks for, one at a time (see equip)
  var outfitChain = Promise.resolve();
  var outfitPending = 0; // outfit changes asked and not yet done

  // `actions` — set-ups for tests (A10). Not in a build for players (engine audit A2, 13 Dec: gold, items, XP, travel and wins were
  // there for anyone with the console): engine/build.mjs defines ENGINE_SHIP there, and then only a page opened with ?test gets them.
  // The module page and the --bundle-only bundle are test builds (ENGINE_SHIP undefined) and always do.
  // eslint-disable-next-line no-undef
  var shipped = typeof ENGINE_SHIP !== 'undefined' && ENGINE_SHIP === true;
  var asked = typeof location !== 'undefined' && /[?&]test(=|&|$)/.test(location.search || '');
  if (shipped && !asked) return;
  window.__game.actions = {
    // Press a key through the top input mode.
    move: function (dir) {
      engine.input.press(dir);
      return true;
    },
    pressA: function () {
      engine.input.press('a');
      return true;
    },
    pressB: function () {
      engine.input.press('b');
      return true;
    },
    pressStart: function () {
      engine.input.press('start');
      return true;
    },
    // the map on X (design map-screen): the `map` action, as the X button gives it
    pressMap: function () {
      engine.input.press('map');
      return true;
    },

    // Add items to the bag.
    addItem: function (id, n) {
      if (!engine.content.items[id]) return false;
      n = n || 1;
      add(engine.state, id, n);
      if (engine.hud) engine.hud.refresh();
      return true;
    },

    // Add gold.
    addGold: function (n) {
      var ok = addGold(engine.state, n);
      if (engine.hud) engine.hud.refresh();
      return ok;
    },

    // Grant XP to the hero.
    grantXp: function (n) {
      var lv = grantXpHero(engine.state.hero, n, engine.content.srd.rules);
      if (engine.hud) engine.hud.refresh();
      return lv;
    },

    // Wear an item from the bag.
    equip: function (id) {
      var item = engine.content.items[id];
      if (!item) return false;
      if (count(engine.state, id) === 0) return false;
      try {
        wear(engine.state, id, item);
      } catch (_) {
        return false;
      }
      // One outfit change after another: two set-ups in one tick (a weapon, then armour) ran two setOutfit at once, and the first,
      // when its sheet came, drew the second's sheet before it was loaded ('unknown key: "sheet:rowan-1"').
      // The first change starts at once (setOutfit is asked in this call, as before the chain); a change asked while one is still
      // loading waits for it.
      var key = outfit(engine.state.hero, engine.content.items, engine.content.cast);
      var go = function () { try { return Promise.resolve(engine.actors.setOutfit(key)); } catch (e) { return Promise.reject(e); } };
      outfitPending++;
      outfitChain = (outfitPending === 1 ? go() : outfitChain.then(go))
        .catch(function (e) { console.error(e); })
        .then(function () { outfitPending--; });
      engine.triggers.fire('wear', { item: id });
      if (engine.hud) engine.hud.refresh();
      return true;
    },

    // Set Rowan's HP (a set-up: a hurt or a healed hero; T-01 gap 4). Clamped to 1..derive().maxHp: the state never holds an HP the
    // game itself could not reach (setHp(99999) heals him to full). Returns the HP now held.
    setHp: function (n) {
      var hero = engine.state.hero;
      var d = derive(hero, engine.content.items, engine.content.srd.rules);
      var hp = Math.max(1, Math.min(d.maxHp, Math.floor(Number(n))));
      if (!Number.isFinite(hp)) return false;
      hero.hp = hp;
      if (engine.hud) engine.hud.refresh();
      return hp;
    },

    // End the open fight as won (a set-up: the fight is not the thing under test; T-01 gap 5). The battle system's own win: the
    // spoils and the won lines as a won fight gives them, the screen closed, the fight's promise resolved 'won' (so the script that
    // started it runs its win branch). False when no fight is open.
    winBattle: function () {
      if (!engine.battle || !engine.battle.active() || typeof engine.battle.win !== 'function') return false;
      return engine.battle.win() === true;
    },

    // Step the open arena fight n steps (design action-battle, step 965): from the first call on, the frames no longer step it.
    // keys {dx, dy, a, drink, run}: dx and dy (-1, 0, 1) hold for all n steps; a, drink (an item id from the bag) and run go to the
    // first step only. Stops at the end of the fight. {ok: true, events, arena} or, when nothing was stepped, {ok: false, why}: no
    // arena fight, the (i) help or the B menu open, drink or run when the rules allow no pause, not a draught in the bag.
    arenaStep: function (n, keys) {
      if (!engine.arena || !engine.arena.active()) return { ok: false, why: 'no arena fight is open' };
      try {
        var events = engine.arena.stepN(n, keys || {});
        return { ok: true, events: events, arena: engine.arena.view() };
      } catch (e) {
        return { ok: false, why: e.message };
      }
    },

    // Set a flag.
    setFlag: function (flag) {
      setFlag(engine.state, flag);
      engine.walk.refresh();
      return true;
    },

    // Move a quest to a stage.
    // `to` is a move of state.moveQuest ('on', 'advance', 'done'; step 703), or, as step 607 had it, a stage number (a test set-up
    // straight to a stage, as DESIGN.md asks for per-state checks: "at stage:lost-things:2") or 'off' (taken off). Anything else throws (moveQuest).
    setQuest: function (id, to) {
      if (Number.isInteger(to) && to >= 0) engine.state.quests[id] = { stage: to, done: false };
      else if (to === 'off') delete engine.state.quests[id];
      else moveQuest(engine.state, id, to);
      engine.walk.refresh();
      return true;
    },

    // Travel to a place (map#spot).
    travel: async function (ref) {
      await engine.walk.enter(ref, engine.map.current().id);
      return true;
    },

    // Start or force a battle.
    startBattle: function (foe, opts) {
      var monsters = engine.content.srd.monsters.monsters;
      if (!monsters.find(function (m) { return m.id === foe; })) return false;
      // not waited for: the fight goes on with keys; an error, now or later in the fight, is logged (a rejection was lost)
      try {
        Promise.resolve(engine.battle.fight(foe, opts || {})).catch(function (e) { console.error(e); });
      } catch (e) {
        console.error(e);
      }
      return true;
    },
    forceBattle: function (foe) {
      return this.startBattle(foe, {});
    },

    // Toggle encounters.
    setEncounters: function (on) {
      engine.walk.encounters(on);
      return true;
    },

    // Force a defeat outcome.
    forceDefeat: function (outcome) {
      engine.defeat.force(outcome);
      return true;
    },

    // Save the game.
    save: function () {
      engine.state.rng = engine.rng.seed();
      return writeSave(engine.state, engine.storage, new Date().toISOString(), engine.content);
    },

    // Load the game.
    load: async function () {
      var r = readSave(engine.storage, engine.content);
      if (r === null) return false;
      engine.state = r.state;
      engine.rng = makeRng(r.state.rng);
      // the saved gear's sheet (as continueGame does): the actors keep the outfit, the state does not
      if (engine.actors.setOutfit) await engine.actors.setOutfit(outfit(engine.state.hero, engine.content.items, engine.content.cast));
      await engine.walk.enter(engine.state.at, null);
      if (engine.hud) await engine.hud.refresh();
      return true;
    },
  };
}
