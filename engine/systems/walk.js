/** systems/walk.js – the walking mode (step 540: enter, refresh, busy, mode). */

import { placesOn, thingsOn, patchesOn, lightFor, entryFor, encounterFor, soundsFor } from '../core/story.js';
import { doorAt, exitAt, zonesAt, counterAt, kindAt } from '../core/tiled.js';
import { resolve, loadMap } from '../core/content.js';
import { shutBy, closedOn, exitTo } from '../core/passage.js';
import { reachTarget, facingToward } from './reach.js';
import { talkTo } from './converse.js';
import { told } from './battle.js';
import { setAt, markUsed } from '../core/state.js';
import { DIRS, STEP } from '../core/dirs.js';

// Whether a door, an exit or a block lets the hero through, and what is said when it does not, is core/passage.js's (step 939, design
// door-conditions D3): the story's locks and gates first (a closed gate's `do`, else its line, said by its `who`), then the map
// object's own `until` and `shut`. A shut way with no line is solid and silent; a closed gate with neither line nor `do` lets him by.

/**
 * Create the walking mode object.
 * @param {object} engine – the engine object with map, actors, fx, content, state, runner.
 * @returns {{mode, enter, refresh, busy}}
 */
export function createWalk(engine) {
  // who holds the walk busy, counted (14 Dec, a fix to engine audit B1): a press, a script it runs, an enter; each lets go of its own
  // hold, in any order. B1 had enter give back the busy it found; an enter that began during a step it was not called by, which
  // ended first, gave back "busy" with no one left to clear it, and every key was dropped for good (found measuring for F2)
  let _busyN = 0;
  let encountersOn = true;
  // A held arrow repeats every REPEAT_MS, which is shorter than a step (WALK_MS), so its repeats arrive while Rowan is still walking.
  // Dropping them made him stop on every tile until the next repeat; the last arrow pressed during a step is kept and taken as soon
  // as the step ends, so a held arrow walks without a stop. Only during a step: a press during a fade or a line is not kept, and an
  // enter forgets it, so Rowan never walks straight back out of a door he has just come through.
  let stepping = false;
  let pending = null;
  // Y held on the map: run (twice the walking speed, WALK_MS / 2; B was the run key until 8 Dec, now only back). No input or no down(): walking pace. engine.input is optional
  // here: the walk's own engine contract (map, actors, fx, content, state, runner) does not include it (the step and review fixtures).
  const held = (k) => !!(engine.input && engine.input.down && engine.input.down(k));
  // The hero's id (step 918): the cast's, read when it is used, never a game's name
  const heroId = () => engine.content.cast.hero.id;
  const stepHero = async (dir) => {
    const isRun = held('y');
    const t = isRun ? engine.config.WALK_MS / 2 : undefined;
    stepping = true;
    try { await engine.actors.step(heroId(), dir, t); return true; } finally { stepping = false; }
  };

  // Through a door (steps 891, 892): when it is shut (step 939: its lock line, or its own `until`, with its `shut` line if any)
  // nothing more; or, when it leads somewhere, a step onto it (`stepDir`, when he stands next to it in a straight line) and in.
  // Walking into a door, A on a door and walking into the wall beside one all come here.
  const throughDoor = async (m, doorName, stepDir) => {
    const d = m.doors[doorName];
    const shut = shutBy(m, 'door', doorName, engine.state, engine.content);
    if (shut) {
      if (shut.steps.length > 0) await runScript(shut.steps);
      return;
    }
    if (d.to) {
      if (stepDir) await stepHero(stepDir);
      await enter(d.to, m.id);
    }
  };

  // The place's tune and loop (docs/designs/music/DESIGN.md, approved 2 Dec): from the story's sound table (core/story.js
  // soundsFor), worked out when Rowan can walk: at the end of entering a map and after each script, never while a script runs (a
  // travel inside a script waits for the script's end), and only once the walk has begun (`begin`, from New game and Continue once
  // the walking mode is pushed). A test's stand-in engine without audio: nothing.
  // A chapter cover starts the place's tune at once, script or not (placeSounds below; the author, 10 Dec: "change to the map
  // music the moment the chapter screen appears"), so the title's tune ends at the cover rather than when Rowan can first walk.
  let soundsLive = false;
  const applySounds = (now = false) => {
    if (!engine.audio || !engine.audio.music) return;
    if (!now && !soundsLive) return;
    if (!now && engine.runner && engine.runner.running()) return;
    const map = engine.map.current();
    if (!map) return;
    const s = soundsFor(engine.content.pack, map.id, engine.state);
    if (s.music !== undefined) engine.audio.music(s.music);
    engine.audio.loop(s.loop);
  };

  // Refresh function defined outside the return object so `enter` can call it. `entering` (step 944): the map was just entered, so
  // engine.people puts every wanderer back on their spot (design behaviour-pieces D7).
  const refresh = async (entering = false) => {
    const pack = engine.content.pack;
    const state = engine.state;
    const map = engine.map.current();
    if (!map) return;

    // 1. Set the solid blocks: the story's closed gates, and the map's blocks whose `until` is false (step 939).
    engine.map.setBlocks(closedOn(map, state, engine.content));
    // 1b. The map patches showing now (step 914: the east gate open once the road is)
    // (step 916) only where the map has patches: a test's stand-in map without setPatches walks on as before
    if (typeof engine.map.setPatches === 'function') await engine.map.setPatches(patchesOn(pack, map.id, state));

    // 2. Place people from the story. With engine.people (step 944, design behaviour-pieces D7) a place is a spawn point: standing
    // people are put as before, a wanderer keeps their live cell (systems/people.js). A test's stand-in engine without it puts
    // everyone through actors.setPlaces, as before.
    const places = placesOn(pack, map.id, state);
    const list = places.map(({ who, spot, facing, pose }) => {
      const cell = resolve(engine.content, map.id + '#' + spot);
      return { who, x: cell.x, y: cell.y, facing, pose };
    });
    // every sheet and picture this refresh needs, asked for together: one loader batch, not one a file (engine audit F7, 14 Dec)
    if (engine.actors.preload) await engine.actors.preload(list.map((p) => p.who), thingsOn(pack, map.id, state).map((t) => t.sprite));
    if (engine.people) {
      await engine.people.apply(places.map((p, i) => (p.walk ? { ...list[i], walk: p.walk } : list[i])), entering === true);
    } else {
      await engine.actors.setPlaces(list);
    }

    // 3. Place things from the story.
    const things = thingsOn(pack, map.id, state);
    await engine.actors.setThings(
      things.map(({ id, spot, sprite, solid }) => {
        const cell = resolve(engine.content, map.id + '#' + spot);
        return { id, x: cell.x, y: cell.y, sprite, solid };
      })
    );

    // 4. Set the light overlay.
    const overlayId = lightFor(pack, map.id, state);
    if (overlayId === null) {
      engine.fx.overlay(null);
    } else {
      const def = engine.content.overlays[overlayId];
      if (def === undefined) {
        throw new Error('overlay "' + overlayId + '" not found in content.overlays');
      }
      engine.fx.overlay(def);
    }

    // 5. The tune and the loop of the place.
    applySounds();
  };

  // After every script the walk runs (a thing's entry, a talk's script, a reply's do), the same four things: the triggers it queued
  // (the map a script travelled to) run now; places, things, blocks and light are worked out again; the HUD shows what a give or a
  // take changed (a talk can hand over gold or XP as well as a thing); and a script that travelled leaves the screen black (enter
  // does not fade in while a script runs), so it fades in here when it ends, as DESIGN 4.3 says ("or ends").
  // step 915: the first time Rowan talks to a person or looks at a thing he gains a little XP, once each (game.json xp_first:
  // {person, thing}; none: no XP). The talk or look names it; afterScript gives it, so the pop-up comes after the words.
  let firstPending = null;
  const firstXp = async () => {
    const f = firstPending;
    firstPending = null;
    if (!f) return;
    const per = ((engine.content.game || {}).xp_first || {})[f.kind];
    if (!(per > 0)) return;
    const seen = engine.state.seen;   // newState and the save check always give it (engine audit H5d)
    const firsts = seen.firsts || (seen.firsts = []);
    const key = f.kind + ':' + f.id;
    if (firsts.includes(key)) return;
    firsts.push(key);
    await engine.runner.run([{ give: [], xp: per }]);
  };

  // drain: false from approach(), which is itself played by triggers.drain(): draining again there would await the drain it runs
  // inside, and never return (two foes in sight queued on one step, the first fight lost: a black screen at home, the keys dead;
  // the author, 12 Dec, "Let's fix it"). The outer drain plays what is still queued.
  const afterScript = async ({ drain = true } = {}) => {
    await firstXp();
    if (drain && engine.triggers && !engine.runner.running() && engine.triggers.waiting() > 0) {
      await engine.triggers.drain();
    }
    await refresh();
    if (engine.hud) await engine.hud.refresh();
    if (engine.fx.isBlack() && !engine.runner.running()) await engine.fx.fade('in');
    await levelSheet();
  };

  // A script the walk runs on a press (a gate's, a lock's, a shut door's or exit's or block's line) and its after-work, together (engine
  // audit B5, 13 Dec: these ran with engine.runner.run alone: no HUD refresh, places or light, fade-in, drain or level sheet).
  const runScript = async (steps) => {
    await engine.runner.run(steps);
    await afterScript();
  };

  // After a level-up the character sheet opens by itself, once, with what rose marked (the author, 11 Dec: "The +N works if the
  // character sheet opens after a level up"; copies Pokémon's and Fire Emblem's level-up boxes). state.seen.level is the level the
  // sheet last showed, set from the hero's on entering a map when a save has none (enter).
  const levelSheet = async () => {
    const s = engine.state;
    const seen = s.seen;
    if (seen.level === undefined) { seen.level = s.hero.level; return; }
    if (s.hero.level <= seen.level || engine.runner.running() || !(engine.pages && engine.pages.openSheet)) return;
    const from = seen.level;
    seen.level = s.hero.level;
    await engine.pages.openSheet(engine, { from });
  };

  // A person who has seen the hero comes to him (docs/designs/npc-approach/DESIGN.md, approved 2 Dec; a trigger's `approach`, played
  // from systems/triggers.js): a ! over their head (systems/emote.js), they walk up beside him and both turn (actors.walkBeside), their
  // talk opens as A on them would (systems/converse.js), then they walk to the trigger's `then` (a place on this map) and its
  // `after` steps run. Copies Pokémon's
  // trainer approach (the "!", the walk until next to the player, the talk) and Tuxemon's char_move / char_face_char. The map is worked
  // out again (places, things) only after the walk off: the talk may change where they belong (Pella behind her bar once she has given
  // her mission) and they would vanish or jump before walking. Not on the map: nothing (their talk is still there for A).
  const approach = async (t) => {
    const who = t.approach;
    if (!engine.actors.where(who)) return;
    if (engine.fx.isBlack() && !engine.runner.running()) await engine.fx.fade('in');
    if (engine.people) await engine.people.settle(who);
    if (engine.emote) await engine.emote.show(who, '!');
    // no way to his side (engine audit B3, 13 Dec: "no path" was thrown through the drain, afterScript and press, and an `enter`
    // approach left the screen black): the talk plays from where they stand
    try {
      await engine.actors.walkBeside(who, heroId());
    } catch (e) {
      console.warn('approach "' + t.id + '": ' + e.message + '; the talk plays from where they stand');
    }
    const h = engine.actors.where(heroId());
    setAt(engine.state, engine.map.current().id, h.x, h.y, h.facing);
    const light = async () => { await firstXp(); if (engine.hud) await engine.hud.refresh(); };
    await talkTo(engine, who, { afterScript: light, first: (kind, id) => { firstPending = { kind, id }; } });
    if (t.then && engine.actors.where(who)) {
      const p = resolve(engine.content, t.then);
      if (p.map === engine.map.current().id) {
        try {
          await engine.actors.walkTo(who, p.x, p.y);
        } catch (e) {
          console.warn('approach "' + t.id + '": ' + e.message);   // no way there now: the places put them where they belong
        }
      }
    }
    // `after`: steps once the talk and the walk off are done (the author, 17 Dec: Hale's warning only the first time; a trigger's
    // `do` runs before the walk up, so a flag it set would already change the talk that opens)
    if (Array.isArray(t.after) && t.after.length) await engine.runner.run(t.after);
    await afterScript({ drain: false });
  };

  /**
   * Enter a map by reference 'map#name' or by a place object {map, x, y, facing}.
   * @param {string|object} ref – place reference like 'brindlemere#rowan' or {map, x, y, facing}.
   * @param {string|null} from – the map Rowan came from (kept for later).
   * @returns {Promise<void>}
   */
  const enter = async (ref, from) => {
    // busy nests (engine audit B1, 13 Dec): run inside a press's script (the rope down the shaft, travel, a fall, a storm scene),
    // enter gives back the busy it found instead of clearing it, or the rest of that script and its fade-in took held arrows as
    // steps, and steps then started inside steps for as long as the arrow was held
    _busyN++;
    // the level the sheet last showed starts at the hero's own, on a new game and on every load (levelSheet)
    const seen0 = engine.state.seen;
    if (seen0.level === undefined) seen0.level = engine.state.hero.level;
    pending = null;
    try {
      // Validate: must be a string or a place object {map, x, y, facing}.
      let mapName, p;
      if (typeof ref === 'string') {
        mapName = ref.split('#')[0];
      } else if (ref && typeof ref === 'object' && typeof ref.map === 'string' && Number.isInteger(ref.x) && Number.isInteger(ref.y)) {
        mapName = ref.map;
        p = { x: ref.x, y: ref.y, facing: ref.facing ?? 'down' };
      } else {
        throw new Error('not a place: ' + JSON.stringify(ref));
      }

      // A new visit to a map: people greet again (docs/designs/narration: the greeting on a visit's first talk, the short line after).
      engine.visit = (engine.visit || 0) + 1;

      // Fade out if the screen is not already black.
      if (!engine.fx.isBlack()) {
        await engine.fx.fade('out');
      }

      // Load the target map (must be before resolve for string refs).
      await engine.map.load(mapName);

      // Resolve the place: only needed for string refs (object refs have p already).
      if (typeof ref === 'string' && !p) {
        p = resolve(engine.content, ref);
      }

      // Refresh: set blocks, places, things, light (entering: wanderers back on their spots, step 944).
      await refresh(true);

      // Put the hero on the map.
      await engine.actors.put(heroId(), p.x, p.y, p.facing);

      // Update the game state.
      setAt(engine.state, mapName, p.x, p.y, p.facing);
      // the map is visited (design map-screen: the map on X colours the areas Rowan has been to)
      if (!Array.isArray(engine.state.visited)) engine.state.visited = [];
      if (!engine.state.visited.includes(mapName)) engine.state.visited.push(mapName);

      // The HUD shows the new place's name before the screen fades in (author, 27 Nov: "Location titles do not update immediately
      // when entering a new area").
      if (engine.hud) await engine.hud.refresh();

      // Fire the enter trigger.
      if (engine.triggers) {
        engine.triggers.fire('enter', { map: mapName, from });
        // Only drain if nothing else is running (travel inside a script must not wait).
        if (engine.triggers.waiting() > 0 && !engine.runner.running()) {
          await engine.triggers.drain();
          await refresh();
        }
      }

      // Fade in only if still black and nothing is running (a trigger script may have faded in already).
      if (engine.fx.isBlack() && !engine.runner.running()) {
        await engine.fx.fade('in');
      }
    } catch (e) {
      // a throw after the fade-out (a spot the map does not have) does not leave the screen black (engine audit B7); inside a script
      // the script's own failure is handled where it was started (input.js press)
      if (engine.fx.isBlack() && !engine.runner.running()) await engine.fx.fade('in').catch(() => {});
      throw e;
    } finally {
      _busyN--;
    }
  };

  /**
   * Handle an arrow key press: turn, step, door travel, gate lines.
   * @param {string} action – one of up, down, left, right, a, b, start.
   * @returns {Promise<void>}
   */
  const press = async (action) => {
    let onFreeCell = false;
    let fought = false; // a fight started on this step: running stops (V2SF used the test fixture's engine.ran, which the real engine lacks)
    // While busy nothing else starts (a drain here would run a script under a step or a fade); an arrow is kept only if Rowan is
    // mid-step (see `pending`).
    if (_busyN > 0) {
      if (stepping && DIRS.includes(action)) pending = action;
      return;
    }

    // A press while triggers wait: drain them and do nothing else.
    if (engine.triggers && engine.triggers.waiting() > 0 && !engine.runner.running()) {
      _busyN++;
      try { await afterScript(); } finally { _busyN--; }
      return;
    }

    // A on what the yellow arrow points at (step 890: systems/reach.js): a person, a thing with something to say (its first true entry,
    // step 601), a counter's keeper, or a door into a room (step 891).
    if (action === 'a') {
      _busyN++;
      try {
        const hero = engine.actors.where(heroId());
        if (!hero) return;
        const target = reachTarget(engine);
        if (!target) return;
        // A door: through it as walking into it would (its lock line, else in); a door next to him in a straight line is stepped onto
        if (target.kind === 'door') {
          const way = facingToward(hero, target.x, target.y);
          const m = engine.map.current();
          const next = Math.abs(target.x - hero.x) + Math.abs(target.y - hero.y) === 1;
          engine.actors.face(heroId(), way);
          await throughDoor(m, target.name, next ? way : null);
          return;
        }
        // He turns toward it (two cells off or on a diagonal: the larger axis)
        const way = facingToward(hero, target.x, target.y);
        if (way !== hero.facing) engine.actors.face(heroId(), way);
        const [dx, dy] = STEP[way];
        const tx = hero.x + dx;
        const ty = hero.y + dy;
        let o = target.kind === 'counter' ? null : engine.actors.at(target.x, target.y);
        // Nothing on a counter cell: the person behind that counter anywhere along it is talked to (A2, 27 Nov: "anywhere standing
        // next to the bar"). The counter is the connected run of counter cells holding the faced cell; the keeper stands on a cell next
        // to the run on its far side (a run cell + Rowan's facing, not itself a counter cell); of several, the nearest to the faced cell.
        if (target.kind === 'counter') {
          const m = engine.map.current();
          const run = new Set([`${tx},${ty}`]);
          const todo = [[tx, ty]];
          while (todo.length) {
            const [cx0, cy0] = todo.pop();
            for (const [nx, ny] of [[cx0 + 1, cy0], [cx0 - 1, cy0], [cx0, cy0 + 1], [cx0, cy0 - 1]]) {
              if (!run.has(`${nx},${ny}`) && counterAt(m, nx, ny)) { run.add(`${nx},${ny}`); todo.push([nx, ny]); }
            }
          }
          let best = null, bestD = Infinity;
          for (const key of run) {
            const [cx0, cy0] = key.split(',').map(Number);
            const fx = cx0 + dx, fy = cy0 + dy;
            if (run.has(`${fx},${fy}`)) continue;
            const p = engine.actors.at(fx, fy);
            const d = Math.abs(fx - tx) + Math.abs(fy - ty);
            if (p && p.kind === 'person' && p.id !== heroId() && d < bestD) { best = p; bestD = d; }
          }
          if (best) o = best;
        }
        if (!o) return;
        if (o.kind === 'person') {
          // A on a person (step 944): a wanderer first ends the step in progress (engine.people.settle), then the talk
          // (systems/converse.js, design behaviour-pieces D5): they turn to the hero unless their place keeps their facing; the
          // first talk is named here, and its XP given in afterScript (step 915).
          if (engine.people) await engine.people.settle(o.id);
          await talkTo(engine, o.id, { afterScript, first: (kind, id) => { firstPending = { kind, id }; } });
          return;
        }
        // o.kind === 'thing'
        const thing = engine.content.pack.things?.find((t) => t.id === o.id);
        if (!thing) return;
        const e = entryFor(thing, engine.state, engine.content.pack.quests);
        if (!e) return;
        firstPending = { kind: 'thing', id: thing.id };
        // Build one script from the entry.
        const script = [];
        if (e.choice) {
          if (e.ask) {
            // All pages, then choice under the ask.
            if (e.pages && e.pages.length > 0) {
              script.push({ say: e.pages });
            }
            script.push({ choice: e.choice, ask: e.ask });
          } else {
            // Pages but the last as say, last as ask.
            if (e.pages && e.pages.length > 1) {
              script.push({ say: e.pages.slice(0, -1) });
            }
            const lastPage = e.pages && e.pages.length > 0 ? e.pages[e.pages.length - 1] : null;
            script.push({ choice: e.choice, ask: lastPage });
          }
        } else {
          if (e.pages && e.pages.length > 0) {
            script.push({ say: e.pages });
          }
          if (e.do) {
            script.push(...e.do);
          }
        }
        await engine.runner.run(script);
        if (e.once) {
          markUsed(engine.state, thing.id);
        }
        await afterScript();
      } finally {
        _busyN--;
      }
      return;
    }

    // START: open the Start menu.
    if (action === 'start') {
      _busyN++;
      try {
        await engine.pages.openMenu(engine);
        // a wear trigger fired on the Gear page runs now, back on the map; then places, things and light, and the HUD (an item used
        // in the menu changes HP; the review-5 rule: every way back to the map refreshes it)
        await afterScript();
      } finally {
        _busyN--;
      }
      return;
    }

    // MAP (design map-screen): the map on X, when the game has a world file and the map page; else nothing
    if (action === 'map') {
      if (!engine.content.world || !engine.pages || typeof engine.pages.openWorldMap !== 'function') return;
      _busyN++;
      try {
        await engine.pages.openWorldMap(engine);
      } finally {
        _busyN--;
      }
      return;
    }

    const dir = DIRS.includes(action) ? action : null;
    if (!dir) return;

    _busyN++;
    try {
      const m = engine.map.current();
      const pack = engine.content.pack;
      const state = engine.state;
      const hero = engine.actors.where(heroId());
      if (!hero) return;

      const [dx, dy] = STEP[dir];
      const tx = hero.x + dx;
      const ty = hero.y + dy;

      // 1. Turn the hero to face the direction.
      engine.actors.face(heroId(), dir);
      setAt(state, m.id, hero.x, hero.y, dir);

      // 2. Door on the next cell?
      const doorName = doorAt(m, tx, ty);
      if (doorName) {
        const d = m.doors[doorName];
        // If door has a dir and it is not this arrow: nothing more.
        if (d.dir && d.dir !== dir) return;
        // Shut (step 939): the pack's lock line (noRoom = !d.to), or the door's own `until`, with its `shut` line if any.
        const shut = shutBy(m, 'door', doorName, state, engine.content);
        if (shut) {
          if (shut.steps.length > 0) await runScript(shut.steps);
          return;
        }
        // Door has a to: step onto it, then travel.
        if (d.to) {
          await stepHero(dir);
          await enter(d.to, m.id);
          return;
        }
        return;
      }

      // 3. Exit on the next cell?
      const exitName = exitAt(m, tx, ty);
      if (exitName) {
        // Shut (step 939): the story's gate, then the exit's own `until`.
        const closed = shutBy(m, 'exit', exitName, state, engine.content);
        if (closed) {
          if (closed.steps.length > 0) await runScript(closed.steps);
          return;
        }
        // Where it leads: the story's gate's `to`, else the exit's own (step 939); neither: "exit leads nowhere".
        const to = exitTo(m, exitName, engine.content);
        await stepHero(dir);
        await enter(to, m.id);
        return;
      }

      // 4. Solid cell? Block gates answer.
      if (engine.map.solid(tx, ty)) {
        // Beside a door (step 892, the author 29 Nov: "you can enter if you are at n, n-1 or n+1"): the wall in front of Rowan has a
        // door one cell to its side, and that door opens this way (its dir, or none): as if he stood in front of it (in, or its lock line).
        const side = dx === 0 ? [[tx - 1, ty], [tx + 1, ty]] : [[tx, ty - 1], [tx, ty + 1]];
        for (const [sx, sy] of side) {
          const name = doorAt(m, sx, sy);
          if (!name) continue;
          const d = m.doors[name];
          if (d.dir && d.dir !== dir) continue;
          await throughDoor(m, name, null);
          return;
        }
        // Check if the cell is inside a block whose gate is closed.
        for (const bname of Object.keys(m.blocks)) {
          const cells = m.blocks[bname].cells;
          if (cells.some((c) => c.x === tx && c.y === ty)) {
            const closed = shutBy(m, 'block', bname, state, engine.content);
            if (closed) {
              if (closed.steps.length > 0) await runScript(closed.steps);
            }
            return;
          }
        }
        return;
      }

      // 5. Someone or something solid there?
      const occupant = engine.actors.at(tx, ty);
      if (occupant && occupant.solid) {
        return;
      }

      // 6. Free cell: step and update state.
      onFreeCell = await stepHero(dir);
      setAt(state, m.id, tx, ty, dir);

      // 6b. A place that runs a script when he steps near it (a `reach` trigger; Pokémon's coord events, Solarus's sensor): someone who
      // has seen him comes to him (walk.approach). It ends the step: no encounter, no running on.
      if (engine.triggers) {
        const cellOf = (name) => { try { return resolve(engine.content, m.id + '#' + name); } catch (e) { return null; } };
        engine.triggers.fire('reach', { map: m.id, x: tx, y: ty, cellOf });
        if (engine.triggers.waiting() > 0 && !engine.runner.running()) {
          fought = true;
          await afterScript();
          return;
        }
      }

      // 7. Encounter check (encounters after a step in a zone).
      if (encountersOn && pack.encounters) {
        const zones = zonesAt(m, tx, ty);
        if (zones.length > 0) {
          const enc = encounterFor(pack, m.id, zones, state);
          if (enc !== null && engine.rng.chance(enc.rate)) {
            const foe = enc.foes[engine.rng.int(enc.foes.length)];
            fought = true;
            const levelBefore = state.hero.level;
            const result = await engine.battle.fight(foe, { backdrop: enc.backdrop ?? null });
            told(engine, { foe, result, levelBefore });
            // a lost fight may have moved him home: work the map out again, refresh the HUD (gold, XP), fade in if left black
            await afterScript();
          }
        }
      }
    } finally {
      _busyN--;
    }
    // Running on: chain the next step when on a free cell, still running, direction still held, no fight.
    if (!pending && onFreeCell && !fought && held('y') && held(dir)) {
      await press(dir);
    }
    // The arrow kept mid-step is taken only when the step was a plain step: after a fight or a foe in sight who came (fought) it is
    // dropped (engine audit B2, 13 Dec: in the tall grass nearly every step keeps one, so he stepped on by himself after each fight
    // and could roll another).
    if (pending) {
      const next = pending;
      pending = null;
      if (!fought) await press(next);
    }
  };

  /**
   * Enable or disable encounter checks after a step.
   * @param {boolean} on – true to enable, false to disable.
   */
  const encounters = (on) => { encountersOn = !!on; };

  // Enter the place a save holds (main.js continueGame, the hook's load; engine audit B8, 13 Dec): a save whose map the game no longer
  // has comes back from readSave as the start's {map, spot, x: null} and is entered as `map#spot` (enter threw "not a place" and the
  // player was stuck after the title); a saved cell that is no longer walkable (the map redrawn) falls back to the start spot.
  const enterSaved = async (at) => {
    const startAt = engine.content.game.start.at;
    if (!at || typeof at.map !== 'string') return enter(startAt, null);
    if (!Number.isInteger(at.x) || !Number.isInteger(at.y)) return enter(at.spot ? at.map + '#' + at.spot : startAt, null);
    const m = await loadMap(engine.content, at.map, engine.screen.getJson);
    const k = kindAt(m, at.x, at.y);
    if (k === 'solid' || k === 'water') {
      console.warn('the saved cell ' + at.map + ' ' + at.x + ',' + at.y + ' is not walkable now: the start spot');
      return enter(startAt, null);
    }
    return enter(at, null);
  };

  return {
    /** Input stack entry: arrow keys / actions. */
    mode: { name: 'walk', press: press, busy: () => _busyN > 0, resumed: () => { if (engine.hud) engine.hud.show(true); } },

    /** Re-evaluate what the story says for the current map. */
    refresh: refresh,

    /** Enter the place a save holds (a dropped map or a cell no longer walkable: the start). */
    enterSaved: enterSaved,

    /**
     * Enter a map by reference 'map#name'.
     * @param {string} ref – place reference like 'brindlemere#rowan'.
     * @param {string|null} from – the map Rowan came from (kept for later).
     * @returns {Promise<void>}
     */
    enter: enter,

    /** The walk has begun (the walking mode is pushed): the place's tune and loop play from now on (docs/designs/music). */
    begin: () => { soundsLive = true; applySounds(); },
    /** The place's tune and loop now, even inside a script and before the walk has begun (a chapter cover, pages/reader.js). */
    placeSounds: () => applySounds(true),
    /** Whether the walk mode is currently busy (entering or a step in progress). */
    busy: () => _busyN > 0,

    /** Enable or disable encounter checks after a step. */
    encounters: encounters,

    /** A person who has seen the hero comes to him: a trigger with `approach` (systems/triggers.js). */
    approach: approach,
  };
}
