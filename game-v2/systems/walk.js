/** systems/walk.js – the walking mode (step 540: enter, refresh, busy, mode). */

import { placesOn, thingsOn, gateAt, lockFor, closedBlocks, patchesOn, lightFor, entryFor, talkFor, lineFor, repliesFor, encounterFor } from '../core/story.js';
import { derive } from '../core/hero.js';
import { doorAt, exitAt, zonesAt, counterAt } from '../core/tiled.js';
import { resolve } from '../core/content.js';
import { reachTarget, facingToward } from './reach.js';
import { setAt, markUsed, turn, setTurn, markAsked } from '../core/state.js';

// What a closed gate does when Rowan steps at it (card V2GD, the author 30 Nov: the chapter's cover waits until Rowan leaves for the
// graveyard): its `do` (script commands) when it has some, else its line, said by its `who` when it names one. A closed gate with
// neither answers nothing (as before: the exit is then travelled).
const gateDoes = (g) => !!g && ((Array.isArray(g.do) && g.do.length > 0) || !!g.line);
const gateSteps = (g) => (Array.isArray(g.do) && g.do.length > 0)
  ? g.do
  : [g.who ? { say: [g.line], who: g.who, mood: g.mood ?? null } : { say: [g.line] }];

/**
 * Create the walking mode object.
 * @param {object} engine – the engine object with map, actors, fx, content, state, runner.
 * @returns {{mode, enter, refresh, busy}}
 */
