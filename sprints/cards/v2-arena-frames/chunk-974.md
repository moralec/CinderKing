# Step 974: systems/arena.js: the foe's strike and recoil frames, its arc and lift; Rowan's own fight frames

Change `systems/arena.js` only.

**Why:** design action-battle, addendum C (approved 7 Dec), changes 1 to 3. The author, on the mock-up: "This works gor all so
lets do all monsters like this", "We need also the same for hour hero", "wow this is perfect!".

**What to do:**

1.  New constants `RECOIL = 15` (steps of the foe's recoil frames after its lunge, 0.25 s) and `WIND = 0.4` (the part of
    Rowan's swing that shows his wind-up). New state, reset in `open()` from step 973's `arenaInput`: `heroFrames`, `shape`
    ({arc, lift}), `recoil` (0).
2.  `heroLook()`: [scale, frame width, feet row, frame height]: with heroFrames `[ZOOM, size[0], size[1], size[1]]` (feet on the
    frame's bottom row, drawn at the zoom), else `[L.hero.scale x ZOOM, cast.frame.w, cast.frame.feet, cast.frame.h]` as today.
    `heroAt()` and the tint rect use it. `foeAt()` draws the picture `shape.lift` room pixels higher. `heroFlip()` as
    `foeFlip()`: mirrored when the foe is on the other side from `heroFrames.faces`.
3.  `open()`: with heroFrames, load its sheet in `size` frames and draw Rowan from it, frame `stand[0]`, scale ZOOM, flip
    `heroFlip()`; else his outfit's sheet as today.
4.  `draw()`, the lunges: `recoil` counts down one a draw (before the loop). For the foe's lunge, the offset's y also goes up by
    `arc x sin(pi x k)` when arc > 0, or down by `-arc x k` when arc < 0 (k the lunge's own `sin(pi x i / n)`), so a leap rises
    half way and lands on Rowan, a dive drops onto him. When the foe's lunge ends, `recoil = RECOIL`.
5.  Rowan's frame with heroFrames: during a swing, `wind` while `H.left > n - ceil(n x WIND)` (n = `ticks(arena.hero.swing)`),
    then `strike`; else `drink` while drinking (state still); else `hurt` while he blinks; else `walk` while he moves (by
    `moved`, as today); else `stand`. Lists other than walk turn by `a.steps`. Flip each draw. Without heroFrames, as today.
6.  The foe's frame: `tell` during the tell; else `strike` while its lunge is on (when it has strike frames); else `recoil`
    while `recoil > 0` (when it has them); else `hurt` while it blinks; else `walk`.
7.  The "!" is raised by `shape.lift` too (its spot from `{x: F.x, y: F.y - shape.lift}`).

**Not changed:** the rules, the die, the HP bars, the B menu, every other file.

Test: `node plans/v2-arena-frames/tests/step-974.mjs`

Reference:

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -17,6 +17,8 @@
 const SHOW = 7;          // the last steps of a hold (a.hold from 7 down to 1) show the real d20 and the word
 const WALK_EVERY = 8;    // steps between two walk frames
 const BOB_EVERY = 15;    // steps between the two heights of a still portrait
+const RECOIL = 15;       // steps the foe shows its recoil frames after its lunge (0.25 s; addendum C)
+const WIND = 0.4;        // the part of Rowan's swing that shows his wind-up frames (addendum C)
 
 /**
  * The newArena input for a fight, from the game's data (design action-battle, piece 5). Pure.
@@ -76,6 +78,9 @@
   let menu = null;        // the B menu while it is open: {panel, list, rows, potions: null | {list, ids}, note}
   let helping = false;    // the (i) help is open: nothing steps
   let foeName = '';       // the foe's name, for its panel
+  let heroFrames = null;  // addendum C: Rowan's fight frames (battle.json arena.hero.frames), else his overworld sprite
+  let shape = { arc: 0, lift: 0 };   // addendum C: the foe's lunge shape, room pixels
+  let recoil = 0;         // addendum C: steps left of the foe's recoil frames after its lunge
   let lunge = {};         // addendum B: {hero, foe}: {dx, dy, px, i, n}, a picture sliding forward and back
   let off = { hero: [0, 0], foe: [0, 0] };   // the pictures' lunge offsets now, room pixels
   let shown = {};         // {hero, foe}: the HP each bar shows
@@ -89,14 +94,17 @@
   const AT = L.at || [0, 0], ZOOM = L.zoom || 1, PIC = L.picture_at || AT;
   const sx = (x) => AT[0] + x * ZOOM, sy = (y) => AT[1] + y * ZOOM;
   const fs = () => (frames ? 1 : L.foe.scale) * ZOOM;
+  // Rowan's picture: [scale, frame width, feet row, frame height]: his fight frames (feet on their bottom row, drawn at the zoom,
+  // addendum C), else his overworld sprite at layouts arena hero.scale
+  const heroLook = () => (heroFrames ? [ZOOM, heroFrames.size[0], heroFrames.size[1], heroFrames.size[1]] : [L.hero.scale * ZOOM, cast.frame.w, cast.frame.feet, cast.frame.h]);
   // a body's centre is its (x, y) in the room; its sprite is drawn with its feet on the screen spot of the body's foot
   function heroAt() {
-    const s = L.hero.scale * ZOOM;
-    return [Math.round(sx(a.hero.x + off.hero[0]) - cast.frame.w * s / 2), Math.round(sy(a.hero.y + off.hero[1] + BODY / 2) - cast.frame.feet * s)];
+    const [s, w, feet] = heroLook();
+    return [Math.round(sx(a.hero.x + off.hero[0]) - w * s / 2), Math.round(sy(a.hero.y + off.hero[1] + BODY / 2) - feet * s)];
   }
   function foeAt() {
     const s = fs(), [w, hh] = foeSize, bob = portrait !== null && a.foe.state !== 'dead' ? (Math.floor(a.steps / BOB_EVERY) % 2) * 2 * ZOOM : 0;
-    return [Math.round(sx(a.foe.x + off.foe[0]) - w * s / 2), Math.round(sy(a.foe.y + off.foe[1] + BODY / 2) - hh * s) - bob];
+    return [Math.round(sx(a.foe.x + off.foe[0]) - w * s / 2), Math.round(sy(a.foe.y + off.foe[1] - shape.lift + BODY / 2) - hh * s) - bob];
   }
   // a text's spot: the body's screen spot plus the layout's offset (screen pixels)
   const textAt = (on, off) => [Math.round(sx(on.x) + off[0]), Math.round(sy(on.y) + off[1])];
@@ -105,23 +113,34 @@
     if (!frames || !frames.faces) return false;
     return (a.hero.x < a.foe.x ? 'left' : 'right') !== frames.faces;
   }
+  // Rowan's fight frames face the foe the same way (addendum C)
+  function heroFlip() {
+    if (!heroFrames || !heroFrames.faces) return false;
+    return (a.foe.x < a.hero.x ? 'left' : 'right') !== heroFrames.faces;
+  }
 
   async function open(spec) {
     if (a) throw new Error('an arena fight is already open');
     const built = arenaInput(content, spec);
     a = newArena(built.input);
-    frames = built.frames; log = []; lastRoll = null;
+    frames = built.frames; heroFrames = built.heroFrames; shape = built.lunge; recoil = 0; log = []; lastRoll = null;
     units = 0; press = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
     dice = spec.dice; pending = {}; menu = null; helping = false;
     lunge = {}; off = { hero: [0, 0], foe: [0, 0] }; shown = { hero: a.hero.hp, foe: a.foe.hp }; bars = {}; flash = {};
     const layer = L.layer;
     await engine.screen.loadImage(built.picture, built.picture);
     h.picture = engine.draw.image(layer, built.picture, PIC[0], PIC[1]);
-    // Rowan, in his outfit's sheet, standing towards the foe
-    const sheet = cast.hero.sheets[outfit(engine.state.hero, content.items, cast)];
-    await engine.screen.loadSheet(sheet, sheet, cast.frame.w, cast.frame.h);
-    h.heroSheet = sheet;
-    h.hero = engine.draw.sprite(layer, sheet, cast.frame.stand[a.hero.face], ...heroAt(), { scale: L.hero.scale * ZOOM });
+    // Rowan: his fight frames, standing ready and facing the foe (addendum C); else in his outfit's sheet, standing towards the foe
+    if (heroFrames) {
+      await engine.screen.loadSheet(heroFrames.sheet, heroFrames.sheet, heroFrames.size[0], heroFrames.size[1]);
+      h.heroSheet = heroFrames.sheet;
+      h.hero = engine.draw.sprite(layer, heroFrames.sheet, heroFrames.stand[0], ...heroAt(), { scale: ZOOM, flip: heroFlip() });
+    } else {
+      const sheet = cast.hero.sheets[outfit(engine.state.hero, content.items, cast)];
+      await engine.screen.loadSheet(sheet, sheet, cast.frame.w, cast.frame.h);
+      h.heroSheet = sheet;
+      h.hero = engine.draw.sprite(layer, sheet, cast.frame.stand[a.hero.face], ...heroAt(), { scale: L.hero.scale * ZOOM });
+    }
     // the foe: its frames (battle.json moves.<id>.frames), else its still portrait, bobbing 2 px
     if (frames) {
       await engine.screen.loadSheet(frames.sheet, frames.sheet, frames.size[0], frames.size[1]);
@@ -334,21 +353,34 @@
   /** The screen as the state is: positions, frames, blinks, the tell, the tints, the die and the floating numbers. */
   function draw() {
     const H = a.hero, F = a.foe;
-    // the lunges: forward and back on a half sine, one step a draw
+    // the lunges: forward and back on a half sine, one step a draw; the foe's picture also rises on its arc (a leap; below 0 it
+    // dips, a dive), and shows its recoil frames for RECOIL steps once it is back (addendum C)
+    if (recoil > 0) recoil--;
     for (const who of ['hero', 'foe']) {
       const g = lunge[who];
       if (!g) { off[who] = [0, 0]; continue; }
       g.i++;
       const k = g.i >= g.n ? 0 : Math.sin(Math.PI * g.i / g.n);
       off[who] = [g.dx * g.px * k, g.dy * g.px * k];
-      if (g.i >= g.n) lunge[who] = null;
+      if (who === 'foe' && shape.arc) off.foe[1] -= shape.arc > 0 ? shape.arc * Math.sin(Math.PI * k) : shape.arc * k;
+      if (g.i >= g.n) { lunge[who] = null; if (who === 'foe') recoil = RECOIL; }
     }
     // Rowan: walking frames while he moves, else standing; blinking after a hit
     const walking = H.x !== last.x || H.y !== last.y;
     last = { x: H.x, y: H.y };
     if (walking) moved++;
-    const walk = cast.frame.walk[H.face];
-    h.hero.frame(walking ? walk[Math.floor(moved / WALK_EVERY) % walk.length] : cast.frame.stand[H.face]);
+    if (heroFrames) {
+      // his fight frames (addendum C): the wind-up for the first WIND of his swing, then the slash; drinking; hurt while he
+      // blinks; walking; else standing ready. Mirrored to face the foe.
+      const HF = heroFrames, n = ticks(content.battle.arena.hero.swing);
+      const list = H.state === 'swing' ? (H.left > n - Math.ceil(n * WIND) ? HF.wind : HF.strike)
+        : drinking && H.state === 'still' ? HF.drink : H.blink > 0 ? HF.hurt : walking ? HF.walk : HF.stand;
+      h.hero.frame(list[Math.floor((list === HF.walk ? moved : a.steps) / WALK_EVERY) % list.length]);
+      if (h.hero.flip) h.hero.flip(heroFlip());
+    } else {
+      const walk = cast.frame.walk[H.face];
+      h.hero.frame(walking ? walk[Math.floor(moved / WALK_EVERY) % walk.length] : cast.frame.stand[H.face]);
+    }
     h.hero.move(...heroAt());
     h.hero.show(H.blink === 0 || Math.floor(H.blink / 4) % 2 === 0);
     // the tint over Rowan: red while he blinks from a hit, blue while he drinks
@@ -356,21 +388,23 @@
     const tint = drinking ? L.inks.drink : H.blink > 0 ? L.inks.hurt : null;
     if (h.tint) { h.tint.destroy(); h.tint = null; }
     if (tint) {
-      const [x, y] = heroAt(), s = L.hero.scale * ZOOM;
-      h.tint = engine.draw.rect(L.layer, x, y, cast.frame.w * s, cast.frame.h * s, ink(tint), L.tint);
+      const [x, y] = heroAt(), [s, w, , hh] = heroLook();
+      h.tint = engine.draw.rect(L.layer, x, y, w * s, hh * s, ink(tint), L.tint);
     }
     // the slash lasts while he swings
     if (h.slash && H.state !== 'swing') { h.slash.destroy(); h.slash = null; }
     // the foe: its frames by state, or the portrait bobbing; blinking after a hit; "!" over it during its tell
     if (frames) {
-      const list = F.state === 'tell' ? frames.tell : F.blink > 0 ? frames.hurt : frames.walk;
+      // addendum C: its strike frames while its picture lunges, its recoil frames just after (each when it has them)
+      const list = F.state === 'tell' ? frames.tell : lunge.foe && frames.strike ? frames.strike
+        : recoil > 0 && frames.recoil ? frames.recoil : F.blink > 0 ? frames.hurt : frames.walk;
       h.foe.frame(list[Math.floor(a.steps / WALK_EVERY) % list.length]);
       if (frames.faces && h.foe.flip) h.foe.flip(foeFlip());
     }
     h.foe.move(...foeAt());
     h.foe.show(F.state !== 'dead' && (F.blink === 0 || Math.floor(F.blink / 4) % 2 === 0));
-    if (F.state === 'tell' && !h.tell) h.tell = engine.text.write(L.layer, ...textAt(F, L.tell.at), L.tell.text, { ink: L.inks.tell });
-    if (h.tell) { if (F.state !== 'tell') { h.tell.destroy(); h.tell = null; } else h.tell.move(...textAt(F, L.tell.at)); }
+    if (F.state === 'tell' && !h.tell) h.tell = engine.text.write(L.layer, ...textAt({ x: F.x, y: F.y - shape.lift }, L.tell.at), L.tell.text, { ink: L.inks.tell });
+    if (h.tell) { if (F.state !== 'tell') { h.tell.destroy(); h.tell = null; } else h.tell.move(...textAt({ x: F.x, y: F.y - shape.lift }, L.tell.at)); }
     // the die tumbles over the target during the hold (its faces from the looks dice), then shows the real d20 and the word
     if (die) {
       if (a.hold === 0) { die.face.destroy(); die.label.destroy(); die = null; }
```
