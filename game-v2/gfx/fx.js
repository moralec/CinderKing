// gfx/fx.js: fades by the clock (part 1 of 2; overlay + flash in a later card).
// Times fades with clock.after(0); draws only through draw's rect handle.
import { FADE_MS } from '../config.js';

let fadeId = 0;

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

    activeId++;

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
          const progress = Math.min(elapsed / dur, 1);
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

  return { fade, isBlack: () => isBlack, fading: () => fading };
}