export function createWalk(engine) {
  let _busy = false;
  let encountersOn = true;
  // A held arrow repeats every REPEAT_MS, which is shorter than a step (WALK_MS), so its repeats arrive while Rowan is still walking.
  // Dropping them made him stop on every tile until the next repeat; the last arrow pressed during a step is kept and taken as soon
  // as the step ends, so a held arrow walks without a stop. Only during a step: a press during a fade or a line is not kept, and an
  // enter forgets it, so Rowan never walks straight back out of a door he has just come through.
  let stepping = false;
  let pending = null;
  // B held on the map: run (twice the walking speed, WALK_MS / 2). No input or no down(): walking pace. engine.input is optional
  // here: the walk's own engine contract (map, actors, fx, content, state, runner) does not include it (the step and review fixtures).
  const held = (k) => !!(engine.input && engine.input.down && engine.input.down(k));
  // The hero's id (step 918): the cast's, read when it is used, never a game's name
  const heroId = () => engine.content.cast.hero.id;
  const stepHero = async (dir) => {
    const isRun = held('b');
    const t = isRun ? engine.config.WALK_MS / 2 : undefined;
    stepping = true;
    try { await engine.actors.step(heroId(), dir, t); return true; } finally { stepping = false; }
  };

  // Through a door (steps 891, 892): its lock line, or, when it leads somewhere, a step onto it (`stepDir`, when he stands next to it
  // in a straight line) and in. Walking into a door, A on a door and walking into the wall beside one all come here.
  const throughDoor = async (m, doorName, stepDir) => {
    const d = m.doors[doorName];
    const line = lockFor(engine.content.pack, m.id + '#' + doorName, engine.state, !d.to);
    if (line) {
      await engine.runner.run([{ say: [line] }]);
      return;
    }
    if (d.to) {
      if (stepDir) await stepHero(stepDir);
      await enter(d.to, m.id);
    }
  };

  // Refresh function defined outside the return object so `enter` can call it.
  const refresh = async () => {
    const pack = engine.content.pack;
    const state = engine.state;
    const map = engine.map.current();
    if (!map) return;

    // 1. Set the solid blocks from closed gates.
    engine.map.setBlocks(closedBlocks(pack, map.id, state));
    // 1b. The map patches showing now (step 914: the east gate open once the road is)
    // (step 916) only where the map has patches: a test's stand-in map without setPatches walks on as before
    if (typeof engine.map.setPatches === 'function') await engine.map.setPatches(patchesOn(pack, map.id, state));

    // 2. Place people from the story.
    const places = placesOn(pack, map.id, state);
    await engine.actors.setPlaces(
      places.map(({ who, spot, facing, pose }) => {
        const cell = resolve(engine.content, map.id + '#' + spot);
        return { who, x: cell.x, y: cell.y, facing, pose };
      })
    );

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
    const seen = engine.state.seen || (engine.state.seen = { covers: [], lines: {} });
    const firsts = seen.firsts || (seen.firsts = []);
    const key = f.kind + ':' + f.id;
    if (firsts.includes(key)) return;
    firsts.push(key);
    await engine.runner.run([{ give: [], xp: per }]);
  };

  const afterScript = async () => {
    await firstXp();
    if (engine.triggers && !engine.runner.running() && engine.triggers.waiting() > 0) {
      await engine.triggers.drain();
    }
    await refresh();
    if (engine.hud) await engine.hud.refresh();
    if (engine.fx.isBlack() && !engine.runner.running()) await engine.fx.fade('in');
  };

  /**
   * Enter a map by reference 'map#name' or by a place object {map, x, y, facing}.
   * @param {string|object} ref – place reference like 'brindlemere#rowan' or {map, x, y, facing}.
   * @param {string|null} from – the map Rowan came from (kept for later).
   * @returns {Promise<void>}
   */
  const enter = async (ref, from) => {
    _busy = true;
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

      // Refresh: set blocks, places, things, light.
      await refresh();

      // Put the hero on the map.
      await engine.actors.put(heroId(), p.x, p.y, p.facing);

      // Update the game state.
      setAt(engine.state, mapName, p.x, p.y, p.facing);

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
    } finally {
      _busy = false;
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
    if (_busy) {
      if (stepping && ['up', 'down', 'left', 'right'].includes(action)) pending = action;
      return;
    }

    // A press while triggers wait: drain them and do nothing else.
    if (engine.triggers && engine.triggers.waiting() > 0 && !engine.runner.running()) {
      _busy = true;
      try { await afterScript(); } finally { _busy = false; }
      return;
    }

    // A on what the yellow arrow points at (step 890: systems/reach.js): a person, a thing with something to say (its first true entry,
    // step 601), a counter's keeper, or a door into a room (step 891).
    if (action === 'a') {
      _busy = true;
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
        const dx = { left: -1, right: 1, up: 0, down: 0 }[way];
        const dy = { up: -1, down: 1, left: 0, right: 0 }[way];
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
          // A on a person: run their talk
          const who = o.id;
          const pack = engine.content.pack;
          const state = engine.state;
          // 1. Turn to face the hero (opposite of his facing)
          const hero = engine.actors.where(heroId());
          const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' }[hero.facing];
          engine.actors.face(who, opposite);
          // 2. Their first true talk
          const t = talkFor(pack, who, state);
          if (!t) return;
          firstPending = { kind: 'person', id: who };
          // 3. Plain lines (turn: true): one page per press
          if (t.turn) {
            const { page, mood, next } = lineFor(t, turn(state, who));
            setTurn(state, who, next);
            await engine.runner.run([{ say: [page], who, mood }]);
            await afterScript();
            return;
          }
          // 4. No replies: greeting + do
          if (!t.replies || t.replies.length === 0) {
            const script = [{ say: t.greet, who, mood: t.mood ?? null }];
            if (t.do) { script.push(...t.do); }
            await engine.runner.run(script);
            await afterScript();
            return;
          }
          // 5. Replies: loop until leave or no shown replies
          let pages = t.greet;
          let mood = t.mood ?? null;
          while (true) {
            const shown = repliesFor(t, state, pack.quests);
            if (shown.length === 0) {
              await engine.talk.say(pages, who, mood);
              break;
            }
            if (pages.length > 1) {
              await engine.talk.say(pages.slice(0, -1), who, mood);
            }
            const ask = pages.length > 0 ? pages[pages.length - 1] : null;
            const i = await engine.talk.choose(ask, shown.map((r) => r.say), who, mood);
            const r = shown[i];
            // Mark the reply asked if it has an id and once or then (step 823).
            if (typeof r.id === 'string' && (r.once || r.then)) {
              markAsked(state, r.id);
            }
            if (r.leave || r.do) {
              let sayResult;
              if (r.pages && r.pages.length > 0) {
                sayResult = r.skip
                  ? await engine.talk.say(r.pages, who, r.mood ?? null, {skip: true})
                  : await engine.talk.say(r.pages, who, r.mood ?? null);
              }
              if (r.skip && sayResult === false) {
                break;
              }
              if (r.do) {
                await engine.runner.run(r.do);
                await afterScript();
              }
              if (r.leave) break;
              pages = [t.greet[t.greet.length - 1]];
              mood = t.mood ?? null;
            } else {
              if (r.pages && r.pages.length > 0) {
                pages = r.pages;
                mood = r.mood ?? null;
              } else {
                pages = [t.greet[t.greet.length - 1]];
                mood = t.mood ?? null;
              }
            }
          }
          await afterScript();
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
        _busy = false;
      }
      return;
    }

    // START: open the Start menu.
    if (action === 'start') {
      _busy = true;
      try {
        await engine.pages.openMenu(engine);
        // a wear trigger fired on the Gear page runs now, back on the map; then places, things and light, and the HUD (an item used
        // in the menu changes HP; the review-5 rule: every way back to the map refreshes it)
        await afterScript();
      } finally {
        _busy = false;
      }
      return;
    }

    const dir = ['up', 'down', 'left', 'right'].includes(action) ? action : null;
    if (!dir) return;

    _busy = true;
    try {
      const m = engine.map.current();
      const pack = engine.content.pack;
      const state = engine.state;
      const hero = engine.actors.where(heroId());
      if (!hero) return;

      const dx = { left: -1, right: 1, up: 0, down: 0 }[dir];
      const dy = { up: -1, down: 1, left: 0, right: 0 }[dir];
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
        // Ask the pack for a lock line (noRoom = !d.to).
        const line = lockFor(pack, m.id + '#' + doorName, state, !d.to);
        if (line) {
          await engine.runner.run([{ say: [line] }]);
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
        const closed = gateAt(pack, m.id, exitName, state);
        if (gateDoes(closed)) {
          await engine.runner.run(gateSteps(closed));
          // a gate's `do` may set flags that open or close gates: work the blocks and people out again
          if (Array.isArray(closed.do) && closed.do.length > 0) await refresh();
          return;
        }
        // Look up the gate to find the to target.
        const gate = (pack.gates || []).find((g) => g.map === m.id && g.exit === exitName);
        if (!gate || !gate.to) {
          throw new Error('exit leads nowhere: "' + m.id + '#' + exitName + '"');
        }
        await stepHero(dir);
        await enter(gate.to, m.id);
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
            const closed = gateAt(pack, m.id, bname, state);
            if (gateDoes(closed)) {
              await engine.runner.run(gateSteps(closed));
              if (Array.isArray(closed.do) && closed.do.length > 0) await refresh();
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
      fought = false;
      onFreeCell = await stepHero(dir);
      setAt(state, m.id, tx, ty, dir);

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
            if (result === 'won') engine.triggers.fire('win', { foe });
            if (state.hero.level > levelBefore) engine.triggers.fire('level', { level: state.hero.level });
            if (result !== 'lost') {
              const maxHp = derive(state.hero, engine.content.items, engine.content.srd.rules).maxHp;
              if ((state.hero.hp ?? maxHp) * 2 <= maxHp) engine.triggers.fire('hurt', {});
            }
            // a lost fight may have moved him home: work the map out again, refresh the HUD (gold, XP), fade in if left black
            await afterScript();
          }
        }
      }
    } finally {
      _busy = false;
    }
    // Running on: chain the next step when on a free cell, still running, direction still held, no fight.
    if (!pending && onFreeCell && !fought && held('b') && held(dir)) {
      await press(dir);
    }
    if (pending) {
      const next = pending;
      pending = null;
      await press(next);
    }
  };

  /**
   * Enable or disable encounter checks after a step.
   * @param {boolean} on – true to enable, false to disable.
   */
  const encounters = (on) => { encountersOn = !!on; };

  return {
    /** Input stack entry: arrow keys / actions. */
    mode: { name: 'walk', press: press, busy: () => _busy, resumed: () => { if (engine.hud) engine.hud.show(true); } },

    /** Re-evaluate what the story says for the current map. */
    refresh: refresh,

    /**
     * Enter a map by reference 'map#name'.
     * @param {string} ref – place reference like 'brindlemere#rowan'.
     * @param {string|null} from – the map Rowan came from (kept for later).
     * @returns {Promise<void>}
     */
    enter: enter,

    /** Whether the walk mode is currently busy (entering or a step in progress). */
    busy: () => _busy,

    /** Enable or disable encounter checks after a step. */
    encounters: encounters,
  };
}
