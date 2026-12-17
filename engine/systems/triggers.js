/** systems/triggers.js – scripts with no key press. A trigger with `approach: <person>` is played by the walk (walk.approach) after
 * its script: the person's ! , their walk up to the hero, their talk, their walk off (docs/designs/npc-approach/DESIGN.md). */

import { triggersFor } from '../core/story.js';
import { markUsed } from '../core/state.js';

/**
 * Create the trigger queue for *engine*.
 * Returns { fire, drain, waiting }.
 */
export function createTriggers(engine) {
  const queue = [];
  let currentDrain = null;

  return {
    fire(kind, detail) {
      const pack = engine.content.pack;
      const state = engine.state;
      const matches = triggersFor(pack, kind, detail, state);
      for (const trigger of matches) {
        let script = trigger.do;
        // a person who comes to the hero (`approach`, docs/designs/npc-approach/DESIGN.md): the walk plays it after the script. It is
        // used up when it plays, with the person there (drain), not here (engine audit B3, 13 Dec: two foes in sight queued on one
        // step, the first fight lost, Rowan home: the second found nobody and was spent for good). Queued once at a time.
        if (trigger.approach) {
          if (!queue.some((q) => q && q.approach && q.approach.id === trigger.id)) queue.push({ script: script || [], approach: trigger });
          continue;
        }
        // a once trigger with no id (the pack check names it) is not marked: the save keeps only ids (engine audit D1)
        if (trigger.once && trigger.id) {
          markUsed(state, trigger.id);
        }
        if (!script) {
          script = pack.scenes[trigger.run];
          if (script === undefined) {
            throw new Error('trigger "' + trigger.id + '" has no script: "' + trigger.run + '"');
          }
        }
        queue.push(script);
      }
    },

    drain() {
      if (currentDrain) {
        return currentDrain;
      }
      // nothing queued: runNext would end before its first await and clear currentDrain before it is set, which then kept the
      // finished promise for good and every later drain played nothing (found 16 Dec by r135; the walk only drains when waiting()).
      if (queue.length === 0) return Promise.resolve();
      const runNext = async () => {
        // finally: a script that throws must not leave this drain in place, or every later drain() would hand back the same
        // rejected promise, the queue would never empty and the walk (which drains on every press while scripts wait) would lock.
        try {
          while (queue.length > 0) {
            const item = queue.shift();
            if (item && item.approach) {
              // not on this map now (he woke at home after the first one's fight): kept for when he meets them
              if (!engine.actors.where(item.approach.approach)) continue;
              if (item.approach.once && item.approach.id) markUsed(engine.state, item.approach.id);
              if (item.script.length) await engine.runner.run(item.script);
              await engine.walk.approach(item.approach);
            } else {
              await engine.runner.run(item);
            }
          }
        } finally {
          currentDrain = null;
        }
      };
      currentDrain = runNext();
      return currentDrain;
    },

    waiting() {
      return queue.length;
    },
  };
}
