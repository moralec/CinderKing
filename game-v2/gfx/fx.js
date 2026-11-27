// gfx/fx.js: fades by the clock (part 1 of 2; overlay + flash in a later card).
// Times fades with clock.after(0); draws only through draw's rect handle.
import { FADE_MS } from '../config.js';

export function createFx(screen, draw, clock) {
  const fadeRect = draw.rect('fade', 0, 0, screen.w, screen.h, 0x000000);
  fadeRect.show(false);
  let darkness = 0;
  let isBlack = false;
  let fading = false;
  let activeId = -1;

  function fade(dir, ms = FADE_MS) {
    if (dir !== 'out' && dir !== 'in') {
      throw new Error(`unknown fade: "${dir}"`);
    }
    // A time that is not a number of 0 or more would never reach the end, and the promise would never resolve.
    if (typeof ms !== 'number' || !(ms >= 0) || ms === Infinity) {
      throw new Error(`unknown fade time: "${ms}"`);
    }

    activeId++;
    isBlack = false;   // "true after a fade out has ended, until the next fade starts" (step 488)

    const target = dir === 'out' ? 1 : 0;
    const startDarkness = darkness;
    const start = clock.now();
    const dur = ms;
    const id = activeId;

    fading = true;

    return new Promise((resolve) => {
      (async () => {
        while (true) {
          if (id !== activeId) {
            // Superseded by a newer fade — stop changing the rect and resolve.
            resolve();
            return;
          }

          const elapsed = clock.now() - start;
          const progress = dur === 0 ? 1 : Math.min(elapsed / dur, 1);   // 0 ms: done at once, not 0/0
          const alpha = startDarkness + (target - startDarkness) * progress;
          fadeRect.alpha(alpha);
          fadeRect.show(alpha > 0);
          darkness = alpha;

          if (progress >= 1) {
            isBlack = dir === 'out';
            fading = false;
            resolve();
            return;
          }

          await clock.after(0);
        }
      })();
    });
  }

  let overlayHandle = null;

  function overlay(def) {
    // Destroy the previous overlay (if any)
    if (overlayHandle) {
      overlayHandle.destroy();
      overlayHandle = null;
    }
    if (!def) return;
    if (def.tint) {
      overlayHandle = draw.rect('light', 0, 0, screen.w, screen.h, parseInt(def.tint.slice(1), 16), def.alpha ?? 1);
    }
  }

  return { fade, isBlack: () => isBlack, fading: () => fading, overlay };
}
