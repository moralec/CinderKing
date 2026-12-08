# Step 971: systems/arena.js arenaInput: each foe's pace by its speed; core/content.js: the new fields' checks

Change `systems/arena.js` (`arenaInput` only) and `core/content.js`.

**Why:** design action-battle, addendum B, change 5. The author: "our character has a constat attack speed and hte opponets are
faster or slower depending on your speed rating". And the checks for the fields addendum B adds to the game's data.

**What to do:**

1.  `arenaInput(content, spec)`: Rowan keeps `arena.round`. The foe's `round`: its own `moves.<id>.round` (or moves.default's)
    when set; else, when Rowan's feet (`spec.hero.feet`, else `battle.json arena.hero.feet`) and the foe's speed (the fastest of
    the SRD monster's `speed` values, e.g. `{walk: 10, fly: 40}` gives 40) are both known and more than 0, `arena.round x feet /
    speed`; else `arena.round`, as today. Update the JSDoc.
2.  `arenaInput`: when `arena.space` is given, pass it as `input.space`.
3.  `core/content.js` `_checkArena`, each only when present, each a ContentError naming the field (the file is battle.json):
    `arena.hero.feet` a number more than 0; `arena.space` a number at least 12 and less than `arena.hero.reach` (two messages:
    "at least 12", and "must be less than arena.hero.reach (34), so Rowan can reach a foe that has come up to him");
    `moves.<id>.round` (default too) a number of seconds more than 0.
4.  `core/content.js` `_checkArenaLayout` (layouts.json), each only when present: `arena.lunge` a number more than 0;
    `arena.hpbar` an object with `drain` more than 0 and `flash` 0 or more (seconds); with hpbar, `arena.inks.chip` and
    `arena.inks.flash` must be '#rrggbb'. Add them to the JSDoc.

**Not changed:** the drawing (step 972), `core/arena.js`, every other file.

Test: `node plans/v2-arena-lunge/tests/step-971.mjs`

Reference:

```diff
--- a/core/content.js
+++ b/core/content.js
@@ -139,6 +139,8 @@
  * layouts.json arena's placement (design action-battle, addendum A): each field is checked when it is there (none is required;
  * left out, the room is drawn at the screen's top left, 1 screen pixel a room pixel, the picture where the room is, no panels).
  * at, picture_at: [x, y] screen pixels; zoom: a whole number 1 to 4; panels.hero {panel, name, hp}, panels.foe {panel, name}.
+ * Addendum B: lunge, room pixels a strike's picture slides forward, more than 0; hpbar {drain, flash}, seconds (drain more than 0,
+ * flash 0 or more), with inks.chip and inks.flash as '#rrggbb'.
  */
 function _checkArenaLayout(layouts, file) {
   const L = layouts && layouts.arena;
@@ -153,6 +155,17 @@
   if (L.at !== undefined) spot(L.at, 'arena.at');
   if (L.picture_at !== undefined) spot(L.picture_at, 'arena.picture_at');
   if (L.zoom !== undefined && !(Number.isInteger(L.zoom) && L.zoom >= 1 && L.zoom <= 4)) throw bad('arena.zoom', L.zoom, 'must be a whole number from 1 to 4');
+  if (L.lunge !== undefined && !(typeof L.lunge === 'number' && Number.isFinite(L.lunge) && L.lunge > 0)) throw bad('arena.lunge', L.lunge, 'must be a number of room pixels, more than 0');
+  if (L.hpbar !== undefined) {
+    const P = L.hpbar;
+    if (!P || typeof P !== 'object' || Array.isArray(P)) throw bad('arena.hpbar', P, 'must be an object');
+    if (!(typeof P.drain === 'number' && Number.isFinite(P.drain) && P.drain > 0)) throw bad('arena.hpbar.drain', P.drain, 'must be a number of seconds, more than 0');
+    if (!(typeof P.flash === 'number' && Number.isFinite(P.flash) && P.flash >= 0)) throw bad('arena.hpbar.flash', P.flash, 'must be a number of seconds, 0 or more');
+    for (const k of ['chip', 'flash']) {
+      const v = L.inks && L.inks[k];
+      if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw bad('arena.inks.' + k, v, "must be a colour '#rrggbb' (arena.hpbar needs it)");
+    }
+  }
   if (L.panels !== undefined) {
     if (!L.panels || typeof L.panels !== 'object' || Array.isArray(L.panels)) throw bad('arena.panels', L.panels, 'must be an object');
     for (const side of ['hero', 'foe']) {
@@ -201,6 +214,11 @@
     num(H.speed, battlePath, 'arena.hero.speed', Number.MIN_VALUE, Infinity, 'must be a number of pixels a second, more than 0');
     num(H.reach, battlePath, 'arena.hero.reach', ARENA_MIN_REACH, Infinity, `must be a number of pixels, at least ${ARENA_MIN_REACH}`);
     num(H.swing, battlePath, 'arena.hero.swing', Number.MIN_VALUE, Infinity, 'must be a number of seconds, more than 0');
+    // addendum B: Rowan's speed rating (feet), which sets each foe's pace; the least distance between the two bodies
+    if (H.feet !== undefined) num(H.feet, battlePath, 'arena.hero.feet', Number.MIN_VALUE, Infinity, 'must be a speed in feet, more than 0');
+    if (A.space !== undefined && (num(A.space, battlePath, 'arena.space', 12, Infinity, 'must be a number of pixels, at least 12') >= H.reach)) {
+      throw bad(battlePath, 'arena.space', A.space, `must be less than arena.hero.reach (${H.reach}), so Rowan can reach a foe that has come up to him`);
+    }
   }
 
   // battle.json moves: default (all fields) and one entry per monster id (any fields, over default)
@@ -221,6 +239,8 @@
       field('speed', 0, 'must be a number of pixels a second, 0 or more');
       field('reach', ARENA_MIN_REACH, `must be a number of pixels, at least ${ARENA_MIN_REACH}`);
       for (const k of ['enter', 'tell', 'recover', 'bold']) field(k, Number.MIN_VALUE, 'must be a number of seconds, more than 0');
+      // a foe's own time between strikes (addendum B): it wins over the pace from its speed
+      if (m.round !== undefined) num(m.round, battlePath, `${at}.round`, Number.MIN_VALUE, Infinity, 'must be a number of seconds, more than 0');
       if (m.frames !== undefined) {
         const F = obj(m.frames, battlePath, at + '.frames');
         if (typeof F.sheet !== 'string' || !F.sheet) throw bad(battlePath, at + '.frames.sheet', F.sheet, 'must be a picture path');
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -21,8 +21,10 @@
 /**
  * The newArena input for a fight, from the game's data (design action-battle, piece 5). Pure.
  * spec: {foeId, foe (the SRD monster), hero: {hp, maxHp, ac, attack, damage}, dice, boss, backdrop}.
- * Both sides take battle.json arena.round; the foe's moves are moves.default with moves[foeId] over it, field by field, without
+ * Rowan takes battle.json arena.round; the foe's moves are moves.default with moves[foeId] over it, field by field, without
  * `frames`; the picture is arenas.bosses[foeId], else arenas[backdrop], else arenas.default.
+ * The foe's pace (addendum B): its own moves round when set; else arena.round x Rowan's feet / the foe's fastest SRD speed, when
+ * both are known (Rowan's feet: spec.hero.feet, else arena.hero.feet); else arena.round. arena.space goes to the rules.
  * @returns {{input: object, picture: string, frames: object|null}}
  */
 export function arenaInput(content, spec) {
@@ -31,16 +33,20 @@
     throw new Error('no arena data: battle.json arena and moves.default, backdrops.json arenas.default');
   }
   const { frames, ...moves } = { ...M.default, ...(M[spec.foeId] || {}) };
+  const feet = (spec.hero && spec.hero.feet) || A.hero.feet;
+  const sp = spec.foe && spec.foe.speed ? Math.max(0, ...Object.values(spec.foe.speed).filter((v) => Number.isFinite(v))) : 0;
+  const round = moves.round !== undefined ? moves.round : feet && sp > 0 ? A.round * feet / sp : A.round;
   const own = (k) => k && k !== 'bosses' && k !== 'note' && AR[k] ? AR[k] : null;
   const picture = (AR.bosses && AR.bosses[spec.foeId]) || own(spec.backdrop) || AR.default;
   const input = {
     room: { ...A.room },
     hero: { ...spec.hero, moves: { ...A.hero, round: A.round } },
-    foe: { hp: spec.foe.hp, ac: spec.foe.ac, attacks: spec.foe.attacks, moves: { ...moves, round: A.round } },
+    foe: { hp: spec.foe.hp, ac: spec.foe.ac, attacks: spec.foe.attacks, moves: { ...moves, round } },
     dice: spec.dice,
     boss: !!spec.boss,
   };
   if (A.flee !== undefined) input.flee = A.flee;
+  if (A.space !== undefined) input.space = A.space;
   return { input, picture: picture.picture, frames: frames || null };
 }
 
```
