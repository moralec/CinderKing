# Step 981: the overlays' flash checks, the map's area for a strike, and the hook's last strike

Change `core/content.js`, `main.js` and `hook.js` only.

**Why:** design storm-light (docs/designs/storm-light/design.md, approved 8 Dec: "approved"), after the author's play note
(story/PLAY-NOTES-2026-12-07.md, row 22): "Thunder should light the entire room (and more one area direct to the window!)". Step 982
makes the strikes; this step gives them their checks, the room's place on the screen, and a handle for the tests.

**What to do:**

1.  `core/content.js`: a new `_checkOverlays(overlays, file, audio)`, called in `loadContent` right after
    `_checkArenaLayout(...)`. For each overlay that is an object with a `flash` (skip the version key and any overlay with no flash):
    `every` [a, b] ms, numbers 0 or more, a <= b; `at` a non-empty string, and `box` (when given) four whole numbers;
    `light` '#rrggbb'; `fade` ms 0 or more; `glow` {px: whole 1 to 16, alpha 0 to 1}; `beam` {length: whole more than 0, left
    and right 0 or more}; with no `strikes`: `ms` more than 0, `alpha` 0 to 1, `sound` an audio.json `sounds` id, each only
    when given; with `strikes`: none of `ms`, `alpha`, `sound` beside them, a non-empty list, each strike an object with
    `weight` more than 0, `room` 0 to 1, `window` and `beam` 0 to 1 when given, `flicker` a non-empty list of [start, end] ms
    with 0 <= start < end and each start after the end before it, `sound` an audio.json `sounds` id, `delay_ms` 0 or more when
    given, `id` a string when given. Each failure is a ContentError naming the file and the field, as
    `<overlay>.flash.<field>` (for example `storm-indoor.flash.strikes.0.flicker.1`).
2.  `main.js`: in the extras given to `createFx`, after `flashAreas`, `mapArea()`: the current map's area on the screen,
    `map.toScreen` of its corners (0, 0) and (w x tile, h x tile), cut to the screen; `[x, y, w, h]`, or null with no map or
    nothing on the screen.
3.  `hook.js`: `window.__game.fx`, a getter giving `{lastStrike}`: a copy `{index, id, at}` of `engine.fx.lastStrike()`, or null
    (also null when engine.fx has no lastStrike).

**Test:** `node plans/v2-storm-light/tests/step-981.mjs`

## Reference diff

