# Step 999: the damage number linked with the HP bar

Change `core/content.js` and `systems/arena.js` only. Card V2DN is in.

**The test's set-up (not to change):** node only. Parts 1 and 2 open fights on the arena cards' stage
(plans/v2-arena-words/tests/_stage.mjs: the fake drawing records each rect's place, size and colour; the fake text each text's
place, ink and whether it is gone). Part 3 copies CinderKing's `data/` to a temp folder and loads it with changed layouts.

**Why:** the author, 9 Dec: "The health bar is also reducing at the same time. How can we link them." Of three animated mock-ups
(after Dark Souls' lingering lost part, after Pokémon's rolling HP numbers, and both), the author: "Both is the way to go".

**What to do** (the reference diff is the whole answer):
* `systems/arena.js`: `dmg.bar` true: the "-N" is centred under the lost part of the hurt side's bar (`L.bars[who]`: between the
  old and the new HP's ends), 3 pixels below the bar, kept 8 pixels inside its ends, and lasts `dmg.hold + hpbar.drain` seconds
  (`drop()` takes an optional number of steps). `dmg.hold`: the lost part stays whole that long before it drains (the hit's bar
  record gets `wait`; `drawBars` drains over `n` steps after `wait`, and drops the record after `n + wait`). `dmg.count` true: the
  HP numbers are not set at the hit; `drawBars` writes them each step, rolling from the old HP to the new with the drain.
* `core/content.js`: `dmg.bar` and `dmg.count` true or false; `dmg.hold` seconds, 0 or more; any of them with no `arena.hpbar` is a
  ContentError naming arena.dmg.

**Test:** `node plans/v2-arena-dmgbar/tests/step-999.mjs`

## Reference diff

