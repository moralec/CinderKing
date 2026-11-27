/** systems/triggers.js – scripts with no key press. */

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
        if (trigger.once) {
          markUsed(state, trigger.id);
        }
        let script = trigger.do;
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
      const runNext = async () => {
        // finally: a script that throws must not leave this drain in place, or every later drain() would hand back the same
        // rejected promise, the queue would never empty and the walk (which drains on every press while scripts wait) would lock.
        try {
          while (queue.length > 0) {
            const script = queue.shift();
            await engine.runner.run(script);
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
