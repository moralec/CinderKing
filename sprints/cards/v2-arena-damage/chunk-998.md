# Step 998: the damage under the panel of whoever is hit; the foe's HP numbers

Change `core/content.js` and `systems/arena.js` only. Card V2PN is in.

**The test's set-up (not to change):** node only. Parts 1 and 2 open fights on the arena cards' stage
(plans/v2-arena-words/tests/_stage.mjs: the fake text records each text's place, ink, scale and whether it is gone). Part 3 copies
CinderKing's `data/` to a temp folder (everything else linked) and loads it with changed layouts. Do not create `data/`.

**Why:** the author's play notes, 9 Dec, #8: "the possibility to see the damage once you hit"; then "It would make most sense to
have this part of the indicator on the top and always show hit points for both characters"; of the mock-ups, "I like big just under".

**What to do** (the reference diff is the whole answer):
* `systems/arena.js`: `panels.foe.hp` [x, y], when given, writes the foe's `hp/maxHp` right-aligned like Rowan's, and a hurt sets
  it. With `layouts.arena.dmg` {scale, life, drop} and the hurt side's `panels.<side>.dmg` [x, y], a hurt shows `-<dmg>` as big
  edged text (`bigText`, scale `dmg.scale`) centred on that spot, in `inks.crit` for a critical, `inks.dmg_hero` when Rowan is
  hurt, else `inks.dmg`; it drops `dmg.drop` pixels over `dmg.life` seconds and is gone; a new one at the same spot replaces the
  old. Then no number over the body. Without `arena.dmg` (or the side's spot), the number over the body (`float`) as before.
* `core/content.js`: `panels.foe.hp` and `panels.<side>.dmg` checked as spots when written; `arena.dmg` an object with scale a whole
  number 1 to 4, life seconds, drop a whole number 0 to 32, and inks dmg, dmg_hero, crit, edge.

**Test:** `node plans/v2-arena-damage/tests/step-998.mjs`

## Reference diff

```diff
--- i/core/content.js
+++ w/core/content.js
@@ -383,8 +383,18 @@
       rect(P.panel, `arena.panels.${side}.panel`);
       spot(P.name, `arena.panels.${side}.name`);
       if (side === 'hero') spot(P.hp, 'arena.panels.hero.hp');
+      else if (P.hp !== undefined) spot(P.hp, 'arena.panels.foe.hp');
+      if (P.dmg !== undefined) spot(P.dmg, `arena.panels.${side}.dmg`);
     }
   }
+  // play notes 9 Dec #8: the damage number under the panel of whoever is hit
+  if (L.dmg !== undefined) {
+    object(L.dmg, 'arena.dmg');
+    whole(L.dmg.scale, 'arena.dmg.scale', 1, 4);
+    secs(L.dmg.life, 'arena.dmg.life', 0.01);
+    whole(L.dmg.drop, 'arena.dmg.drop', 0, 32);
+    inks(['dmg', 'dmg_hero', 'crit', 'edge'], 'dmg');
+  }
 }
 
 function _checkArena(game, battle, battlePath, backdrops, backdropsPath) {
--- i/systems/arena.js
+++ w/systems/arena.js
@@ -86,6 +86,7 @@
   let units = 0, press = false, pressY = false, manual = false;
   let die = null;         // {e: the roll, text: its word, face and label: the two texts}; shown while the roll's hold lasts
   let floats = [];        // {handle, left, x, y}
+  let drops = [];         // the damage numbers at the panels (layouts.arena.dmg): {parts: [{h, x, y}], left, life}
   let drinking = false, moved = 0, last = null;
   let dice = null;        // the fight's own dice (the spec's): a draught's heal is rolled on them
   let pending = {};       // a drink (its heal) or a run chosen in the B menu, for the next step that runs
@@ -152,7 +153,7 @@
     const built = arenaInput(content, spec, engine.state && engine.state.hero);
     a = newArena(built.input);
     frames = built.frames; heroFrames = built.heroFrames; shape = built.lunge; recoil = 0; log = []; lastRoll = null;
-    units = 0; press = false; pressY = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
+    units = 0; press = false; pressY = false; manual = false; die = null; floats = []; drops = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
     dice = spec.dice; pending = {}; menu = null; helping = false;
     lunge = {}; off = { hero: [0, 0], foe: [0, 0] }; shown = { hero: a.hero.hp, foe: a.foe.hp }; bars = {}; flash = {};
     roll = null; word = null; jolt = 0; jx = 0; jy = 0; quick = false; prize = [];
@@ -197,6 +198,8 @@
     if (PN.foe) {
       h.foePanel = parts.panel(engine, PN.foe.panel, { layer });
       h.foeName = parts.label(engine, PN.foe.name, foeName, { layer, ink: L.inks.text });
+      // play notes 9 Dec #8: the foe's HP numbers too, when panels.foe.hp is given
+      if (PN.foe.hp) h.foeHp = parts.label(engine, PN.foe.hp, `${a.foe.hp}/${a.foe.maxHp}`, { layer, right: true, ink: L.inks.text });
     }
     h.heroBar = parts.bar(engine, L.bars.hero, a.hero.hp, a.hero.maxHp, L.inks.hp, { layer });
     h.foeBar = parts.bar(engine, L.bars.foe, a.foe.hp, a.foe.maxHp, L.inks.hp, { layer });
@@ -449,6 +452,17 @@
     floats.push({ handle: t, left: L.float.life, x, y });
   }
 
+  /** A damage number at a panel (layouts.arena.dmg {scale, life, drop}): centred on spot, big and edged; it drops dmg.drop pixels
+   *  over its life and is gone. A new one at the same panel replaces the old. */
+  function drop(text, spot, ink) {
+    const D = L.dmg, k = D.scale, w = [...text].length * FS * k;
+    const x = Math.round(spot[0] - w / 2), y = Math.round(spot[1]);
+    for (const d of drops.filter((q) => q.spot === spot)) d.parts.forEach((q) => q.h.destroy());
+    drops = drops.filter((q) => q.spot !== spot);
+    const life = Math.max(1, ticks(D.life));
+    drops.push({ spot, parts: bigText(text, x, y, ink, k), left: life, life });
+  }
+
   function told(e) {
     if (e.kind === 'roll') {
       lastRoll = e;
@@ -474,12 +488,18 @@
       }
     } else if (e.kind === 'hurt') {
       const on = e.who === 'hero' ? a.hero : a.foe;
-      if (L.float) float(String(e.dmg), ...textAt(on, L.float.at), L.inks[e.crit ? 'crit' : 'dmg']);
+      // play notes 9 Dec #8 (the author's pick, "big just under"): with layouts.arena.dmg and the panel's dmg spot, the damage as a
+      // big edged "-N" under the panel of whoever lost it (inks dmg for the foe, dmg_hero for Rowan, crit for a critical); else the
+      // number over the body (float), as before
+      const spotDmg = L.dmg && L.panels && L.panels[e.who] && L.panels[e.who].dmg;
+      if (spotDmg) drop('-' + e.dmg, spotDmg, L.inks[e.crit ? 'crit' : e.who === 'hero' ? 'dmg_hero' : 'dmg']);
+      else if (L.float) float(String(e.dmg), ...textAt(on, L.float.at), L.inks[e.crit ? 'crit' : 'dmg']);
       (e.who === 'hero' ? h.heroBar : h.foeBar).set(e.hp, on.maxHp);
       // the lost part of the bar turns light and drains away; the panel flashes once (addendum B)
       if (L.hpbar) { bars[e.who] = { kind: 'hit', from: shown[e.who], to: e.hp, max: on.maxHp, i: 0, n: ticks(L.hpbar.drain) }; flash[e.who] = ticks(L.hpbar.flash); }
       shown[e.who] = e.hp;
       if (e.who === 'hero' && h.heroHp) h.heroHp.set(`${e.hp}/${on.maxHp}`);
+      if (e.who === 'foe' && h.foeHp) h.foeHp.set(`${e.hp}/${on.maxHp}`);
     } else if (e.kind === 'dodge') {
       log.push('hero dodge');
       play('dodge');
@@ -621,6 +641,14 @@
       if (f.left <= 0) f.handle.destroy();
     }
     floats = floats.filter((f) => f.left > 0);
+    // the damage numbers at the panels drop and go
+    for (const d of drops) {
+      d.left--;
+      const dy = Math.round(L.dmg.drop * (1 - d.left / d.life));
+      for (const q of d.parts) q.h.move(q.x, q.y + dy);
+      if (d.left <= 0) d.parts.forEach((q) => q.h.destroy());
+    }
+    drops = drops.filter((d) => d.left > 0);
     drawBars();
   }
 
```
