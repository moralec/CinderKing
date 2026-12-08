# Step 968: systems/arena.js: the strip on the screen, the zoom, the HP panels, the foe facing Rowan

Change `systems/arena.js` only.

**Why:** design action-battle, addendum A (approved 7 Dec): the fight is a narrow strip at the foot of the screen, drawn at 2x, with
both HP panels on top, and a foe with frames faces Rowan. The rules (`core/arena.js`) do not change: only where and how big the
room is drawn.

**What to do:**

1.  From `layouts.arena`: `AT = at || [0, 0]`, `ZOOM = zoom || 1`, `PIC = picture_at || AT`. A room spot `(x, y)` is on the
    screen at `(AT[0] + x * ZOOM, AT[1] + y * ZOOM)`.
2.  Rowan's sprite scale is `hero.scale * ZOOM`; the foe's is `ZOOM` for frames and `foe.scale * ZOOM` for a portrait. A body is
    drawn as before (its centre's x, its feet at the body's foot, `y + BODY / 2`), but on the screen spots; the portrait's bob is
    `2 * ZOOM`. The tint covers Rowan at his drawn size.
3.  The picture is drawn once at `PIC`.
4.  The slash is worked out in room pixels as before, then drawn at the screen spot of its corner, `len * ZOOM` by `2 * ZOOM` (or the
    other way for up and down).
5.  The die, the word, the floating numbers and the tell are at the body's screen spot plus their layout offset (screen pixels,
    not zoomed).
6.  `layouts.arena.panels`, when given, before the bars (so the bars show on them): `panels.hero`: a panel (`parts.panel`) at its
    `panel`, `cast.hero.name` at its `name` (`parts.label`), and `"<hp>/<max>"` right-aligned at its `hp` (`{right: true}`), set
    again on every hurt and drink of Rowan's; `panels.foe`: a panel and the foe's name (the spec's SRD monster's `name`, else its
    id). `close()` takes them down with the rest.
7.  The foe faces Rowan: when its frames give `faces`, it is mirrored when Rowan is on the other side (`hero.x < foe.x` is left).
    Drawn with `{scale, flip}` (opts left out only at zoom 1 with no mirror, as before), and `flip(...)` again on each draw with
    the frames. Frames without `faces`, and portraits, are never mirrored.

**Not changed:** `core/arena.js`, every other file.

Test: `node plans/v2-arena-strip/tests/step-968.mjs`

Reference:

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -65,17 +65,29 @@
   let pending = {};       // a drink (its heal) or a run chosen in the B menu, for the next step that runs
   let menu = null;        // the B menu while it is open: {panel, list, rows, potions: null | {list, ids}, note}
   let helping = false;    // the (i) help is open: nothing steps
+  let foeName = '';       // the foe's name, for its panel
 
   const ink = (s) => parseInt(String(s).slice(1), 16);
