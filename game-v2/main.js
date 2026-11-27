// main.js part 1: boot the engine to an empty walking mode (page D37).
// The coordinator — starts everything in order, holds no rule or drawing of its own.
import * as config from './config.js';
import { makeClock } from './core/clock.js';
import { boot } from './gfx/screen.js';
import { createText } from './gfx/text.js';
import { createDraw } from './gfx/draw.js';
import { createFx } from './gfx/fx.js';
import { createInput } from './input.js';
import { installHook } from './hook.js';

// onFrame: called every frame by the screen; ticks the clock and polls input.
function onFrame() {
  clock.tick();
  input.poll();
}

// Module-scoped references so onFrame can see them.
let clock, input, screen, text, draw, fx, engine;

/**
 * Start the engine: boot the screen, create subsystems, push the walking mode,
 * and return a ready engine object. Nothing runs when the file is imported —
 * only `start()` starts the game.
 */
export async function start() {
  // 1. Create the clock and input subsystem.
  clock = makeClock();
  input = createInput(config);

  // 2. Boot the screen with onFrame as the frame callback.
  screen = await boot(config, onFrame);

  // 3. Create text, drawing, and effects subsystems.
  text = createText(screen);
  draw = createDraw(screen);
  fx = createFx(screen, draw, clock);

  // 4. Assemble the engine object.
  engine = { config, clock, screen, text, draw, fx, input, ready: false };

  // 5. Push the walking mode (empty for now; systems/walk.js will replace it later).
  input.push({ name: 'walk', press() {} });

  // 6. Install the test hook so the suite can read engine state.
  installHook(engine);

  // 7. Wait for the next frame, then mark the engine ready.
  await clock.after(0);
  engine.ready = true;

  // 8. Return the engine.
  return engine;
}
