# Step 973: systems/arena.js arenaInput: the foe's lunge shape and Rowan's frames go to the drawing; core/content.js: their checks

Change `systems/arena.js` (arenaInput only) and `core/content.js` only.

**Why:** design action-battle, addendum C (approved 7 Dec): every foe has a strike and a recoil frame and its own lunge shape
(`battle.json moves.<id>.lunge`: `arc`, how high its picture rises on the way, below 0 a dip; `lift`, how far above the ground
it is always drawn), and Rowan has his own fight frames (`battle.json arena.hero.frames`). The author asked for "an attack per
monster ... Like the wolf jumping and going back" and "the same for hour hero".

**What to do:**

1.  `arenaInput`: take `lunge` out of the foe's moves as `frames` is (`const { frames, lunge, ...moves } = ...`), and `frames`
    out of Rowan's (`const { frames: heroFrames, ...heroMoves } = A.hero`; `input.hero.moves` is `{ ...heroMoves, round }`).
    Neither reaches the rules. Return also `lunge: {arc, lift}` (each `0` when left out; moves.default's lunge counts under the
    foe's own, as every move field does) and `heroFrames` (or `null`). Update the doc comment.
2.  `core/content.js` `_checkArena`: one helper `frameSet(v, at, need, may)` for a set of frames in one sheet (sheet a path,
    size [w, h] whole pixels more than 0, each list in `need` a non-empty list of frame numbers 0 or more, each in `may` the same
    when there, faces "left" or "right" when there). The foe's `frames` check uses it (need walk, tell, hurt; may strike,
    recoil), with the same field names as today (`moves.<id>.frames.walk`, ...). New: `moves.<id>.lunge` (an object; `arc` any
    number; `lift` a number 0 or more; each when there) and `arena.hero.frames` (need stand, walk, wind, strike, hurt, drink).

**Not changed:** the rules, the drawing (step 974), every other file.

Test: `node plans/v2-arena-frames/tests/step-973.mjs`

Reference:

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -22,17 +22,20 @@
  * The newArena input for a fight, from the game's data (design action-battle, piece 5). Pure.
  * spec: {foeId, foe (the SRD monster), hero: {hp, maxHp, ac, attack, damage}, dice, boss, backdrop}.
  * Rowan takes battle.json arena.round; the foe's moves are moves.default with moves[foeId] over it, field by field, without
