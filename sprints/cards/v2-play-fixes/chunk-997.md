# Step 997: three fixes from the author's play (9 Dec)

Change `core/hero.js` and `systems/arena.js` only.

**The test's set-up (not to change):** node only. Part 1 calls `healHero`. Parts 2 and 3 open fights on the arena cards' stage
(plans/v2-arena-words/tests/_stage.mjs, the fake drawing that records each picture's place and whether it is shown).

**Why:** the author's play notes, 9 Dec. "Eating the Apple removes hit points": the state keeps a full hero's hp as `null`, and
`healHero` read that as 0, so a 3 HP heal on a full Rowan left him at 3. "The ham thief disappears for a second after you hit him
one time": a hit body blinks (shown 4 steps, hidden 4); when a roll freezes the fight on a hidden beat the body stays hidden for the
whole hold. And a foe at its start spot, 150 of a 160-pixel room, is drawn with half its picture off the screen.

**What to do** (the reference diff is the whole answer):
* `core/hero.js` `healHero`: the old hp is `hero.hp ?? maxHp` (null is full), not `?? 0`.
* `systems/arena.js`: `inRoom(left, width)` keeps a picture's left edge between `AT[0]` and `AT[0] + room.w x ZOOM - width`;
  `heroAt()` and `foeAt()` pass their x through it (the body stays where the rules put it; only the drawing moves).
* `systems/arena.js` `draw`: the hero and the foe are shown whenever `a.hold > 0`; outside a hold they blink as before.

**Test:** `node plans/v2-play-fixes/tests/step-997.mjs`

## Reference diff

```diff
--- i/core/hero.js
+++ w/core/hero.js
@@ -216,7 +216,8 @@
   if (amount !== 'full' && (!Number.isInteger(amount) || amount <= 0)) {
     throw new Error(`bad heal: "${amount}"`);
   }
-  const oldHp = hero.hp ?? 0;
+  // hp null means full (the state's convention): a heal then changes nothing (play notes 9 Dec #2: the apple took Rowan to 3 HP)
+  const oldHp = hero.hp ?? maxHp;
   let newHp;
   if (amount === 'full') {
     newHp = maxHp;
--- i/systems/arena.js
+++ w/systems/arena.js
@@ -123,13 +123,16 @@
   // addendum C), else his overworld sprite at layouts arena hero.scale
   const heroLook = () => (heroFrames ? [ZOOM, heroFrames.size[0], heroFrames.size[1], heroFrames.size[1]] : [L.hero.scale * ZOOM, cast.frame.w, cast.frame.feet, cast.frame.h]);
   // a body's centre is its (x, y) in the room; its sprite is drawn with its feet on the screen spot of the body's foot
+  // a picture's left edge kept inside the room as drawn (play notes 9 Dec #5: a foe pushed to the wall hung half off the screen);
+  // the body stays where the rules put it
+  const inRoom = (left, width) => Math.max(AT[0], Math.min(AT[0] + a.room.w * ZOOM - width, left));
   function heroAt() {
     const [s, w, feet] = heroLook();
-    return [Math.round(sx(a.hero.x + off.hero[0]) - w * s / 2), Math.round(sy(a.hero.y + off.hero[1] + BODY / 2) - feet * s)];
+    return [Math.round(inRoom(sx(a.hero.x + off.hero[0]) - w * s / 2, w * s)), Math.round(sy(a.hero.y + off.hero[1] + BODY / 2) - feet * s)];
   }
   function foeAt() {
     const s = fs(), [w, hh] = foeSize, bob = portrait !== null && a.foe.state !== 'dead' ? (Math.floor(a.steps / BOB_EVERY) % 2) * 2 * ZOOM : 0;
-    return [Math.round(sx(a.foe.x + off.foe[0]) - w * s / 2), Math.round(sy(a.foe.y + off.foe[1] - shape.lift + BODY / 2) - hh * s) - bob];
+    return [Math.round(inRoom(sx(a.foe.x + off.foe[0]) - w * s / 2, w * s)), Math.round(sy(a.foe.y + off.foe[1] - shape.lift + BODY / 2) - hh * s) - bob];
   }
   // a text's spot: the body's screen spot plus the layout's offset (screen pixels)
   const textAt = (on, off) => [Math.round(sx(on.x) + off[0]), Math.round(sy(on.y) + off[1])];
@@ -572,7 +575,8 @@
       h.hero.frame(walking ? walk[Math.floor(moved / WALK_EVERY) % walk.length] : cast.frame.stand[H.face]);
     }
     h.hero.move(...heroAt());
-    h.hero.show(H.blink === 0 || Math.floor(H.blink / 4) % 2 === 0);
+    // blinking, but never hidden while a roll holds the fight (play notes 9 Dec #5: frozen on a hidden beat, a body vanished for 1.5 s)
+    h.hero.show(a.hold > 0 || H.blink === 0 || Math.floor(H.blink / 4) % 2 === 0);
     // the tint over Rowan: red while he blinks from a hit, blue while he drinks
     if (H.state !== 'still') drinking = false;
     const tint = drinking ? L.inks.drink : H.blink > 0 ? L.inks.hurt : null;
@@ -592,7 +596,7 @@
       if (frames.faces && h.foe.flip) h.foe.flip(foeFlip());
     }
     h.foe.move(...foeAt());
-    h.foe.show(F.state !== 'dead' && (F.blink === 0 || Math.floor(F.blink / 4) % 2 === 0));
+    h.foe.show(F.state !== 'dead' && (a.hold > 0 || F.blink === 0 || Math.floor(F.blink / 4) % 2 === 0));
     if (F.state === 'tell' && !h.tell) h.tell = engine.text.write(L.layer, ...textAt({ x: F.x, y: F.y - shape.lift }, L.tell.at), L.tell.text, { ink: L.inks.tell });
     if (h.tell) { if (F.state !== 'tell') { h.tell.destroy(); h.tell = null; } else h.tell.move(...textAt({ x: F.x, y: F.y - shape.lift }, L.tell.at)); }
     // the die tumbles over the target during the hold (its faces from the looks dice), then shows the real d20 and the word
```
