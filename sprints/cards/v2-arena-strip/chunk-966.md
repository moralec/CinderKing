# Step 966: gfx/draw.js: a picture can be drawn mirrored

Change `gfx/draw.js` only.

**Why:** design action-battle, addendum A (approved 7 Dec): a foe's frames are drawn facing one way only, and the arena mirrors
them so the foe always faces Rowan. Phaser draws a picture mirrored left to right with `setFlipX(true)`, in its own place.

**What to do:**

1.  A picture's item keeps `flip` (false when drawn).
2.  A sprite's and an image's handle gets `flip(on)`: keeps `!!on` and calls `setFlipX` with it. Like every handle method, it does
    nothing on a destroyed handle. A rect and a box have no `flip`.
3.  `draw.sprite` and `draw.image` take `opts.flip`: when true, the picture is mirrored as soon as it is drawn.
4.  `drawn()` adds `flip: true` to a mirrored part, and leaves the key out otherwise, so every part that is not mirrored reads
    exactly as before.
5.  A new frame (`frame(n)`) keeps the mirror.

**Not changed:** every other file.

Test: `node plans/v2-arena-strip/tests/step-966.mjs`

Reference:

```diff
--- a/gfx/draw.js
+++ b/gfx/draw.js
@@ -109,6 +109,8 @@
       crop(nx, ny, nw, nh) { item.crop = {x: nx, y: ny, w: nw, h: nh}; item.g.setCrop(nx, ny, nw, nh); },
     };
     if (isSprite) m.frame = (n) => { checkFrame(item.id, n); item.g.setFrame(n); };
+    // Mirrored left to right in its own place (design action-battle, addendum A: a foe drawn facing one way turns to face Rowan)
+    m.flip = (on) => { item.flip = !!on; item.g.setFlipX(item.flip); };
     return m;
   }
 
@@ -124,25 +126,29 @@
     // The scale was ignored before review 7: the battle's Rowan and foe came out half size, Rowan cut off at the screen's left.
     g.setScale(scale);
     const item = {kind, id: key, g, layer, x, y, w: g.displayWidth, h: g.displayHeight, alpha, scale, shown: true, dead: false,
-      depth: undefined, crop: null};
+      depth: undefined, crop: null, flip: false};
     const methods = pictureMethods(item, kind === 'sprite');
     if (opts?.crop) methods.crop(opts.crop.x, opts.crop.y, opts.crop.w, opts.crop.h);
+    if (opts?.flip) methods.flip(true);
     return add(lay, item, methods);
   }
 
-  // A loaded picture at (x, y), its own size times opts.scale. opts: {alpha, scale, crop}.
+  // A loaded picture at (x, y), its own size times opts.scale. opts: {alpha, scale, crop, flip}.
   function image(layer, key, x, y, opts) { return picture('image', layer, key, undefined, x, y, opts); }
 
-  // Frame `frame` of a loaded sheet at (x, y), the frame's size times opts.scale. opts: {alpha, scale, crop}.
+  // Frame `frame` of a loaded sheet at (x, y), the frame's size times opts.scale. opts: {alpha, scale, crop, flip (mirrored)}.
   function sprite(layer, key, frame, x, y, opts) { return picture('sprite', layer, key, frame, x, y, opts); }
 
-  // Every visible part, in draw order; for a cropped picture x/y/w/h are the visible part. Fresh objects each call.
+  // Every visible part, in draw order; for a cropped picture x/y/w/h are the visible part; a mirrored picture also has flip: true
+  // (left out otherwise, so the parts read as before). Fresh objects each call.
   function drawn() {
     return items.filter(i => i.shown).map(i => {
       const c = i.crop;
       const k = i.scale ?? 1;
-      if (c) return {kind: i.kind, id: i.id, x: i.x + c.x * k, y: i.y + c.y * k, w: c.w * k, h: c.h * k, layer: i.layer};
-      return {kind: i.kind, id: i.id, x: i.x, y: i.y, w: i.w, h: i.h, layer: i.layer};
+      const d = c ? {kind: i.kind, id: i.id, x: i.x + c.x * k, y: i.y + c.y * k, w: c.w * k, h: c.h * k, layer: i.layer}
+        : {kind: i.kind, id: i.id, x: i.x, y: i.y, w: i.w, h: i.h, layer: i.layer};
+      if (i.flip) d.flip = true;
+      return d;
     });
   }
 
```