- * `frames`; the picture is arenas.bosses[foeId], else arenas[backdrop], else arenas.default.
+ * `frames` and `lunge`; the picture is arenas.bosses[foeId], else arenas[backdrop], else arenas.default.
+ * Addendum C: the foe's lunge shape {arc, lift} (moves lunge, each 0 when left out) and Rowan's frames (arena.hero.frames, else
+ * null) go to the drawing, not to the rules.
  * The foe's pace (addendum B): its own moves round when set; else arena.round x Rowan's feet / the foe's fastest SRD speed, when
  * both are known (Rowan's feet: spec.hero.feet, else arena.hero.feet); else arena.round. arena.space goes to the rules.
- * @returns {{input: object, picture: string, frames: object|null}}
+ * @returns {{input: object, picture: string, frames: object|null, lunge: {arc: number, lift: number}, heroFrames: object|null}}
  */
 export function arenaInput(content, spec) {
   const A = content.battle.arena, M = content.battle.moves, AR = content.backdrops.arenas;
   if (!A || !M || !M.default || !AR || !AR.default) {
     throw new Error('no arena data: battle.json arena and moves.default, backdrops.json arenas.default');
   }
-  const { frames, ...moves } = { ...M.default, ...(M[spec.foeId] || {}) };
+  const { frames, lunge, ...moves } = { ...M.default, ...(M[spec.foeId] || {}) };
+  const { frames: heroFrames, ...heroMoves } = A.hero;
   const feet = (spec.hero && spec.hero.feet) || A.hero.feet;
   const sp = spec.foe && spec.foe.speed ? Math.max(0, ...Object.values(spec.foe.speed).filter((v) => Number.isFinite(v))) : 0;
   const round = moves.round !== undefined ? moves.round : feet && sp > 0 ? A.round * feet / sp : A.round;
@@ -40,14 +43,15 @@
   const picture = (AR.bosses && AR.bosses[spec.foeId]) || own(spec.backdrop) || AR.default;
   const input = {
     room: { ...A.room },
-    hero: { ...spec.hero, moves: { ...A.hero, round: A.round } },
+    hero: { ...spec.hero, moves: { ...heroMoves, round: A.round } },
     foe: { hp: spec.foe.hp, ac: spec.foe.ac, attacks: spec.foe.attacks, moves: { ...moves, round } },
     dice: spec.dice,
     boss: !!spec.boss,
   };
   if (A.flee !== undefined) input.flee = A.flee;
   if (A.space !== undefined) input.space = A.space;
-  return { input, picture: picture.picture, frames: frames || null };
+  const shape = { arc: (lunge && lunge.arc) || 0, lift: (lunge && lunge.lift) || 0 };
+  return { input, picture: picture.picture, frames: frames || null, lunge: shape, heroFrames: heroFrames || null };
 }
 
 /**
--- a/core/content.js
+++ b/core/content.js
@@ -194,6 +194,20 @@
     if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) throw bad(file, field, v, what);
     return v;
   };
+  // a set of frames in one sheet (addendum A; addendum C: the foe's strike and recoil, Rowan's own): sheet, size [w, h], the
+  // lists `need` (each a non-empty list of frame numbers) and `may` (the same when there), faces "left" or "right" when there
+  const frameSet = (v, at, need, may) => {
+    const F = obj(v, battlePath, at);
+    if (typeof F.sheet !== 'string' || !F.sheet) throw bad(battlePath, at + '.sheet', F.sheet, 'must be a picture path');
+    if (!Array.isArray(F.size) || F.size.length !== 2 || !F.size.every((n) => Number.isInteger(n) && n > 0)) throw bad(battlePath, at + '.size', F.size, 'must be [w, h] in whole pixels');
+    for (const k of [...need, ...may]) {
+      const list = F[k];
+      if (list === undefined && may.includes(k)) continue;
+      if (!Array.isArray(list) || !list.length || !list.every((n) => Number.isInteger(n) && n >= 0)) throw bad(battlePath, `${at}.${k}`, list, 'must be a list of frame numbers');
+    }
+    // the way the frames are drawn: the arena mirrors them to face the other side (addendum A, step 967)
+    if (F.faces !== undefined && F.faces !== 'left' && F.faces !== 'right') throw bad(battlePath, at + '.faces', F.faces, 'must be "left" or "right"');
+  };
   const B = battle || {};
 
   // battle.json arena: the round, the chance to run, the room and the hero's moves
@@ -216,6 +230,8 @@
     num(H.swing, battlePath, 'arena.hero.swing', Number.MIN_VALUE, Infinity, 'must be a number of seconds, more than 0');
     // addendum B: Rowan's speed rating (feet), which sets each foe's pace; the least distance between the two bodies
     if (H.feet !== undefined) num(H.feet, battlePath, 'arena.hero.feet', Number.MIN_VALUE, Infinity, 'must be a speed in feet, more than 0');
+    // Rowan's own fight frames (addendum C): ready, walk, wind-up, slash, hurt, drink
+    if (H.frames !== undefined) frameSet(H.frames, 'arena.hero.frames', ['stand', 'walk', 'wind', 'strike', 'hurt', 'drink'], []);
     if (A.space !== undefined && (num(A.space, battlePath, 'arena.space', 12, Infinity, 'must be a number of pixels, at least 12') >= H.reach)) {
       throw bad(battlePath, 'arena.space', A.space, `must be less than arena.hero.reach (${H.reach}), so Rowan can reach a foe that has come up to him`);
     }
@@ -241,16 +257,13 @@
       for (const k of ['enter', 'tell', 'recover', 'bold']) field(k, Number.MIN_VALUE, 'must be a number of seconds, more than 0');
       // a foe's own time between strikes (addendum B): it wins over the pace from its speed
       if (m.round !== undefined) num(m.round, battlePath, `${at}.round`, Number.MIN_VALUE, Infinity, 'must be a number of seconds, more than 0');
-      if (m.frames !== undefined) {
-        const F = obj(m.frames, battlePath, at + '.frames');
-        if (typeof F.sheet !== 'string' || !F.sheet) throw bad(battlePath, at + '.frames.sheet', F.sheet, 'must be a picture path');
-        if (!Array.isArray(F.size) || F.size.length !== 2 || !F.size.every((n) => Number.isInteger(n) && n > 0)) throw bad(battlePath, at + '.frames.size', F.size, 'must be [w, h] in whole pixels');
-        for (const k of ['walk', 'tell', 'hurt']) {
-          const list = F[k];
-          if (!Array.isArray(list) || !list.length || !list.every((n) => Number.isInteger(n) && n >= 0)) throw bad(battlePath, `${at}.frames.${k}`, list, 'must be a list of frame numbers');
-        }
-        // the way the frames are drawn: the arena mirrors them to face Rowan (addendum A, step 967)
-        if (F.faces !== undefined && F.faces !== 'left' && F.faces !== 'right') throw bad(battlePath, at + '.frames.faces', F.faces, 'must be "left" or "right"');
+      if (m.frames !== undefined) frameSet(m.frames, at + '.frames', ['walk', 'tell', 'hurt'], ['strike', 'recoil']);
+      // the shape of its lunge (addendum C): arc, how high the picture rises on the way (below 0: it dips); lift, how far above
+      // the ground it is always drawn (a flyer); room pixels, each 0 when left out
+      if (m.lunge !== undefined) {
+        const G = obj(m.lunge, battlePath, at + '.lunge');
+        if (G.arc !== undefined) num(G.arc, battlePath, at + '.lunge.arc', -Infinity, Infinity, 'must be a number of pixels');
+        if (G.lift !== undefined) num(G.lift, battlePath, at + '.lunge.lift', 0, Infinity, 'must be a number of pixels, 0 or more');
       }
     }
   }
```