```diff
--- a/core/content.js
+++ b/core/content.js
@@ -82,6 +82,8 @@
   _checkArena(game, got.battle, f.battle, got.backdrops, f.backdrops);
   // the arena's place on the screen (addendum A, step 967): layouts.json arena at, zoom, picture_at and panels, when given
   _checkArenaLayout(got.layouts, f.layouts, got.audio, got.texts);
+  // the overlays' flashes (design storm-light): old flashes and strikes, each field when it is there
+  _checkOverlays(got.overlays, f.overlays, got.audio);
 
   // 4b. The schema check (step 931): each pack before the merge, so a warning names its pack file
   let warnings = null;
@@ -131,6 +133,75 @@
   return content;
 }
 
+/**
+ * overlays.json's flashes (design storm-light, "Checks"): for each overlay with a flash, every [a, b] ms with a <= b; at a string
+ * and box [x, y, w, h] whole numbers; either the old fields (ms more than 0, alpha 0 to 1, sound an audio.json sounds id) or strikes,
+ * never both; light '#rrggbb'; fade ms 0 or more; glow {px: whole 1 to 16, alpha 0 to 1}; beam {length: whole more than 0, left and
+ * right 0 or more}; each strike: weight more than 0, room 0 to 1 (window and beam 0 to 1 when given), flicker a list of [start, end] ms with
+ * 0 <= start < end, each start after the end before it, sound an audio.json sounds id, delay_ms 0 or more when given, id a string
+ * when given.
+ * A file with no overlays (only its version key) passes.
+ */
+function _checkOverlays(overlays, file, audio) {
+  if (!overlays || typeof overlays !== 'object') return;
+  const have = (audio && audio.sounds) || {};
+  const num = (v) => typeof v === 'number' && Number.isFinite(v);
+  const whole = (v) => Number.isInteger(v);
+  for (const [name, def] of Object.entries(overlays)) {
+    if (!def || typeof def !== 'object' || Array.isArray(def) || !def.flash) continue;
+    const F = def.flash, at = `${name}.flash`;
+    const bad = (field, v, what) => ContentError(`${file}: ${at}.${field} is ${JSON.stringify(v)}, ${what}`, file, `${at}.${field}`);
+    const unit = (v, field) => { if (!(num(v) && v >= 0 && v <= 1)) throw bad(field, v, 'must be a number from 0 to 1'); };
+    const sound = (v, field) => { if (typeof v !== 'string' || !(v in have)) throw bad(field, v, 'must name a sound of audio.json sounds'); };
+    if (typeof F !== 'object' || Array.isArray(F)) throw ContentError(`${file}: ${at} must be an object`, file, at);
+    const E = F.every;
+    if (!Array.isArray(E) || E.length !== 2 || !E.every((n) => num(n) && n >= 0) || E[0] > E[1]) throw bad('every', E, 'must be [a, b] ms, 0 or more, a <= b');
+    if (F.at !== undefined) {
+      if (typeof F.at !== 'string' || !F.at) throw bad('at', F.at, 'must be a spot name');
+      if (F.box !== undefined && !(Array.isArray(F.box) && F.box.length === 4 && F.box.every(whole))) throw bad('box', F.box, 'must be [x, y, w, h], whole pixels');
+    }
+    if (F.light !== undefined && !(typeof F.light === 'string' && /^#[0-9a-fA-F]{6}$/.test(F.light))) throw bad('light', F.light, "must be '#rrggbb'");
+    if (F.fade !== undefined && !(num(F.fade) && F.fade >= 0)) throw bad('fade', F.fade, 'must be ms, 0 or more');
+    if (F.glow !== undefined) {
+      const G = F.glow;
+      if (!G || typeof G !== 'object' || !(whole(G.px) && G.px >= 1 && G.px <= 16)) throw bad('glow.px', G && G.px, 'must be a whole number from 1 to 16');
+      unit(G.alpha, 'glow.alpha');
+    }
+    if (F.beam !== undefined) {
+      const B = F.beam;
+      if (!B || typeof B !== 'object' || !(whole(B.length) && B.length > 0)) throw bad('beam.length', B && B.length, 'must be a whole number of pixels, more than 0');
+      for (const k of ['left', 'right']) if (!(num(B[k]) && B[k] >= 0)) throw bad(`beam.${k}`, B[k], 'must be pixels, 0 or more');
+    }
+    if (F.strikes === undefined) {
+      if (F.ms !== undefined && !(num(F.ms) && F.ms > 0)) throw bad('ms', F.ms, 'must be ms, more than 0');
+      if (F.alpha !== undefined) unit(F.alpha, 'alpha');
+      if (F.sound !== undefined) sound(F.sound, 'sound');
+      continue;
+    }
+    for (const k of ['ms', 'alpha', 'sound']) if (F[k] !== undefined) throw bad(k, F[k], 'cannot stand beside strikes (a strike has its own)');
+    if (!Array.isArray(F.strikes) || F.strikes.length === 0) throw bad('strikes', F.strikes, 'must be a list of strikes');
+    F.strikes.forEach((S, i) => {
+      const s = `strikes.${i}`;
+      if (!S || typeof S !== 'object' || Array.isArray(S)) throw bad(s, S, 'must be an object');
+      if (!(num(S.weight) && S.weight > 0)) throw bad(`${s}.weight`, S.weight, 'must be a number more than 0');
+      unit(S.room, `${s}.room`);
+      for (const k of ['window', 'beam']) if (S[k] !== undefined) unit(S[k], `${s}.${k}`);
+      const L = S.flicker;
+      if (!Array.isArray(L) || L.length === 0) throw bad(`${s}.flicker`, L, 'must be a list of [start, end] ms');
+      let end = -1;
+      L.forEach((sp, j) => {
+        if (!Array.isArray(sp) || sp.length !== 2 || !sp.every(num) || !(sp[0] >= 0 && sp[0] < sp[1]) || !(sp[0] > end)) {
+          throw bad(`${s}.flicker.${j}`, sp, 'must be [start, end] ms with 0 <= start < end, after the span before it');
+        }
+        end = sp[1];
+      });
+      sound(S.sound, `${s}.sound`);
+      if (S.delay_ms !== undefined && !(num(S.delay_ms) && S.delay_ms >= 0)) throw bad(`${s}.delay_ms`, S.delay_ms, 'must be ms, 0 or more');
+      if (S.id !== undefined && typeof S.id !== 'string') throw bad(`${s}.id`, S.id, 'must be a string');
+    });
+  }
+}
+
 // The arena's numbers (design action-battle, "Data"): checked whenever they are there, required when game.json says
 // "battle": "arena". Each failure is a ContentError naming the field. Lengths are pixels, times seconds, speeds pixels a second.
 const ARENA_MIN_REACH = 24;   // the smallest reach: a hero pushed 8 px by a blow stays in reach of the foe that struck him (rule 10)
--- a/main.js
+++ b/main.js
@@ -258,6 +258,15 @@
       const T = engine.config.TILE, [bx, by, bw, bh] = f.box || [0, 0, T, T];
       const p = engine.map.toScreen(s.x * T + bx, s.y * T + by);
       return [[p.x, p.y, bw, bh]];
+    },
+    // the current map's area on the screen, cut to the screen: [x, y, w, h], or null with no map (design storm-light: a strike
+    // `at` a spot lights the room, not the black around a small room)
+    mapArea: () => {
+      const m = engine.map.current();
+      if (!m) return null;
+      const a = engine.map.toScreen(0, 0), b = engine.map.toScreen(m.w * m.tile, m.h * m.tile);
+      const x0 = Math.max(0, a.x), y0 = Math.max(0, a.y), x1 = Math.min(screen.w, b.x), y1 = Math.min(screen.h, b.y);
+      return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
     } });
 
   // 6. Load content, create state, create RNG.
--- a/hook.js
+++ b/hook.js
@@ -51,6 +51,16 @@
     configurable: true,
   });
 
+  // `fx` — the storm's last strike (design storm-light): {index, id, at} (at: the clock's time when its light started), or null
+  // before any, so a test can wait for a strike without guessing the looks dice.
+  Object.defineProperty(window.__game, 'fx', {
+    get: function () {
+      var last = engine.fx && typeof engine.fx.lastStrike === 'function' ? engine.fx.lastStrike() : null;
+      return { lastStrike: last ? { index: last.index, id: last.id, at: last.at } : null };
+    },
+    configurable: true,
+  });
+
   // `screen` — a fresh copy of {w, h, scale} from engine.screen.
   Object.defineProperty(window.__game, 'screen', {
     get: function () {
```
