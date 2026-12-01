/** systems/people.js – the people of the map: put where their places say, and the wanderers' steps (step 943, design behaviour-pieces D6, D7). */

// A place is a spawn point (Solarus: the map file makes an entity at its spot when the map loads, and after that its position is its
// own; Tuxemon: `create_npc` at map load, `char_wander` moves the live NPC, the save holds no map objects). So:
// - a standing person (no `walk`) is put where the place says on every apply, as actors.setPlaces always did (after a talk they turn
//   back to the place's facing);
// - a wanderer (`walk: {wander: <zone>}`, Tuxemon's `char_wander`) is put on the place's spot only when new on the map, when the place
//   entry differs from the one last applied, or on entering the map; otherwise they keep their live cell and facing;
// - a person with no true entry leaves, as before. Where a wanderer stands is not saved.
// A wanderer waits a pause drawn from cast.json `wander.pause_ms: [min, max]`, then steps one cell (config.js WALK_MS) to a free cell of
// its zone (core/wander.js), with its own random numbers (seed: core/wander.js seedFor), never the game's. It steps only while the hero
// walks freely: not while the walk is busy, a script runs, or another mode (a page, a talk, a battle, the title) is on top.
// Drawing stays systems/actors.js's: this file only asks it to put, step and say where people are.

import { makeRng } from '../core/rng.js';
import { seedFor, zoneCells, nextStep } from '../core/wander.js';
import { doorAt, exitAt } from '../core/tiled.js';

const AHEAD = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/**
 * Create the people system.
 * @param {object} engine – content (cast), config (WALK_MS), clock, map, actors; read when used: walk, runner, input.
 * @returns {{apply: function, settle: function, moving: function, wanderers: function}}
 */
export function createPeople(engine) {
  const applied = new Map();   // wanderer -> the place entry last applied (as text)
  const loops = new Map();     // wanderer -> its loop's token {alive}
  const steps = new Map();     // wanderer -> the promise of the step in progress
  let lastMap = null;
  let applying = false;

  const heroId = () => engine.content.cast.hero.id;
  const keyOf = (e) => JSON.stringify([e.x, e.y, e.facing ?? null, e.pose ?? null, e.walk]);

  // The pause between two steps (cast.json `wander.pause_ms`); no number is written here (D6)
  const pauseRange = () => {
    const w = engine.content.cast.wander;
    const p = w && w.pause_ms;
    if (!Array.isArray(p) || p.length !== 2 || !p.every((n) => Number.isInteger(n) && n >= 0) || p[1] < p[0]) {
      throw new Error('a person wanders, and cast.json has no wander.pause_ms [min, max] (whole ms, min <= max): ' + JSON.stringify(w));
    }
    return p;
  };

  // The hero walks freely: no step, enter or fade of the walk, no script, and the walk is the top mode (D6)
  const mayStep = () => {
    if (applying) return false;
    if (!engine.walk || engine.walk.busy()) return false;
    if (engine.runner && engine.runner.running()) return false;
    const top = engine.input && engine.input.top ? engine.input.top() : null;
    return !!top && top === engine.walk.mode;
  };

  // Where the wanderer steps now (core/wander.js), or null: a walkable cell of its zone with nobody and nothing on it, not a door or
  // an exit, not the hero's cell (while he walks, actors.step has already moved him to his next cell) nor the one he faces
  const decide = (who, walk, rng) => {
    const map = engine.map.current();
    const me = engine.actors.where(who);
    if (!map || !me) return null;
    const hero = engine.actors.where(heroId());
    const ahead = hero ? AHEAD[hero.facing] : null;
    const faced = ahead ? { x: hero.x + ahead[0], y: hero.y + ahead[1] } : null;
    const isFree = (x, y) => !engine.map.solid(x, y) && !engine.actors.at(x, y) && !doorAt(map, x, y) && !exitAt(map, x, y);
    return nextStep(me, zoneCells(map, walk.wander), isFree, hero ? { x: hero.x, y: hero.y } : null, faced, rng);
  };

  const stop = (who) => {
    const t = loops.get(who);
    if (t) t.alive = false;
    loops.delete(who);
  };

  // One wanderer's loop: a pause, then (when it may) one step; until stopped (left the map, re-put, or no longer a wanderer)
  const wander = async (who, walk, token, mapId) => {
    const rng = makeRng(seedFor(mapId, who));
    while (token.alive) {
      const [lo, hi] = pauseRange();
      await engine.clock.after(lo + rng.int(hi - lo + 1));
      if (!token.alive || !mayStep()) continue;
      const way = decide(who, walk, rng);
      if (!way) continue;
      // The free check above and the step are in this one tick, with no wait between them: actors.step moves the wanderer's cell at
      // once, so that cell is taken before anything else looks (D6; the hero's press does the same)
      const step = engine.actors.step(who, way, engine.config.WALK_MS);
      steps.set(who, step);
      try { await step; } finally { if (steps.get(who) === step) steps.delete(who); }
    }
  };

  /** Resolves when `who`'s step in progress has ended (at once when they are not stepping). Never rejects. */
  const settle = (who) => (steps.get(who) || Promise.resolve()).then(() => {}, () => {});

  /**
   * Put the people of the current map (D7). `list`: [{who, x, y, facing, pose, walk?}] (walk.refresh's places, cells resolved).
   * `entering`: the map was just entered (every wanderer back on their spot). Returns actors.setPlaces' own promise when no one is
   * mid-step, so a refresh takes exactly as long as it did with setPlaces (the HUD's refreshes after a page are timed against it).
   */
  function apply(list, entering = false) {
    applying = true;
    // no one is mid-step while people are put
    if (steps.size > 0) return Promise.all([...steps.keys()].map(settle)).then(() => place(list, entering));
    return place(list, entering);
  }

  /** apply's work once no one is mid-step: the puts worked out at once, then actors.setPlaces; the new loops start when it ends. */
  function place(list, entering) {
    let out, wanderers, mapId;
    try {
      const map = engine.map.current();
      mapId = map ? map.id : null;
      if (entering === true || mapId !== lastMap) {
        for (const who of [...loops.keys()]) stop(who);
        applied.clear();
        lastMap = mapId;
      }
      out = []; wanderers = [];
      for (const e of list) {
        const put = { who: e.who, x: e.x, y: e.y, facing: e.facing, pose: e.pose };
        if (!e.walk) {
          stop(e.who);
          applied.delete(e.who);
          out.push(put);
          continue;
        }
        const key = keyOf(e), live = engine.actors.where(e.who);
        if (applied.get(e.who) === key && live) {
          out.push({ ...put, x: live.x, y: live.y, facing: live.facing });
        } else {
          stop(e.who);
          applied.set(e.who, key);
          out.push(put);
        }
        wanderers.push(e);
      }
      const listed = new Set(list.map((e) => e.who));
      for (const who of [...applied.keys()]) if (!listed.has(who)) { stop(who); applied.delete(who); }
      if (wanderers.length) pauseRange();
    } catch (err) {
      applying = false;
      return Promise.reject(err);
    }
    const done = Promise.resolve(engine.actors.setPlaces(out));
    done.then(() => {
      applying = false;
      for (const e of wanderers) {
        if (loops.has(e.who)) continue;
        const token = { alive: true };
        loops.set(e.who, token);
        wander(e.who, e.walk, token, mapId).catch((err) => console.error(err));
      }
    }, () => { applying = false; });
    return done;
  }

  return {
    apply,
    settle,
    /** Whether a wanderer is mid-step. */
    moving: () => steps.size > 0,
    /** The wanderers walking on this map now, by id. */
    wanderers: () => [...loops.keys()],
  };
}
