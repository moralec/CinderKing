# Step 972: systems/arena.js: the lunges, the HP bars' drain and fill, the slash and floating numbers only when the layout has them

Change `systems/arena.js` only.

**Why:** design action-battle, addendum B, changes 1 and 4. The author: "The blade appears like a white elements on the feet, not
good", "A good inspiration is pokweom when, durin gan attach, the image sldies foward and imemdaitely back", and "The hit
(insted of a small number like the xp) should be a better animation on the health bar instead".

**What to do:**

1.  Import `HOLD` from core/arena.js. New state, reset in `open()`: `lunge` ({hero, foe}: {dx, dy, px, i, n}), `off` (each
    picture's offset now, room pixels), `shown` (the HP each bar shows), `bars` (a bar's drain or fill), `flash` (steps left of a
    panel's flash).
2.  `heroAt()` and `foeAt()` add `off.hero` / `off.foe` to the body's place (room pixels, before the zoom). Only the pictures
    move; the bodies, the texts' spots and the die stay where they are.
3.  On `swing` / `short`: with `layouts.arena.lunge`, Rowan's lunge: his facing's direction, `px = lunge`, over the swing
    (`ticks(battle.arena.hero.swing)` steps). The slash bar is drawn only when `layouts.arena.slash` is given.
4.  On a `roll` by the foe: with `lunge`, its lunge towards Rowan: `px = max(lunge, distance - a.space)`, over `HOLD - SHOW`
    steps (it is back when the word shows).
5.  `draw()` first: for each lunge, `i` goes up by one; the offset is `px x sin(pi x i / n)` along (dx, dy), and 0 (and the
    lunge ends) once `i` reaches `n`.
6.  The floating numbers (damage and +heal) only when `layouts.arena.float` is given.
7.  With `layouts.arena.hpbar`: on `hurt`, the bar is set at once (as today) and a chip starts: `{kind: 'hit', from: shown, to:
    e.hp}` over `ticks(hpbar.drain)`; the side's panel flashes for `ticks(hpbar.flash)` steps. On `drink` (heal > 0): the bar
    is NOT set now; a fill starts `{kind: 'heal', from: shown, to: e.hp}`. Without hpbar, as today. `shown` follows each event.
8.  `drawBars()`, called at the end of `draw()`, redraws each step: a hit's chip, a rect in `inks.chip` from the bar's new end
    (`x + fw(to)`, the bar's y and height), `(fw(from) - fw(to)) x (1 - i/n)` wide (fw as parts.bar rounds: `round(w x hp /
    max)`), gone at `n`; a heal's part, in `inks.heal` from `x + fw(from)`, `(fw(to) - fw(from)) x i/n` wide, and at `n` the bar
    is set to `to`; the flash, a rect in `inks.flash` at alpha 0.5 over the side's panel (`layouts.arena.panels[side].panel`)
    while steps are left. These rects are kept in `h` (chipHero, chipFoe, flashHero, flashFoe) so `close()` takes them down.

**Not changed:** the rules, the die, the tell, the tint, the B menu, every other file.

Test: `node plans/v2-arena-lunge/tests/step-972.mjs`

Reference:

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -4,7 +4,7 @@
 // (battle.json arena and moves, backdrops.json arenas, layouts.json arena, texts.json battle).
 // What it copies: Solarus's hero and enemy states (free, sword swinging; walk to the hero, attack, recover) as core/arena.js
 // already does; nothing of Solarus's or Tuxemon's code (both GPLv3; the engine is MIT).
-import { newArena, step, canPause, BODY } from '../core/arena.js';
+import { newArena, step, canPause, BODY, HOLD } from '../core/arena.js';
 import { outfit } from '../core/hero.js';
 import { remove } from '../core/bag.js';
 import { potionList } from './battle.js';
@@ -72,6 +72,11 @@
   let menu = null;        // the B menu while it is open: {panel, list, rows, potions: null | {list, ids}, note}
   let helping = false;    // the (i) help is open: nothing steps
   let foeName = '';       // the foe's name, for its panel
+  let lunge = {};         // addendum B: {hero, foe}: {dx, dy, px, i, n}, a picture sliding forward and back
+  let off = { hero: [0, 0], foe: [0, 0] };   // the pictures' lunge offsets now, room pixels
+  let shown = {};         // {hero, foe}: the HP each bar shows
+  let bars = {};          // {hero, foe}: {kind: 'hit' | 'heal', from, to, max, i, n} while a bar drains or fills
+  let flash = {};         // {hero, foe}: steps left of the panel's flash
 
   const ink = (s) => parseInt(String(s).slice(1), 16);
   // Where the room is on the screen (design action-battle, addendum A): its top left at layouts.arena.at, drawn at
@@ -79,14 +84,15 @@
   const AT = L.at || [0, 0], ZOOM = L.zoom || 1, PIC = L.picture_at || AT;
   const sx = (x) => AT[0] + x * ZOOM, sy = (y) => AT[1] + y * ZOOM;
   const fs = () => (frames ? 1 : L.foe.scale) * ZOOM;
+  const ticks = (sec) => Math.max(1, Math.round(sec * 60));
   // a body's centre is its (x, y) in the room; its sprite is drawn with its feet on the screen spot of the body's foot
   function heroAt() {
     const s = L.hero.scale * ZOOM;
-    return [Math.round(sx(a.hero.x) - cast.frame.w * s / 2), Math.round(sy(a.hero.y + BODY / 2) - cast.frame.feet * s)];
+    return [Math.round(sx(a.hero.x + off.hero[0]) - cast.frame.w * s / 2), Math.round(sy(a.hero.y + off.hero[1] + BODY / 2) - cast.frame.feet * s)];
   }
   function foeAt() {
     const s = fs(), [w, hh] = foeSize, bob = portrait !== null && a.foe.state !== 'dead' ? (Math.floor(a.steps / BOB_EVERY) % 2) * 2 * ZOOM : 0;
-    return [Math.round(sx(a.foe.x) - w * s / 2), Math.round(sy(a.foe.y + BODY / 2) - hh * s) - bob];
+    return [Math.round(sx(a.foe.x + off.foe[0]) - w * s / 2), Math.round(sy(a.foe.y + off.foe[1] + BODY / 2) - hh * s) - bob];
   }
   // a text's spot: the body's screen spot plus the layout's offset (screen pixels)
   const textAt = (on, off) => [Math.round(sx(on.x) + off[0]), Math.round(sy(on.y) + off[1])];
@@ -103,6 +109,7 @@
     frames = built.frames; log = []; lastRoll = null;
     units = 0; press = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
     dice = spec.dice; pending = {}; menu = null; helping = false;
+    lunge = {}; off = { hero: [0, 0], foe: [0, 0] }; shown = { hero: a.hero.hp, foe: a.foe.hp }; bars = {}; flash = {};
     const layer = L.layer;
     await engine.screen.loadImage(built.picture, built.picture);
     h.picture = engine.draw.image(layer, built.picture, PIC[0], PIC[1]);
@@ -285,19 +292,34 @@
       die = { e, text: word,
         face: engine.text.write(L.layer, ...textAt(on, L.die.at), '', { ink: L.inks.die }),
         label: engine.text.write(L.layer, ...textAt(on, L.label.at), '', { ink: L.inks[e.crit ? 'crit' : e.hit ? 'hit' : 'miss'] }) };
+      // the foe's strike: its picture slides to Rowan and back while the die tumbles (addendum B)
+      if (e.by === 'foe' && L.lunge) {
+        const d = Math.sqrt((a.hero.x - a.foe.x) ** 2 + (a.hero.y - a.foe.y) ** 2) || 1;
+        lunge.foe = { dx: (a.hero.x - a.foe.x) / d, dy: (a.hero.y - a.foe.y) / d, px: Math.max(L.lunge, d - a.space), i: 0, n: HOLD - SHOW };
+      }
     } else if (e.kind === 'hurt') {
       const on = e.who === 'hero' ? a.hero : a.foe;
-      float(String(e.dmg), ...textAt(on, L.float.at), L.inks[e.crit ? 'crit' : 'dmg']);
+      if (L.float) float(String(e.dmg), ...textAt(on, L.float.at), L.inks[e.crit ? 'crit' : 'dmg']);
       (e.who === 'hero' ? h.heroBar : h.foeBar).set(e.hp, on.maxHp);
+      // the lost part of the bar turns light and drains away; the panel flashes once (addendum B)
+      if (L.hpbar) { bars[e.who] = { kind: 'hit', from: shown[e.who], to: e.hp, max: on.maxHp, i: 0, n: ticks(L.hpbar.drain) }; flash[e.who] = ticks(L.hpbar.flash); }
+      shown[e.who] = e.hp;
       if (e.who === 'hero' && h.heroHp) h.heroHp.set(`${e.hp}/${on.maxHp}`);
     } else if (e.kind === 'drink') {
       drinking = true;
-      float('+' + e.heal, ...textAt(a.hero, L.float.at), L.inks.heal);
-      h.heroBar.set(e.hp, a.hero.maxHp);
+      if (L.float) float('+' + e.heal, ...textAt(a.hero, L.float.at), L.inks.heal);
+      // the bar fills from where it was, in the heal ink (addendum B); without hpbar, at once
+      if (L.hpbar && e.heal > 0) bars.hero = { kind: 'heal', from: shown.hero, to: e.hp, max: a.hero.maxHp, i: 0, n: ticks(L.hpbar.drain) };
+      else h.heroBar.set(e.hp, a.hero.maxHp);
+      shown.hero = e.hp;
       if (h.heroHp) h.heroHp.set(`${e.hp}/${a.hero.maxHp}`);
     } else if (e.kind === 'swing' || e.kind === 'short') {
-      if (h.slash) h.slash.destroy();
       const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.hero.face];
+      // Rowan's swing: his picture slides forward and back over the swing (addendum B)
+      if (L.lunge) lunge.hero = { dx, dy, px: L.lunge, i: 0, n: ticks(content.battle.arena.hero.swing) };
+      // the slash bar, only when the layout has one
+      if (!L.slash) return;
+      if (h.slash) h.slash.destroy();
       // in room pixels, then onto the screen: the slash grows with the zoom
       const len = L.slash.len, w = dx ? len : 2, hh = dy ? len : 2;
       const x = a.hero.x + dx * (BODY / 2 + len / 2) - w / 2, y = a.hero.y + dy * (BODY / 2 + len / 2) - hh / 2;
@@ -308,6 +330,15 @@
   /** The screen as the state is: positions, frames, blinks, the tell, the tints, the die and the floating numbers. */
   function draw() {
     const H = a.hero, F = a.foe;
+    // the lunges: forward and back on a half sine, one step a draw
+    for (const who of ['hero', 'foe']) {
+      const g = lunge[who];
+      if (!g) { off[who] = [0, 0]; continue; }
+      g.i++;
+      const k = g.i >= g.n ? 0 : Math.sin(Math.PI * g.i / g.n);
+      off[who] = [g.dx * g.px * k, g.dy * g.px * k];
+      if (g.i >= g.n) lunge[who] = null;
+    }
     // Rowan: walking frames while he moves, else standing; blinking after a hit
     const walking = H.x !== last.x || H.y !== last.y;
     last = { x: H.x, y: H.y };
@@ -351,6 +382,36 @@
       if (f.left <= 0) f.handle.destroy();
     }
     floats = floats.filter((f) => f.left > 0);
+    drawBars();
+  }
+
+  /** The HP bars' drain and fill and the panels' flash (addendum B). A draw of its own each step: the light chip over the lost part
+   *  shrinks to the bar's new end; a heal's chip grows from the old end, and the bar takes its new value when it is full. */
+  function drawBars() {
+    for (const who of ['hero', 'foe']) {
+      const key = who === 'hero' ? 'chipHero' : 'chipFoe', fk = who === 'hero' ? 'flashHero' : 'flashFoe';
+      if (h[key]) { h[key].destroy(); h[key] = null; }
+      const g = bars[who];
+      if (g) {
+        g.i++;
+        const [x, y, w, hh] = L.bars[who], fw = (v) => Math.round(w * Math.max(0, Math.min(1, v / g.max)));
+        if (g.kind === 'hit') {
+          const cw = Math.round((fw(g.from) - fw(g.to)) * (1 - g.i / g.n));
+          if (cw > 0) h[key] = engine.draw.rect(L.layer, x + fw(g.to), y, cw, hh, ink(L.inks.chip), 1);
+        } else {
+          const cw = Math.round((fw(g.to) - fw(g.from)) * Math.min(1, g.i / g.n));
+          if (cw > 0 && g.i < g.n) h[key] = engine.draw.rect(L.layer, x + fw(g.from), y, cw, hh, ink(L.inks.heal), 1);
+          if (g.i >= g.n) (who === 'hero' ? h.heroBar : h.foeBar).set(g.to, g.max);
+        }
+        if (g.i >= g.n) bars[who] = null;
+      }
+      if (h[fk]) { h[fk].destroy(); h[fk] = null; }
+      const P = L.panels && L.panels[who];
+      if (flash[who] > 0) {
+        flash[who]--;
+        if (P) h[fk] = engine.draw.rect(L.layer, ...P.panel, ink(L.inks.flash), 0.5);
+      }
+    }
   }
 
   function view() {
```
