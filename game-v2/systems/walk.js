/** systems/walk.js – the walking mode (step 540: enter, refresh, busy, mode). */

import { placesOn, thingsOn, gateFor, lockFor, closedBlocks, lightFor } from '../core/story.js';
import { doorAt, exitAt } from '../core/tiled.js';
import { resolve } from '../core/content.js';
import { setAt } from '../core/state.js';

/**
 * Create the walking mode object.
 * @param {object} engine – the engine object with map, actors, fx, content, state, runner.
 * @returns {{mode, enter, refresh, busy}}
 */
export function createWalk(engine) {
  let _busy = false;
  // A held arrow repeats every REPEAT_MS, which is shorter than a step (WALK_MS), so its repeats arrive while Rowan is still walking.
  // Dropping them made him stop on every tile until the next repeat; the last arrow pressed during a step is kept and taken as soon
  // as the step ends, so a held arrow walks without a stop. Only during a step: a press during a fade or a line is not kept, and an
  // enter forgets it, so Rowan never walks straight back out of a door he has just come through.
  let stepping = false;
  let pending = null;
  const stepRowan = async (dir) => {
    stepping = true;
    try { await engine.actors.step('rowan', dir); } finally { stepping = false; }
  };

  // Refresh function defined outside the return object so `enter` can call it.
  const refresh = async () => {
    const pack = engine.content.pack;
    const state = engine.state;
    const map = engine.map.current();
    if (!map) return;

    // 1. Set the solid blocks from closed gates.
    engine.map.setBlocks(closedBlocks(pack, map.id, state));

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

  /**
   * Enter a map by reference 'map#name'.
   * @param {string} ref – place reference like 'brindlemere#rowan'.
   * @param {string|null} from – the map Rowan came from (kept for later).
   * @returns {Promise<void>}
   */
  const enter = async (ref, from) => {
    _busy = true;
    pending = null;
    try {
      const mapName = ref.split('#')[0];

      // Fade out if the screen is not already black.
      if (!engine.fx.isBlack()) {
        await engine.fx.fade('out');
      }

      // Load the target map.
      await engine.map.load(mapName);

      // Refresh: set blocks, places, things, light.
      await refresh();

      // Resolve the place reference to {map, x, y, facing}.
      const p = resolve(engine.content, ref);

      // Put Rowan on the map.
      await engine.actors.put('rowan', p.x, p.y, p.facing);

      // Update the game state.
      setAt(engine.state, mapName, p.x, p.y, p.facing);

      // Fade in.
      await engine.fx.fade('in');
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
    // a, b, start do nothing in this part.
    const dir = ['up', 'down', 'left', 'right'].includes(action) ? action : null;
    if (!dir) return;

    // While busy, the press is kept only if Rowan is mid-step (see `pending`).
    if (_busy) {
      if (stepping) pending = dir;
      return;
    }

    _busy = true;
    try {
      const m = engine.map.current();
      const pack = engine.content.pack;
      const state = engine.state;
      const rowan = engine.actors.where('rowan');
      if (!rowan) return;

      const dx = { left: -1, right: 1, up: 0, down: 0 }[dir];
      const dy = { up: -1, down: 1, left: 0, right: 0 }[dir];
      const tx = rowan.x + dx;
      const ty = rowan.y + dy;

      // 1. Turn Rowan to face the direction.
      engine.actors.face('rowan', dir);
      setAt(state, m.id, rowan.x, rowan.y, dir);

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
          await stepRowan(dir);
          await enter(d.to, m.id);
          return;
        }
        return;
      }

      // 3. Exit on the next cell?
      const exitName = exitAt(m, tx, ty);
      if (exitName) {
        const line = gateFor(pack, m.id, exitName, state);
        if (line) {
          await engine.runner.run([{ say: [line] }]);
          return;
        }
        // Look up the gate to find the to target.
        const gate = (pack.gates || []).find((g) => g.map === m.id && g.exit === exitName);
        if (!gate || !gate.to) {
          throw new Error('exit leads nowhere: "' + m.id + '#' + exitName + '"');
        }
        await stepRowan(dir);
        await enter(gate.to, m.id);
        return;
      }

      // 4. Solid cell? Block gates answer.
      if (engine.map.solid(tx, ty)) {
        // Check if the cell is inside a block whose gate is closed.
        for (const bname of Object.keys(m.blocks)) {
          const cells = m.blocks[bname].cells;
          if (cells.some((c) => c.x === tx && c.y === ty)) {
            const line = gateFor(pack, m.id, bname, state);
            if (line) {
              await engine.runner.run([{ say: [line] }]);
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
      await stepRowan(dir);
      setAt(state, m.id, tx, ty, dir);
    } finally {
      _busy = false;
    }
    if (pending) {
      const next = pending;
      pending = null;
      await press(next);
    }
  };

  return {
    /** Input stack entry: arrow keys / actions. */
    mode: { name: 'walk', press: press },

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
  };
}
