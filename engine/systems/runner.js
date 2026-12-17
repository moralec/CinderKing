/** Step 580: script runner — run a list of command objects one after another. */

/**
 * Create a runner. `handlers` maps command words to async (step) => ... functions.
 * `cond` is a predicate on the when-object (used from step 581).
 * `input` is optional (used from step 582).
 * Returns {run, running, mode, inPlace}. inPlace(steps) runs steps with this table and conditions at once, in whatever run is
 * going on (a command's branch: main.js battle), never queued (engine audit B4).
 */
/** The words the runner plays itself (a branch, a scene, a question's replies); every other word is a handler's (systems/handlers.js).
 * With the handlers' words they are the schema file's commands (engine audit H8; review test r122). */
export const RUNNER_WORDS = Object.freeze(['if', 'run', 'choice']);

export function createRunner(handlers, cond, input) {
  let running_ = false;
  let queue_ = [];

  const mode = {
    name: 'script',
    press() {},
    busy() { return running_; },
  };

  function running() {
    return running_;
  }

  async function runInPlace(steps) {
    for (const step of steps) {
      const word = Object.keys(step)[0];
      if (word === 'if') {
        await runIf(step);
      } else if (word === 'run') {
        await runRun(step);
      } else if (word === 'choice') {
        await runChoice(step);
      } else {
        const handler = handlers[word];
        if (!handler) {
          throw new Error('unknown command: "' + word + '"');
        }
        await handler(step);
      }
    }
  }

  async function runIf(step) {
    if (cond(step.if)) {
      if (step.do) {
        await runInPlace(step.do);
      }
    } else {
      if (step.else) {
        await runInPlace(step.else);
      }
    }
  }

  async function runRun(step) {
    const sceneSteps = await handlers.scene(step.run);
    // A scene id the pack does not have would otherwise fail later as "undefined is not iterable", naming nothing.
    if (!Array.isArray(sceneSteps)) throw new Error('unknown scene: "' + step.run + '"');
    await runInPlace(sceneSteps);
  }

  async function runChoice(step) {
    const shown = step.choice.filter((reply) => !reply.when || cond(reply.when));
    const i = await handlers.choice(step, shown);
    if (!Number.isInteger(i) || i < 0 || i >= shown.length) {
      throw new Error('choice out of range: ' + i);
    }
    if (shown[i].do) {
      await runInPlace(shown[i].do);
    }
  }

  async function runNext() {
    const item = queue_.shift();
    if (!item) return;
    if (!running_) {
      running_ = true;
      if (input) input.push(mode);
    }
    try {
      await runInPlace(item.steps);
      item.resolve();
    } catch (e) {
      item.reject(e);
    } finally {
      if (queue_.length === 0) {
        // not running first: a pop that throws must not leave running_ true and every later run queued for ever (engine audit B7)
        running_ = false;
        if (input) input.pop(mode);
      }
      if (queue_.length > 0) {
        runNext();
      }
    }
  }

  async function run(steps) {
    if (!Array.isArray(steps)) {
      throw new Error('not a script: ' + JSON.stringify(steps));
    }

    return new Promise((resolve, reject) => {
      queue_.push({ steps, resolve, reject });
      if (!running_) {
        runNext();
      }
    });
  }

  return { run, running, mode, inPlace: runInPlace };
}
