// gfx/fx.js: fades by the clock (part 1 of 2; overlay + flash in a later card).
// Times fades with clock.after(0); draws only through draw's rect handle.
import { FADE_MS } from '../config.js';

export function createFx(screen, draw, clock, extras) {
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
  let overlayId = -1;
  let rainDrops = null;

  // flash(ms, areas, alpha): white over the whole screen, or (areas: a list of screen boxes [x, y, w, h]) only over those boxes; an
  // empty list draws nothing (no window in sight) but still takes its time (step 907: "a flash at the window now and then").
  function flash(ms = 90, areas, alpha = 1) {
    const boxes = Array.isArray(areas) ? areas : [[0, 0, screen.w, screen.h]];
    const rects = boxes.map(([x, y, w, h]) => draw.rect('light', x, y, w, h, 0xffffff, alpha));
    return new Promise((resolve) => {
      (async () => {
        await clock.after(ms);
        for (const r of rects) r.destroy();
        resolve();
      })();
    });
  }

  function destroyRain() {
    if (rainDrops) {
      for (const d of rainDrops) d.handle.destroy();
      rainDrops = null;
    }
  }

  function overlay(def) {
    overlayId++;
    const id = overlayId;

    // Destroy the previous overlay (if any)
    if (overlayHandle) {
      overlayHandle.destroy();
      overlayHandle = null;
    }
    destroyRain();
    // null: no light
    if (def === null) return;
    // not an object (string, number, undefined): throw
    if (typeof def !== 'object') {
      throw new Error(`bad overlay: ${JSON.stringify(def)}`);
    }
    if (def.tint) {
      overlayHandle = draw.rect('light', 0, 0, screen.w, screen.h, parseInt(def.tint.slice(1), 16), def.alpha ?? 1);
    }

    // Rain pool: fixed drops, drawn once
    if (def.rain) {
      const { drops, angle } = def.rain;
      rainDrops = [];
      for (let i = 0; i < drops; i++) {
        const x = (i * 53) % screen.w;
        const y = (i * 97) % screen.h;
        const r = draw.rect('light', x, y, 1, 6, 0xc8d8f0, 0.7);
        rainDrops.push({ handle: r, x, y });
      }
      // Move them every frame while this overlay is active
      const startTime = clock.now();
      let prevElapsed = 0;
      (async () => {
        while (id === overlayId) {
          const elapsed = clock.now() - startTime;
          const dt = elapsed - prevElapsed;
          prevElapsed = elapsed;
          for (const d of rainDrops) {
            const f = 180 * dt / 1000;
            d.x += f * Math.tan(angle * Math.PI / 180);
            d.y += f;
            if (d.y >= screen.h) d.y -= screen.h;
            if (d.x >= screen.w) d.x -= screen.w;
            if (d.x < 0) d.x += screen.w;
            d.handle.move(Math.round(d.x), Math.round(d.y));
          }
          await clock.after(0);
        }
      })();
    }

    // Start the timed flash loop if the def has a flash section
    if (def.flash) {
      const { random = Math.random, sound } = extras || {};
      (async () => {
        while (id === overlayId) {
          const [a, b] = def.flash.every;
          const wait = a + random() * (b - a);
          await clock.after(wait);
          if (id !== overlayId) break;
          if (def.flash.sound && sound) {
            sound(def.flash.sound);
          }
          // a flash `at` something (the indoor storm: "window"): only where the map has it, asked each time (the camera moves)
          const areaFn = extras && extras.flashAreas;
          if (typeof def.flash.at === 'string' && typeof areaFn === 'function') {
            await flash(def.flash.ms, areaFn(def.flash) || [], def.flash.alpha ?? 1);
          } else {
            await flash(def.flash.ms);
          }
        }
      })();
    }
  }

  return { fade, isBlack: () => isBlack, fading: () => fading, overlay, flash };
}