-  const fs = () => (frames ? 1 : L.foe.scale);
-  // a body's centre is its (x, y) in the room; the room is drawn at the screen's (0, 0), so a room pixel is a screen pixel
+  // Where the room is on the screen (design action-battle, addendum A): its top left at layouts.arena.at, drawn at
+  // layouts.arena.zoom screen pixels a room pixel; left out, the screen's (0, 0) and 1, as before.
+  const AT = L.at || [0, 0], ZOOM = L.zoom || 1, PIC = L.picture_at || AT;
+  const sx = (x) => AT[0] + x * ZOOM, sy = (y) => AT[1] + y * ZOOM;
+  const fs = () => (frames ? 1 : L.foe.scale) * ZOOM;
+  // a body's centre is its (x, y) in the room; its sprite is drawn with its feet on the screen spot of the body's foot
   function heroAt() {
-    const s = L.hero.scale;
-    return [Math.round(a.hero.x - cast.frame.w * s / 2), Math.round(a.hero.y + BODY / 2 - cast.frame.feet * s)];
+    const s = L.hero.scale * ZOOM;
+    return [Math.round(sx(a.hero.x) - cast.frame.w * s / 2), Math.round(sy(a.hero.y + BODY / 2) - cast.frame.feet * s)];
   }
   function foeAt() {
-    const s = fs(), [w, hh] = foeSize, bob = portrait !== null && a.foe.state !== 'dead' ? (Math.floor(a.steps / BOB_EVERY) % 2) * 2 : 0;
-    return [Math.round(a.foe.x - w * s / 2), Math.round(a.foe.y + BODY / 2 - hh * s) - bob];
+    const s = fs(), [w, hh] = foeSize, bob = portrait !== null && a.foe.state !== 'dead' ? (Math.floor(a.steps / BOB_EVERY) % 2) * 2 * ZOOM : 0;
+    return [Math.round(sx(a.foe.x) - w * s / 2), Math.round(sy(a.foe.y + BODY / 2) - hh * s) - bob];
+  }
+  // a text's spot: the body's screen spot plus the layout's offset (screen pixels)
+  const textAt = (on, off) => [Math.round(sx(on.x) + off[0]), Math.round(sy(on.y) + off[1])];
+  // a foe with frames faces Rowan: mirrored when he is on the other side from the way its frames are drawn (frames.faces)
+  function foeFlip() {
+    if (!frames || !frames.faces) return false;
+    return (a.hero.x < a.foe.x ? 'left' : 'right') !== frames.faces;
   }
 
   async function open(spec) {
@@ -87,23 +99,35 @@
     dice = spec.dice; pending = {}; menu = null; helping = false;
     const layer = L.layer;
     await engine.screen.loadImage(built.picture, built.picture);
-    h.picture = engine.draw.image(layer, built.picture, 0, 0);
+    h.picture = engine.draw.image(layer, built.picture, PIC[0], PIC[1]);
     // Rowan, in his outfit's sheet, standing towards the foe
     const sheet = cast.hero.sheets[outfit(engine.state.hero, content.items, cast)];
     await engine.screen.loadSheet(sheet, sheet, cast.frame.w, cast.frame.h);
     h.heroSheet = sheet;
-    h.hero = engine.draw.sprite(layer, sheet, cast.frame.stand[a.hero.face], ...heroAt(), { scale: L.hero.scale });
+    h.hero = engine.draw.sprite(layer, sheet, cast.frame.stand[a.hero.face], ...heroAt(), { scale: L.hero.scale * ZOOM });
     // the foe: its frames (battle.json moves.<id>.frames), else its still portrait, bobbing 2 px
     if (frames) {
       await engine.screen.loadSheet(frames.sheet, frames.sheet, frames.size[0], frames.size[1]);
       foeSize = frames.size; portrait = null;
-      h.foe = engine.draw.sprite(layer, frames.sheet, frames.walk[0], ...foeAt());
+      h.foe = engine.draw.sprite(layer, frames.sheet, frames.walk[0], ...foeAt(), ZOOM === 1 && !foeFlip() ? undefined : { scale: fs(), flip: foeFlip() });
     } else {
       const P = content.battle.portraits, e = P.monsters[spec.foeId];
       if (!e) throw new Error('no portrait: "' + spec.foeId + '"');
       await engine.screen.loadSheet(P.sheet, P.sheet, P.size, P.size);
       foeSize = [P.size, P.size]; portrait = e.frame;
-      h.foe = engine.draw.sprite(layer, P.sheet, e.frame, ...foeAt(), { scale: L.foe.scale });
+      h.foe = engine.draw.sprite(layer, P.sheet, e.frame, ...foeAt(), { scale: fs() });
+    }
+    // the HP panels (layouts.arena.panels, addendum A): Rowan's name and HP numbers, the foe's name; under the bars
+    foeName = (spec.foe && spec.foe.name) || spec.foeId;
+    const PN = L.panels || {};
+    if (PN.hero) {
+      h.heroPanel = parts.panel(engine, PN.hero.panel, { layer });
+      h.heroName = parts.label(engine, PN.hero.name, cast.hero.name, { layer });
+      h.heroHp = parts.label(engine, PN.hero.hp, `${a.hero.hp}/${a.hero.maxHp}`, { layer, right: true });
+    }
+    if (PN.foe) {
+      h.foePanel = parts.panel(engine, PN.foe.panel, { layer });
+      h.foeName = parts.label(engine, PN.foe.name, foeName, { layer });
     }
     h.heroBar = parts.bar(engine, L.bars.hero, a.hero.hp, a.hero.maxHp, L.inks.hp, { layer });
     h.foeBar = parts.bar(engine, L.bars.foe, a.foe.hp, a.foe.maxHp, L.inks.hp, { layer });
@@ -250,22 +274,25 @@
       const on = e.by === 'hero' ? a.foe : a.hero, word = e.crit ? T.crit : e.hit ? T.hit : T.miss;
       if (die) { die.face.destroy(); die.label.destroy(); }
       die = { e, text: word,
-        face: engine.text.write(L.layer, Math.round(on.x + L.die.at[0]), Math.round(on.y + L.die.at[1]), '', { ink: L.inks.die }),
-        label: engine.text.write(L.layer, Math.round(on.x + L.label.at[0]), Math.round(on.y + L.label.at[1]), '', { ink: L.inks[e.crit ? 'crit' : e.hit ? 'hit' : 'miss'] }) };
+        face: engine.text.write(L.layer, ...textAt(on, L.die.at), '', { ink: L.inks.die }),
+        label: engine.text.write(L.layer, ...textAt(on, L.label.at), '', { ink: L.inks[e.crit ? 'crit' : e.hit ? 'hit' : 'miss'] }) };
     } else if (e.kind === 'hurt') {
       const on = e.who === 'hero' ? a.hero : a.foe;
-      float(String(e.dmg), on.x + L.float.at[0], on.y + L.float.at[1], L.inks[e.crit ? 'crit' : 'dmg']);
+      float(String(e.dmg), ...textAt(on, L.float.at), L.inks[e.crit ? 'crit' : 'dmg']);
       (e.who === 'hero' ? h.heroBar : h.foeBar).set(e.hp, on.maxHp);
+      if (e.who === 'hero' && h.heroHp) h.heroHp.set(`${e.hp}/${on.maxHp}`);
     } else if (e.kind === 'drink') {
       drinking = true;
-      float('+' + e.heal, a.hero.x + L.float.at[0], a.hero.y + L.float.at[1], L.inks.heal);
+      float('+' + e.heal, ...textAt(a.hero, L.float.at), L.inks.heal);
       h.heroBar.set(e.hp, a.hero.maxHp);
+      if (h.heroHp) h.heroHp.set(`${e.hp}/${a.hero.maxHp}`);
     } else if (e.kind === 'swing' || e.kind === 'short') {
       if (h.slash) h.slash.destroy();
       const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.hero.face];
