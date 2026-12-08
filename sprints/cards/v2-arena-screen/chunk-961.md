# Step 961: systems/arena.js: frames into steps, the keys, the events drawn

Change `systems/arena.js` only.

**Why:** the rules advance in fixed steps of 1/60 s (design action-battle, "Fixed steps, the frame loop and the tests") so a fight
ends the same way at any frame rate, on the desktop and the handheld. The screen turns each frame's time into steps, reads the keys
for each step, and draws what the step's events say.

**What to do:**

1.  `update(ms)`: does nothing with no fight, a fight over, or after `stepN`. Throws on a time that is not a number 0 or more.
    Adds `Math.round(ms * 60000)` to a running total (sixtieths of a microsecond: one step is 1 000 000; in whole microseconds a
    1/30 s frame falls short of two steps). Runs steps while the total holds one, at most 4 a frame; what is left beyond 4 steps is
    dropped (`total %= 1000000`).
2.  The keys of each step: `dx`, `dy` from the arrows held (`engine.input.down`), `a` when A was pressed since the last step that
    ran (the mode's `press('a')` sets it; the step that runs takes it and clears it).
3.  `stepN(n, keys)` for the test hook: throws without a fight or for `n` not a whole number 1 or more; from then on `update` no
    longer steps this fight; `dx`, `dy` hold for all `n` steps, `a`, `drink` and `run` go to the first only; returns every event.
4.  One step: `core/arena.js step(a, keys)`, then each event is told, then the screen is drawn from the state; when the fight is
    over, open()'s promise is resolved with the result, once.
5.  Told: `roll` adds `"<by> d20 <n> <hit|miss|crit>[ <dmg>]"` to the log, keeps it as `lastRoll`, and puts the die (a text at
    `layouts.arena.die.at`) and its word (`texts.json battle` `hit`, `miss` or `crit`, at `label.at`) over the target; `hurt` floats
    the damage over the hurt body (`float`: rises `rise` px over `life` steps) and sets its bar; `drink` floats `+heal` and sets
    Rowan's bar; `swing` and `short` draw a slash (a rect of `slash.len`) in front of Rowan.
6.  Drawn each step: Rowan's walk frames while he moves (one every 8 steps), else his stand frame; he blinks while `blink` > 0; a
    see-through rect over him (`layouts.arena.tint`) red while he blinks from a hit, blue while he drinks; the slash goes when he
    stops swinging; the foe's frames by state (tell, hurt while blinking, walk), or the portrait bobbing; the foe hidden when dead;
    `tell.text` over it during its tell; the die shows faces from the looks dice (`engine.looks`) while the hold is above 7, then the
    real d20 and the word; it goes when the hold ends; floating numbers rise and go.
7.  `close()` also takes down the die and the floating numbers. The mode's `press` sets the A press.

**Not changed:** `core/arena.js`, every other file.

Test: `node plans/v2-arena-screen/tests/step-960.mjs && node plans/v2-arena-screen/tests/step-961.mjs`

Reference:

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -7,6 +7,13 @@
 import { newArena, step, canPause, BODY } from '../core/arena.js';
 import { outfit } from '../core/hero.js';
 
+// Time is kept in sixtieths of a microsecond, so one step (1/60 s) is a whole 1 000 000 and frames of 1/60 s and 1/30 s are whole
+// numbers of steps (in whole microseconds a 1/30 s frame, 33 333, falls short of two steps). At most 4 steps run in one frame (a long
+// frame, a stall); the time beyond them is dropped, so the fight never races to catch up.
+const STEP_UNITS = 1000000;
+const MAX_STEPS = 4;
+const SHOW = 7;          // the last steps of a hold (a.hold from 7 down to 1) show the real d20 and the word
+const WALK_EVERY = 8;    // steps between two walk frames
 const BOB_EVERY = 15;    // steps between the two heights of a still portrait
 
 /**
@@ -46,6 +53,10 @@
   let a = null, done = null, frames = null, foeSize = null, portrait = null;
   let h = {};             // the handles
   let log = [], lastRoll = null;
+  let units = 0, press = false, manual = false;
+  let die = null;         // {e: the roll, text: its word, face and label: the two texts}; shown while the roll's hold lasts
+  let floats = [];        // {handle, left, x, y}
+  let drinking = false, moved = 0, last = null;
 
   const ink = (s) => parseInt(String(s).slice(1), 16);
   const fs = () => (frames ? 1 : L.foe.scale);
@@ -64,6 +75,7 @@
     const built = arenaInput(content, spec);
     a = newArena(built.input);
     frames = built.frames; log = []; lastRoll = null;
+    units = 0; press = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
     const layer = L.layer;
     await engine.screen.loadImage(built.picture, built.picture);
     h.picture = engine.draw.image(layer, built.picture, 0, 0);
@@ -86,11 +98,132 @@
     }
     h.heroBar = parts.bar(engine, L.bars.hero, a.hero.hp, a.hero.maxHp, L.inks.hp, { layer });
     h.foeBar = parts.bar(engine, L.bars.foe, a.foe.hp, a.foe.maxHp, L.inks.hp, { layer });
-    h.mode = { name: 'battle', press() {} };
+    // named 'battle', as the menu battle's mode is, so what looks for that name keeps working
+    h.mode = { name: 'battle', press(action) { if (action === 'a') press = true; } };
     engine.input.push(h.mode);
     return new Promise((resolve) => { done = resolve; });
   }
 
+  /** The keys of the step that runs now: the arrows held, and A when it was pressed since the last step that ran. */
+  function keysNow() {
+    const d = (k) => !!(engine.input.down && engine.input.down(k));
+    const keys = { dx: (d('right') ? 1 : 0) - (d('left') ? 1 : 0), dy: (d('down') ? 1 : 0) - (d('up') ? 1 : 0), a: press };
+    press = false;
+    return keys;
+  }
+
+  function update(ms) {
+    if (!a || a.over || manual) return;
+    if (!Number.isFinite(ms) || ms < 0) throw new Error('bad frame time: ' + JSON.stringify(ms));
+    units += Math.round(ms * 60000);
+    for (let n = 0; n < MAX_STEPS && units >= STEP_UNITS && !a.over; n++) {
+      units -= STEP_UNITS;
+      one(keysNow());
+    }
+    if (units >= STEP_UNITS) units %= STEP_UNITS;
+  }
+
+  /** The test hook's stepping (design: actions.arenaStep): from the first call on, the frames no longer step this fight. dx and dy
+   *  hold for all n steps; a, drink (a heal) and run apply to the first step only. The events of every step, in order. */
+  function stepN(n, keys) {
+    if (!a) throw new Error('no arena fight is open');
+    if (!Number.isInteger(n) || n < 1) throw new Error('bad step count: ' + JSON.stringify(n));
+    manual = true;
+    const k = keys || {}, all = [];
+    for (let i = 0; i < n && !a.over; i++) {
+      const ks = { dx: k.dx || 0, dy: k.dy || 0 };
+      if (i === 0) { if (k.a) ks.a = true; if (k.drink !== undefined) ks.drink = k.drink; if (k.run) ks.run = true; }
+      all.push(...one(ks));
+    }
+    return all;
+  }
+
+  /** One step: the rules move, then the screen follows the state and the events. */
+  function one(keys) {
+    const ev = step(a, keys);
+    for (const e of ev) told(e);
+    draw();
+    if (a.over && done) { const d = done; done = null; d(a.over); }
+    return ev;
+  }
+
+  function float(text, x, y, colour) {
+    const t = engine.text.write(L.layer, Math.round(x), Math.round(y), text, { ink: colour });
+    floats.push({ handle: t, left: L.float.life, x, y });
+  }
+
+  function told(e) {
+    if (e.kind === 'roll') {
+      lastRoll = e;
+      log.push(`${e.by} d20 ${e.d20} ${e.crit ? 'crit' : e.hit ? 'hit' : 'miss'}${e.hit ? ' ' + e.dmg : ''}`);
+      const on = e.by === 'hero' ? a.foe : a.hero, word = e.crit ? T.crit : e.hit ? T.hit : T.miss;
+      if (die) { die.face.destroy(); die.label.destroy(); }
+      die = { e, text: word,
+        face: engine.text.write(L.layer, Math.round(on.x + L.die.at[0]), Math.round(on.y + L.die.at[1]), '', { ink: L.inks.die }),
+        label: engine.text.write(L.layer, Math.round(on.x + L.label.at[0]), Math.round(on.y + L.label.at[1]), '', { ink: L.inks[e.crit ? 'crit' : e.hit ? 'hit' : 'miss'] }) };
+    } else if (e.kind === 'hurt') {
+      const on = e.who === 'hero' ? a.hero : a.foe;
+      float(String(e.dmg), on.x + L.float.at[0], on.y + L.float.at[1], L.inks[e.crit ? 'crit' : 'dmg']);
+      (e.who === 'hero' ? h.heroBar : h.foeBar).set(e.hp, on.maxHp);
+    } else if (e.kind === 'drink') {
+      drinking = true;
+      float('+' + e.heal, a.hero.x + L.float.at[0], a.hero.y + L.float.at[1], L.inks.heal);
+      h.heroBar.set(e.hp, a.hero.maxHp);
+    } else if (e.kind === 'swing' || e.kind === 'short') {
+      if (h.slash) h.slash.destroy();
+      const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.hero.face];
+      const len = L.slash.len, w = dx ? len : 2, hh = dy ? len : 2;
+      const x = a.hero.x + dx * (BODY / 2 + len / 2) - w / 2, y = a.hero.y + dy * (BODY / 2 + len / 2) - hh / 2;
+      h.slash = engine.draw.rect(L.layer, Math.round(x), Math.round(y), w, hh, ink(L.inks.slash), 1);
+    }
+  }
+
+  /** The screen as the state is: positions, frames, blinks, the tell, the tints, the die and the floating numbers. */
+  function draw() {
+    const H = a.hero, F = a.foe;
+    // Rowan: walking frames while he moves, else standing; blinking after a hit
+    const walking = H.x !== last.x || H.y !== last.y;
+    last = { x: H.x, y: H.y };
+    if (walking) moved++;
+    const walk = cast.frame.walk[H.face];
+    h.hero.frame(walking ? walk[Math.floor(moved / WALK_EVERY) % walk.length] : cast.frame.stand[H.face]);
+    h.hero.move(...heroAt());
+    h.hero.show(H.blink === 0 || Math.floor(H.blink / 4) % 2 === 0);
+    // the tint over Rowan: red while he blinks from a hit, blue while he drinks
+    if (H.state !== 'still') drinking = false;
+    const tint = drinking ? L.inks.drink : H.blink > 0 ? L.inks.hurt : null;
+    if (h.tint) { h.tint.destroy(); h.tint = null; }
+    if (tint) {
+      const [x, y] = heroAt(), s = L.hero.scale;
+      h.tint = engine.draw.rect(L.layer, x, y, cast.frame.w * s, cast.frame.h * s, ink(tint), L.tint);
+    }
+    // the slash lasts while he swings
+    if (h.slash && H.state !== 'swing') { h.slash.destroy(); h.slash = null; }
+    // the foe: its frames by state, or the portrait bobbing; blinking after a hit; "!" over it during its tell
+    if (frames) {
+      const list = F.state === 'tell' ? frames.tell : F.blink > 0 ? frames.hurt : frames.walk;
+      h.foe.frame(list[Math.floor(a.steps / WALK_EVERY) % list.length]);
+    }
+    h.foe.move(...foeAt());
+    h.foe.show(F.state !== 'dead' && (F.blink === 0 || Math.floor(F.blink / 4) % 2 === 0));
+    if (F.state === 'tell' && !h.tell) h.tell = engine.text.write(L.layer, Math.round(F.x + L.tell.at[0]), Math.round(F.y + L.tell.at[1]), L.tell.text, { ink: L.inks.tell });
+    if (h.tell) { if (F.state !== 'tell') { h.tell.destroy(); h.tell = null; } else h.tell.move(Math.round(F.x + L.tell.at[0]), Math.round(F.y + L.tell.at[1])); }
+    // the die tumbles over the target during the hold (its faces from the looks dice), then shows the real d20 and the word
+    if (die) {
+      if (a.hold === 0) { die.face.destroy(); die.label.destroy(); die = null; }
+      else if (a.hold > SHOW) {
+        const looks = engine.looks || { int: (n) => Math.floor(Math.random() * n) };
+        die.face.set(String(looks.int(20) + 1));
+      } else { die.face.set(String(die.e.d20)); die.label.set(die.text); }
+    }
+    // floating numbers rise and go
+    for (const f of floats) {
+      f.left--;
+      f.handle.move(Math.round(f.x), Math.round(f.y - L.float.rise * (1 - f.left / L.float.life)));
+      if (f.left <= 0) f.handle.destroy();
+    }
+    floats = floats.filter((f) => f.left > 0);
+  }
 
   function view() {
     if (!a) return null;
@@ -103,9 +236,12 @@
   function close() {
     if (!a) return;
     for (const k of Object.keys(h)) if (h[k] && typeof h[k].destroy === 'function') h[k].destroy();
+    if (die) { die.face.destroy(); die.label.destroy(); die = null; }
+    for (const f of floats) f.handle.destroy();
+    floats = [];
     if (engine.input.top() === h.mode) engine.input.pop(h.mode);
     h = {}; a = null; done = null;
   }
 
-  return { open, view, close, active: () => !!a };
+  return { open, update, stepN, view, close, active: () => !!a };
 }
```
