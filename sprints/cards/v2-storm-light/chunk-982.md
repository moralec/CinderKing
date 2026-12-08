# Step 982: a flash's strikes light the room, the window most, and the thunder comes after

Change `gfx/fx.js` only.

**Why:** design storm-light, changes 1-8 (approved 8 Dec: "approved"). Today, in Rowan's room, only the window's glass turns white
for 90 ms; the author wants the whole room lit, the window most, as in the mock-up he approved ("Visually both look great").

**What to do** (only for a flash with `strikes`; a flash without them runs exactly today's code, and `flash(ms, areas, alpha)` does
not change: the arena's warning calls it):

1.  State: `last` (the last strike, {index, id, at}) and `thunders` (thunders not heard yet); the returned object gains
    `lastStrike: () => last`.
2.  `overlay(def)`: first, when the new def is not an object with a `flash`, every pending thunder is marked gone and the list
    emptied. In the flash loop, after the wait: `if (Array.isArray(def.flash.strikes)) { await strike(def.flash, id); continue; }`
    (so the next wait starts when the strike's light ends).
3.  `level(spans, fade, t)`: 1 inside a span [a, b), else after the last span's end falling from 1 to 0 over `fade` ms, else 0.
    `pick(list, r)`: the strike by weight (r x the weights' sum, taken off one weight at a time).
4.  `thunder(id, ms)`: with `extras.sound`, after `clock.after(ms)` plays it unless it was marked gone; never holds the loop.
5.  `strike(f, id)`: picks a strike with `extras.random`, sets `last` (at = clock.now()), starts its thunder (`delay_ms`, 0 when left
    out). Colour `f.light` (default '#ffffff'), fade `f.fade` (default 0). The area: with `f.at` and `extras.mapArea()` giving a box,
    that box, else the whole screen. The spot: with `f.at` and `extras.flashAreas`, its first box, else none. All rects are made
    once on "light" at alpha 0: the room light over the area; with a spot, the glow (`f.glow.px` frames of four 1 px lines around the
    box, frame j at glow.alpha x (1 - j / (px + 1))), the beam's rows (only when `f.beam` and the strike has `beam`: row r of
    length n at y = box bottom + r, from round(box left - left x r / n) to round(box right + right x r / n), alpha beam x (1 - r / n),
    left out when its y is outside the area, its x cut to the area), and the window box (window, 1 when left out). Then each frame:
    stop when the overlay id changed or t passed the last span + fade; else each rect's alpha = its strength x level (cut to 0..1) and
    its place = (the area's or the spot's place now) + its offset; `await clock.after(0)`. On the way out (`finally`) every rect is
    destroyed.

**Test:** `node plans/v2-storm-light/tests/step-982.mjs`, then step-907 and step-693 (today's flash must still pass):
`node plans/v2-window-flash/tests/step-907.mjs`, `node plans/v2-m4-a/tests/step-693.mjs`.

## Reference diff

```diff
--- a/gfx/fx.js
+++ b/gfx/fx.js
@@ -62,6 +62,8 @@
   let overlayHandle = null;
   let overlayId = -1;
   let rainDrops = null;
+  let last = null;      // the last strike: {index, id, at} (design storm-light; read by the test hook)
+  let thunders = [];    // thunders not heard yet: {sound, gone}
 
   // flash(ms, areas, alpha): white over the whole screen, or (areas: a list of screen boxes [x, y, w, h]) only over those boxes; an
   // empty list draws nothing (no window in sight) but still takes its time (step 907: "a flash at the window now and then").
@@ -77,6 +79,90 @@
     });
   }
 
+  // Storm light (design storm-light). A strike's level k at t ms from its start: 1 inside each flicker span, 0 between them, then
+  // from 1 to 0 over `fade` ms after the last span.
+  function level(spans, fade, t) {
+    for (const [a, b] of spans) if (t >= a && t < b) return 1;
+    const end = spans[spans.length - 1][1];
+    return fade > 0 && t >= end && t < end + fade ? 1 - (t - end) / fade : 0;
+  }
+
+  // One of the strikes by weight, r from 0 (inclusive) to 1.
+  function pick(list, r) {
+    const total = list.reduce((n, k) => n + k.weight, 0);
+    let x = r * total;
+    for (let i = 0; i < list.length; i++) { x -= list[i].weight; if (x < 0) return i; }
+    return list.length - 1;
+  }
+
+  // The thunder, `ms` after the light, on its own (it never holds the flash loop).
+  function thunder(id, ms) {
+    const sound = extras && extras.sound;
+    if (!id || typeof sound !== 'function') return;
+    const t = { sound: id, gone: false };
+    thunders.push(t);
+    clock.after(ms).then(() => { thunders = thunders.filter((q) => q !== t); if (!t.gone) sound(t.sound); });
+  }
+
+  // One strike of flash f while overlay `id` lasts: its rects made once on "light" (the room or the whole screen, and at a spot
+  // the window, its glow frames and its beam rows), each frame their alpha (strength x level) and their place (the camera may
+  // move); every rect goes at once when the overlay changes. Resolves when its light ends.
+  async function strike(f, id) {
+    const { random = Math.random, mapArea, flashAreas } = extras || {};
+    const i = pick(f.strikes, random()), S = f.strikes[i], t0 = clock.now();
+    last = { index: i, id: S.id === undefined ? null : S.id, at: t0 };
+    thunder(S.sound, S.delay_ms || 0);
+    const colour = parseInt((f.light || '#ffffff').slice(1), 16), fade = f.fade || 0;
+    const atSpot = typeof f.at === 'string';
+    const whole = [0, 0, screen.w, screen.h];
+    const areaNow = () => (atSpot && typeof mapArea === 'function' && mapArea()) || whole;
+    const spotNow = () => { if (!atSpot || typeof flashAreas !== 'function') return null; const b = flashAreas(f); return (b && b[0]) || null; };
+    const parts = [];   // {h, a: strength, from: 'area'|'spot', dx, dy}
+    const add = (from, base, x, y, w, h, a) => parts.push({ h: draw.rect('light', x, y, w, h, colour, 0), a, from, dx: x - base[0], dy: y - base[1] });
+    const A = areaNow();
+    add('area', A, A[0], A[1], A[2], A[3], S.room);
+    const B = spotNow();
+    if (B) {
+      const [bx, by, bw, bh] = B;
+      if (f.glow) {
+        for (let j = 1; j <= f.glow.px; j++) {
+          const a = f.glow.alpha * (1 - j / (f.glow.px + 1));
+          add('spot', B, bx - j, by - j, bw + 2 * j, 1, a);
+          add('spot', B, bx - j, by + bh + j - 1, bw + 2 * j, 1, a);
+          add('spot', B, bx - j, by - j + 1, 1, bh + 2 * j - 2, a);
+          add('spot', B, bx + bw + j - 1, by - j + 1, 1, bh + 2 * j - 2, a);
+        }
+      }
+      if (f.beam && S.beam) {
+        const { length: n, left, right } = f.beam, [ax, ay, aw, ah] = A;
+        for (let r = 0; r < n; r++) {
+          const y = by + bh + r;
+          if (y < ay || y >= ay + ah) continue;
+          const x0 = Math.max(ax, Math.round(bx - left * r / n)), x1 = Math.min(ax + aw, Math.round(bx + bw + right * r / n));
+          if (x1 > x0) add('spot', B, x0, y, x1 - x0, 1, S.beam * (1 - r / n));
+        }
+      }
+      add('spot', B, bx, by, bw, bh, S.window === undefined ? 1 : S.window);
+    }
+    const end = S.flicker[S.flicker.length - 1][1] + fade;
+    try {
+      while (true) {
+        if (id !== overlayId) return;
+        const t = clock.now() - t0;
+        if (t >= end) return;
+        const k = level(S.flicker, fade, t), a = areaNow(), b = spotNow() || B;
+        for (const p of parts) {
+          const o = p.from === 'area' ? a : b;
+          p.h.alpha(Math.max(0, Math.min(1, p.a * k)));
+          p.h.move(o[0] + p.dx, o[1] + p.dy);
+        }
+        await clock.after(0);
+      }
+    } finally {
+      for (const p of parts) p.h.destroy();
+    }
+  }
+
   function destroyRain() {
     if (rainDrops) {
       for (const d of rainDrops) d.handle.destroy();
@@ -87,6 +173,9 @@
   function overlay(def) {
     overlayId++;
     const id = overlayId;
+    // a thunder not heard yet is dropped when the light goes to none or to one with no flash (the morning); kept when the next
+    // overlay also flashes (out of the house into the storm, or the same overlay set again after a talk)
+    if (!(def && typeof def === 'object' && def.flash)) { for (const t of thunders) t.gone = true; thunders = []; }
 
     // Destroy the previous overlay (if any)
     if (overlayHandle) {
@@ -145,6 +234,8 @@
           const wait = a + random() * (b - a);
           await clock.after(wait);
           if (id !== overlayId) break;
+          // a flash with strikes (design storm-light); the next wait starts when its light ends
+          if (Array.isArray(def.flash.strikes)) { await strike(def.flash, id); continue; }
           if (def.flash.sound && sound) {
             sound(def.flash.sound);
           }
@@ -160,5 +251,5 @@
     }
   }
 
-  return { fade, isBlack: () => isBlack, fading: () => fading, overlay, flash };
+  return { fade, isBlack: () => isBlack, fading: () => fading, overlay, flash, lastStrike: () => last };
 }
```