+      // in room pixels, then onto the screen: the slash grows with the zoom
       const len = L.slash.len, w = dx ? len : 2, hh = dy ? len : 2;
       const x = a.hero.x + dx * (BODY / 2 + len / 2) - w / 2, y = a.hero.y + dy * (BODY / 2 + len / 2) - hh / 2;
-      h.slash = engine.draw.rect(L.layer, Math.round(x), Math.round(y), w, hh, ink(L.inks.slash), 1);
+      h.slash = engine.draw.rect(L.layer, Math.round(sx(x)), Math.round(sy(y)), w * ZOOM, hh * ZOOM, ink(L.inks.slash), 1);
     }
   }
 
@@ -285,7 +312,7 @@
     const tint = drinking ? L.inks.drink : H.blink > 0 ? L.inks.hurt : null;
     if (h.tint) { h.tint.destroy(); h.tint = null; }
     if (tint) {
-      const [x, y] = heroAt(), s = L.hero.scale;
+      const [x, y] = heroAt(), s = L.hero.scale * ZOOM;
       h.tint = engine.draw.rect(L.layer, x, y, cast.frame.w * s, cast.frame.h * s, ink(tint), L.tint);
     }
     // the slash lasts while he swings
@@ -294,11 +321,12 @@
     if (frames) {
       const list = F.state === 'tell' ? frames.tell : F.blink > 0 ? frames.hurt : frames.walk;
       h.foe.frame(list[Math.floor(a.steps / WALK_EVERY) % list.length]);
+      if (frames.faces && h.foe.flip) h.foe.flip(foeFlip());
     }
     h.foe.move(...foeAt());
     h.foe.show(F.state !== 'dead' && (F.blink === 0 || Math.floor(F.blink / 4) % 2 === 0));
-    if (F.state === 'tell' && !h.tell) h.tell = engine.text.write(L.layer, Math.round(F.x + L.tell.at[0]), Math.round(F.y + L.tell.at[1]), L.tell.text, { ink: L.inks.tell });
-    if (h.tell) { if (F.state !== 'tell') { h.tell.destroy(); h.tell = null; } else h.tell.move(Math.round(F.x + L.tell.at[0]), Math.round(F.y + L.tell.at[1])); }
+    if (F.state === 'tell' && !h.tell) h.tell = engine.text.write(L.layer, ...textAt(F, L.tell.at), L.tell.text, { ink: L.inks.tell });
+    if (h.tell) { if (F.state !== 'tell') { h.tell.destroy(); h.tell = null; } else h.tell.move(...textAt(F, L.tell.at)); }
     // the die tumbles over the target during the hold (its faces from the looks dice), then shows the real d20 and the word
     if (die) {
       if (a.hold === 0) { die.face.destroy(); die.label.destroy(); die = null; }
```