```diff
--- i/core/content.js
+++ w/core/content.js
@@ -394,6 +394,10 @@
     secs(L.dmg.life, 'arena.dmg.life', 0.01);
     whole(L.dmg.drop, 'arena.dmg.drop', 0, 32);
     inks(['dmg', 'dmg_hero', 'crit', 'edge'], 'dmg');
+    // the author's pick "Both" (9 Dec): bar, the number under the lost part; hold, seconds the lost part stays; count, the HP numbers roll
+    for (const k of ['bar', 'count']) if (L.dmg[k] !== undefined && typeof L.dmg[k] !== 'boolean') throw bad('arena.dmg.' + k, L.dmg[k], 'must be true or false');
+    if (L.dmg.hold !== undefined) secs(L.dmg.hold, 'arena.dmg.hold', 0);
+    if ((L.dmg.bar || L.dmg.count || L.dmg.hold) && L.hpbar === undefined) throw bad('arena.dmg', L.dmg, 'bar, count and hold need arena.hpbar');
   }
 }
 
--- i/systems/arena.js
+++ w/systems/arena.js
@@ -454,12 +454,12 @@
 
   /** A damage number at a panel (layouts.arena.dmg {scale, life, drop}): centred on spot, big and edged; it drops dmg.drop pixels
    *  over its life and is gone. A new one at the same panel replaces the old. */
-  function drop(text, spot, ink) {
+  function drop(text, spot, ink, steps) {
     const D = L.dmg, k = D.scale, w = [...text].length * FS * k;
     const x = Math.round(spot[0] - w / 2), y = Math.round(spot[1]);
     for (const d of drops.filter((q) => q.spot === spot)) d.parts.forEach((q) => q.h.destroy());
     drops = drops.filter((q) => q.spot !== spot);
-    const life = Math.max(1, ticks(D.life));
+    const life = steps || Math.max(1, ticks(D.life));
     drops.push({ spot, parts: bigText(text, x, y, ink, k), left: life, life });
   }
 
@@ -492,14 +492,24 @@
       // big edged "-N" under the panel of whoever lost it (inks dmg for the foe, dmg_hero for Rowan, crit for a critical); else the
       // number over the body (float), as before
       const spotDmg = L.dmg && L.panels && L.panels[e.who] && L.panels[e.who].dmg;
-      if (spotDmg) drop('-' + e.dmg, spotDmg, L.inks[e.crit ? 'crit' : e.who === 'hero' ? 'dmg_hero' : 'dmg']);
+      const dInk = L.inks[e.crit ? 'crit' : e.who === 'hero' ? 'dmg_hero' : 'dmg'];
+      // play notes 9 Dec, the author's pick "Both": with dmg.bar the number sits under the lost part of the hurt side's bar (3 px
+      // below it, kept 8 px inside the bar's ends) and lasts as long as the lost part: dmg.hold, then the drain
+      if (L.dmg && L.dmg.bar) {
+        const [bx, by, bw, bh] = L.bars[e.who], fw = (v) => Math.round(bw * Math.max(0, Math.min(1, v / on.maxHp)));
+        const cx = bx + (fw(shown[e.who]) + fw(e.hp)) / 2;
+        drop('-' + e.dmg, [Math.max(bx + 8, Math.min(bx + bw - 8, cx)), by + bh + 3], dInk, ticks((L.dmg.hold || 0) + L.hpbar.drain));
+      } else if (spotDmg) drop('-' + e.dmg, spotDmg, dInk);
       else if (L.float) float(String(e.dmg), ...textAt(on, L.float.at), L.inks[e.crit ? 'crit' : 'dmg']);
       (e.who === 'hero' ? h.heroBar : h.foeBar).set(e.hp, on.maxHp);
       // the lost part of the bar turns light and drains away; the panel flashes once (addendum B)
-      if (L.hpbar) { bars[e.who] = { kind: 'hit', from: shown[e.who], to: e.hp, max: on.maxHp, i: 0, n: ticks(L.hpbar.drain) }; flash[e.who] = ticks(L.hpbar.flash); }
+      // dmg.hold: the lost part stays that long before it drains
+      if (L.hpbar) { bars[e.who] = { kind: 'hit', from: shown[e.who], to: e.hp, max: on.maxHp, i: 0, n: ticks(L.hpbar.drain), wait: L.dmg && L.dmg.hold ? ticks(L.dmg.hold) : 0 }; flash[e.who] = ticks(L.hpbar.flash); }
       shown[e.who] = e.hp;
-      if (e.who === 'hero' && h.heroHp) h.heroHp.set(`${e.hp}/${on.maxHp}`);
-      if (e.who === 'foe' && h.foeHp) h.foeHp.set(`${e.hp}/${on.maxHp}`);
+      // dmg.count: the HP numbers roll down with the drain (drawBars), not at once
+      const counting = L.hpbar && L.dmg && L.dmg.count;
+      if (!counting && e.who === 'hero' && h.heroHp) h.heroHp.set(`${e.hp}/${on.maxHp}`);
+      if (!counting && e.who === 'foe' && h.foeHp) h.foeHp.set(`${e.hp}/${on.maxHp}`);
     } else if (e.kind === 'dodge') {
       log.push('hero dodge');
       play('dodge');
@@ -813,14 +823,17 @@
         g.i++;
         const [x, y, w, hh] = L.bars[who], fw = (v) => Math.round(w * Math.max(0, Math.min(1, v / g.max)));
         if (g.kind === 'hit') {
-          const cw = Math.round((fw(g.from) - fw(g.to)) * (1 - g.i / g.n));
+          const t = Math.max(0, Math.min(1, (g.i - g.wait) / g.n));
+          const cw = Math.round((fw(g.from) - fw(g.to)) * (1 - t));
           if (cw > 0) h[key] = engine.draw.rect(L.layer, x + fw(g.to), y, cw, hh, ink(L.inks.chip), 1);
+          const lab = who === 'hero' ? h.heroHp : h.foeHp;
+          if (lab && L.dmg && L.dmg.count) lab.set(`${Math.round(g.from - (g.from - g.to) * t)}/${g.max}`);
         } else {
           const cw = Math.round((fw(g.to) - fw(g.from)) * Math.min(1, g.i / g.n));
           if (cw > 0 && g.i < g.n) h[key] = engine.draw.rect(L.layer, x + fw(g.from), y, cw, hh, ink(L.inks.heal), 1);
           if (g.i >= g.n) (who === 'hero' ? h.heroBar : h.foeBar).set(g.to, g.max);
         }
-        if (g.i >= g.n) bars[who] = null;
+        if (g.i >= g.n + (g.wait || 0)) bars[who] = null;
       }
       if (h[fk]) { h[fk].destroy(); h[fk] = null; }
       const P = L.panels && L.panels[who];
```
