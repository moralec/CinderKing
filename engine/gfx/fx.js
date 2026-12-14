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
  let glowHandles = [];   // the overlay's light map (a fire, a window at night), made when it is set
  let overlayId = -1;
  let rainDrops = null;
  let last = null;      // the last strike: {index, id, at} (design storm-light; read by the test hook)
  let thunders = [];    // thunders not heard yet: {sound, gone}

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

  // Storm light (design storm-light). A strike's level k at t ms from its start: 1 inside each flicker span, 0 between them, then
  // from 1 to 0 over `fade` ms after the last span.
  function level(spans, fade, t) {
    for (const [a, b] of spans) if (t >= a && t < b) return 1;
    const end = spans[spans.length - 1][1];
    return fade > 0 && t >= end && t < end + fade ? 1 - (t - end) / fade : 0;
  }

  // One of the strikes by weight, r from 0 (inclusive) to 1.
  function pick(list, r) {
    const total = list.reduce((n, k) => n + k.weight, 0);
    let x = r * total;
    for (let i = 0; i < list.length; i++) { x -= list[i].weight; if (x < 0) return i; }
    return list.length - 1;
  }

  // The thunder, `ms` after the light, on its own (it never holds the flash loop).
  function thunder(id, ms) {
    const sound = extras && extras.sound;
    if (!id || typeof sound !== 'function') return;
    const t = { sound: id, gone: false };
    thunders.push(t);
    clock.after(ms).then(() => { thunders = thunders.filter((q) => q !== t); if (!t.gone) sound(t.sound); });
  }

  // One strike of flash f while overlay `id` lasts: its rects made once on "light" (the room or the whole screen, and at a spot
  // the window, its glow frames and its beam rows), each frame their alpha (strength x level) and their place (the camera may
  // move); every rect goes at once when the overlay changes. Resolves when its light ends.
  async function strike(f, id) {
    const { random = Math.random, mapArea, flashAreas } = extras || {};
    const i = pick(f.strikes, random()), S = f.strikes[i], t0 = clock.now();
    last = { index: i, id: S.id === undefined ? null : S.id, at: t0 };
    thunder(S.sound, S.delay_ms || 0);
    const colour = parseInt((f.light || '#ffffff').slice(1), 16), fade = f.fade || 0;
    const atSpot = typeof f.at === 'string';
    const whole = [0, 0, screen.w, screen.h];
    const areaNow = () => (atSpot && typeof mapArea === 'function' && mapArea()) || whole;
    const spotNow = () => { if (!atSpot || typeof flashAreas !== 'function') return null; const b = flashAreas(f); return (b && b[0]) || null; };
    const parts = [];   // {h, a: strength, from: 'area'|'spot', dx, dy}
    const add = (from, base, x, y, w, h, a) => parts.push({ h: draw.rect('light', x, y, w, h, colour, 0), a, from, dx: x - base[0], dy: y - base[1] });
    const A = areaNow();
    add('area', A, A[0], A[1], A[2], A[3], S.room);
    const B = spotNow();
    if (B) {
      const [bx, by, bw, bh] = B;
      if (f.glow) {
        for (let j = 1; j <= f.glow.px; j++) {
          const a = f.glow.alpha * (1 - j / (f.glow.px + 1));
          add('spot', B, bx - j, by - j, bw + 2 * j, 1, a);
          add('spot', B, bx - j, by + bh + j - 1, bw + 2 * j, 1, a);
          add('spot', B, bx - j, by - j + 1, 1, bh + 2 * j - 2, a);
          add('spot', B, bx + bw + j - 1, by - j + 1, 1, bh + 2 * j - 2, a);
        }
      }
      if (f.beam && S.beam) {
        const { length: n, left, right } = f.beam, [ax, ay, aw, ah] = A;
        for (let r = 0; r < n; r++) {
          const y = by + bh + r;
          if (y < ay || y >= ay + ah) continue;
          const x0 = Math.max(ax, Math.round(bx - left * r / n)), x1 = Math.min(ax + aw, Math.round(bx + bw + right * r / n));
          if (x1 > x0) add('spot', B, x0, y, x1 - x0, 1, S.beam * (1 - r / n));
        }
      }
      add('spot', B, bx, by, bw, bh, S.window === undefined ? 1 : S.window);
    }
    const end = S.flicker[S.flicker.length - 1][1] + fade;
    try {
      while (true) {
        if (id !== overlayId) return;
        const t = clock.now() - t0;
        if (t >= end) return;
        const k = level(S.flicker, fade, t), a = areaNow(), b = spotNow() || B;
        for (const p of parts) {
          const o = p.from === 'area' ? a : b;
          p.h.alpha(Math.max(0, Math.min(1, p.a * k)));
          p.h.move(o[0] + p.dx, o[1] + p.dy);
        }
        await clock.after(0);
      }
    } finally {
      for (const p of parts) p.h.destroy();
    }
  }

  function destroyRain() {
    if (rainDrops) {
      for (const d of rainDrops) d.handle.destroy();
      rainDrops = null;
    }
  }

  // engine audit F1: the overlay shown now, {def, map}: the walk sets it again after every talk, look and chest, and the same one on the
  // same map is kept (its light map was baked again, 20-24 ms on this PC, and the storm's rain restarted); `baked` keeps a map's own
  // lights per overlay and map id, so coming back to a room does not bake it again
  let shown = null;
  const baked = new WeakMap();

  function overlay(def) {
    const mapNow = extras && typeof extras.mapSize === 'function' ? ((extras.mapSize() || {}).id ?? null) : null;
    if (def && shown && shown.def === def && shown.map === mapNow) return;
    shown = null;
    overlayId++;
    const id = overlayId;
    // a thunder not heard yet is dropped when the light goes to none or to one with no flash (the morning); kept when the next
    // overlay also flashes (out of the house into the storm, or the same overlay set again after a talk)
    if (!(def && typeof def === 'object' && def.flash)) { for (const t of thunders) t.gone = true; thunders = []; }

    // Destroy the previous overlay (if any)
    if (overlayHandle) {
      overlayHandle.destroy();
      overlayHandle = null;
    }
    for (const h of glowHandles) h.destroy();
    glowHandles = [];
    destroyRain();
    // null: no light
    if (def === null) return;
    // not an object (string, number, undefined): throw
    if (typeof def !== 'object') {
      throw new Error(`bad overlay: ${JSON.stringify(def)}`);
    }
    shown = { def, map: mapNow };
    if (def.tint) {
      overlayHandle = draw.rect('light', 0, 0, screen.w, screen.h, parseInt(def.tint.slice(1), 16), def.alpha ?? 1);
    }
    // lights (11 Dec, the author picked "deep night: the fire and the window carry the room" after "that does not look natural"):
    // a light map, as 2D games light a night scene (Phaser devlogs, Innkeep): the room is multiplied by a dark `ambient`, and each
    // light adds its colour back, soft and round, fading to nothing; dark places are only where no light reaches, never painted.
    // {ambient, list: [{at, x, y, r, colour, k}] a round light at a spot's cell + (x, y) px, radius r, falloff (1 - d/r)^2;
    // {at, beam: [[x, y] x4], blur, colour, k} a ray (a window's moonlight): the four corners from the spot's cell, top two
    // first, its edges soft over `blur` px and fading down its length}. Placed once when the overlay is set (a scene's still room).
    // A moving light (11 Dec, the author picked A for the crypt: "torchlit: dim, the room still reads"): lights with `map` and `px`
    // ([x, y] map pixels) are the current map's own (its painted torches and candles), drawn once on a map-sized texture that scrolls
    // with the map; `lamp` ({r, colour, k}) is the light Rowan carries, added where he stands every frame. Repainted only when the
    // map or Rowan has moved.
    const moving = def.lights && (def.lights.lamp || (def.lights.list || []).some((l) => l.map));
    if (moving && extras && typeof extras.mapOrigin === 'function') {
      const L = def.lights, m = extras.mapSize ? extras.mapSize() : null;
      const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
      const bake = (w, h, lights) => {
        const px = new Float32Array(w * h * 3);
        for (const l of lights) {
          const c = rgb(l.colour || '#ffffff'), k = l.k ?? 1, r = l.r || 16, [cx, cy] = l.px;
          for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(h, Math.ceil(cy + r)); y++) {
            for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(w, Math.ceil(cx + r)); x++) {
              const d = Math.hypot(x - cx, y - cy) / r;
              if (d >= 1) continue;
              const a = k * (1 - d) * (1 - d), i = 3 * (y * w + x);
              px[i] += c[0] * a; px[i + 1] += c[1] * a; px[i + 2] += c[2] * a;
            }
          }
        }
        const out = new Uint8ClampedArray(w * h * 4);
        for (let i = 0; i < w * h; i++) { out[4 * i] = px[3 * i]; out[4 * i + 1] = px[3 * i + 1]; out[4 * i + 2] = px[3 * i + 2]; out[4 * i + 3] = 255; }
        return out;
      };
      const field = draw.lightfield('light', screen.w, screen.h);
      glowHandles.push(field);
      const ambient = parseInt((L.ambient || '#000000').slice(1), 16);
      const mine = m ? (L.list || []).filter((l) => l.map === m.id && Array.isArray(l.px)) : [];
      let byMap = baked.get(def);
      if (!byMap) { byMap = new Map(); baked.set(def, byMap); }
      if (m && mine.length && !byMap.has(m.id)) byMap.set(m.id, bake(m.w, m.h, mine));
      const room = m && mine.length ? field.texture(m.w, m.h, byMap.get(m.id)) : null;
      let lamp = null, lr = 0;
      if (L.lamp) { lr = L.lamp.r || 48; lamp = field.texture(2 * lr, 2 * lr, bake(2 * lr, 2 * lr, [{...L.lamp, px: [lr, lr]}])); }
      // the last painted origin and lamp, as numbers (engine audit F10: a key string was built every frame)
      let lx = NaN, ly = NaN, lhx = NaN, lhy = NaN;
      (async () => {
        while (id === overlayId) {
          const o = extras.mapOrigin(), h = lamp && extras.heroAt ? extras.heroAt() : null;
          const hx = h ? h.x : NaN, hy = h ? h.y : NaN;
          if (o && (o.x !== lx || o.y !== ly || !Object.is(hx, lhx) || !Object.is(hy, lhy))) {
            lx = o.x; ly = o.y; lhx = hx; lhy = hy;
            const stamps = [];
            if (room) stamps.push({key: room, x: o.x, y: o.y});
            if (lamp && h) stamps.push({key: lamp, x: Math.round(h.x - lr), y: Math.round(h.y - lr)});
            field.paint(ambient, stamps);
          }
          await clock.after(0);
        }
      })();
    } else if (def.lights && extras && typeof extras.flashAreas === 'function') {
      const L = def.lights, W = screen.w, H = screen.h, rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
      const amb = rgb(L.ambient || '#000000'), px = new Float32Array(W * H * 3);
      for (let i = 0; i < W * H; i++) { px[3 * i] = amb[0]; px[3 * i + 1] = amb[1]; px[3 * i + 2] = amb[2]; }
      const at = (id) => { const b = extras.flashAreas({ at: id, box: [0, 0, 1, 1] })[0]; return b ? [b[0], b[1]] : null; };
      for (const l of L.list || []) {
        const o = at(l.at), c = rgb(l.colour || '#ffffff'), k = l.k ?? 1;
        if (!o) continue;
        if (l.beam) {
          const P = l.beam.map(([x, y]) => [o[0] + x, o[1] + y]), top = P[0][1], bot = P[2][1], s2 = Math.max(1, (l.blur ?? 4) * 2.5);
          const ramp = (d) => Math.min(1, Math.max(0, 0.5 + d / s2));
          for (let y = Math.max(0, Math.floor(top - s2)); y < Math.min(H, Math.ceil(bot + s2)); y++) {
            const t = Math.min(1, Math.max(0, (y - top) / (bot - top)));
            const xl = P[0][0] + (P[3][0] - P[0][0]) * t, xr = P[1][0] + (P[2][0] - P[1][0]) * t;
            const f = k * Math.pow(1 - t, 1.2) * ramp(y - top) * ramp(bot - y);
            if (f <= 0) continue;
            for (let x = Math.max(0, Math.floor(xl - s2)); x < Math.min(W, Math.ceil(xr + s2)); x++) {
              const a = f * ramp(x - xl) * ramp(xr - x), i = 3 * (y * W + x);
              px[i] += c[0] * a; px[i + 1] += c[1] * a; px[i + 2] += c[2] * a;
            }
          }
        } else {
          const cx = o[0] + (l.x || 0), cy = o[1] + (l.y || 0), r = l.r || 16;
          for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(H, Math.ceil(cy + r)); y++) {
            for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(W, Math.ceil(cx + r)); x++) {
              const d = Math.hypot(x - cx, y - cy) / r;
              if (d >= 1) continue;
              const a = k * (1 - d) * (1 - d), i = 3 * (y * W + x);
              px[i] += c[0] * a; px[i + 1] += c[1] * a; px[i + 2] += c[2] * a;
            }
          }
        }
      }
      const out = new Uint8ClampedArray(W * H * 4);
      for (let i = 0; i < W * H; i++) { out[4 * i] = px[3 * i]; out[4 * i + 1] = px[3 * i + 1]; out[4 * i + 2] = px[3 * i + 2]; out[4 * i + 3] = 255; }
      glowHandles.push(draw.lightmap('light', 0, 0, W, H, out));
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
          // a flash with strikes (design storm-light); the next wait starts when its light ends
          if (Array.isArray(def.flash.strikes)) { await strike(def.flash, id); continue; }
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

  return { fade, isBlack: () => isBlack, fading: () => fading, overlay, flash, lastStrike: () => last };
}
