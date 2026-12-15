// gfx/draw.js: pictures, sprites, boxes, rectangles (page D33).
// Draws through the screen it is given and keeps the list of drawn parts so tests can read the screen (drawn()).
// No imports: every file is an ES module with named exports only.

// A colour is a whole number 0x000000..0xffffff; anything else would draw black with no word, so it throws.
function colourOf(c, what) {
  if (typeof c === 'number' && Number.isInteger(c) && c >= 0 && c <= 0xffffff) return c;
  throw new Error(`unknown ${what}: "${c}"`);
}

// How see-through a part is: a number 0..1 (left out: 1).
function alphaOf(a) {
  if (a === undefined || a === null) return 1;
  if (typeof a === 'number' && a >= 0 && a <= 1) return a;
  throw new Error(`unknown alpha: "${a}"`);
}

// How much bigger a picture is drawn: a number above 0 (left out: 1). The battle draws Rowan and the foe at 2x (ref-battle.png).
function scaleOf(s) {
  if (s === undefined || s === null) return 1;
  if (typeof s === 'number' && Number.isFinite(s) && s > 0) return s;
  throw new Error(`unknown scale: "${s}"`);
}

export function createDraw(screen) {
  // The parts of this drawer that are not destroyed, in draw order. One list per drawer (not one per module), and a destroyed
  // part leaves it, so the list does not grow for the whole session (DESIGN 7.5).
  const items = [];

  // A rounded box is drawn once into a texture of its own size, shared by every box with the same size, radius and colours, and
  // shown as a picture (engine audit F2, 14 Dec): Phaser 3.90 builds a rounded shape's arcs again on every frame it is drawn
  // (some 800 points and an earcut a box), and the two HUD panels, the talk box and every page panel are rounded. The texture is
  // drawn by the same renderer from the same shape, so the pixels are the same. It goes when the last box using it goes.
  const baked = new Map();   // key -> {n}
  function bakeKey(item) { return `__box:${item.w}x${item.h}:r${item.radius}:${item.fill}:${item.edge}`; }
  function bake(item) {
    const key = bakeKey(item), scene = screen.scene;
    const had = baked.get(key);
    if (had && scene.textures.exists(key)) { had.n++; return key; }
    const g = scene.make.graphics({}, false);
    shape(g, {...item, x: 0, y: 0});
    // even sizes: Phaser makes an odd-sized dynamic texture a pixel bigger and stretches what is drawn into it (a 97 px box came out
    // 98); the box is drawn into the corner of an even texture and only its own w x h is shown (the crop in box())
    const dt = scene.textures.addDynamicTexture(key, item.w + (item.w & 1), item.h + (item.h & 1));
    dt.draw(g, 0, 0);
    g.destroy();
    baked.set(key, {n: 1});
    return key;
  }
  function unbake(key) {
    const b = baked.get(key);
    if (!b || --b.n > 0) return;
    baked.delete(key);
    if (screen.scene.textures.exists(key)) screen.scene.textures.remove(key);
  }
  const rounded = (item) => item.kind === 'box' && item.radius > 0 && item.w > 0 && item.h > 0
    && !!(screen.scene.textures && screen.scene.textures.addDynamicTexture);

  // Draw a rect or a box into its graphics object from the item's numbers.
  function paint(item) {
    const g = item.g;
    if (item.baked) { g.setPosition(item.x, item.y); g.setAlpha(item.alpha); return; }
    g.clear();
    g.setAlpha(item.alpha);   // the alpha is applied once, here, never also in fillStyle (that would square it)
    if (item.kind === 'rect') {
      g.fillStyle(item.colour, 1);
      g.fillRect(item.x, item.y, item.w, item.h);
      return;
    }
    shape(g, item);
  }

  // A box's shape into a graphics object at the item's x, y.
  function shape(g, item) {
    // A box: a 1 px line along the middle of the outer ring of pixels (the half-pixel inset), so the edge covers exactly that ring
    // in both renderers; the fill starts inside it so the two never overlap (an overlap would show through a see-through panel).
    const {x, y, w, h, radius} = item;
    g.fillStyle(item.fill, 1);
    if (radius > 0) g.fillRoundedRect(x + 1, y + 1, w - 2, h - 2, Math.max(0, radius - 1));
    else g.fillRect(x + 1, y + 1, w - 2, h - 2);
    g.lineStyle(1, item.edge, 1);
    if (radius > 0) g.strokeRoundedRect(x + 0.5, y + 0.5, w - 1, h - 1, radius);
    else g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  // Put a new part on its layer, list it and give back its handle; `extra` holds the methods only pictures have.
  function add(lay, item, extra = {}) {
    lay.add(item.g);
    item.g._item = item;
    items.push(item);
    const handle = {
      move(nx, ny) {
        if (item.dead) return;
        item.x = nx; item.y = ny;
        if (item.kind === 'rect' || item.kind === 'box') paint(item); else item.g.setPosition(nx, ny);
      },
      frame() {},
      depth(n) { if (!item.dead && item.depth !== n) { item.depth = n; markSort(lay); } },
      show(on) { if (!item.dead) { item.shown = !!on; item.g.setVisible(item.shown); } },
      crop() {},
      alpha(a) { if (!item.dead) { item.alpha = alphaOf(a); item.g.setAlpha(item.alpha); } },
      destroy() {
        if (item.dead) return;
        item.dead = true;
        item.g.destroy();
        if (item.baked) unbake(item.baked);
        items.splice(items.indexOf(item), 1);
      },
    };
    for (const [name, f] of Object.entries(extra)) handle[name] = (...args) => { if (!item.dead) f(...args); };
    return handle;
  }

  // A filled rectangle, top-left at (x, y).
  function rect(layer, x, y, w, h, colour, alpha) {
    const lay = screen.layer(layer);   // first, so a bad name throws before anything is made
    const item = {kind: 'rect', id: null, layer, x, y, w, h, colour: colourOf(colour, 'colour'), alpha: alphaOf(alpha),
      shown: true, dead: false, depth: undefined};
    item.g = screen.scene.add.graphics();
    paint(item);
    // place(x, y, w, h): moved and sized in one paint, so an effect that changes size each frame keeps its rectangle (engine audit F9)
    return add(lay, item, {place(nx, ny, nw, nh) { item.x = nx; item.y = ny; item.w = nw; item.h = nh; paint(item); }});
  }

  // A panel: w x h with a 1 px edge inside that size and the fill inside the edge.
  function box(layer, x, y, w, h, style) {
    const lay = screen.layer(layer);
    const s = style || {};
    const item = {kind: 'box', id: null, layer, x, y, w, h, fill: colourOf(s.fill ?? 0x101830, 'fill'),
      edge: colourOf(s.edge ?? 0xffffff, 'edge'), alpha: alphaOf(s.alpha), radius: s.radius ?? 0,
      shown: true, dead: false, depth: undefined};
    if (rounded(item)) {
      item.baked = bake(item);
      item.g = screen.scene.add.image(x, y, item.baked);
      item.g.setOrigin(0, 0);
      item.g.setCrop(0, 0, item.w, item.h);
    } else item.g = screen.scene.add.graphics();
    paint(item);
    return add(lay, item);
  }

  // A light map (11 Dec, the author picked it: "deep night: the fire and the window carry the room"): w x h pixels of light,
  // RGBA bytes, put over the layer with MULTIPLY so what is under it is dimmed to the light's colour (white leaves it as it is,
  // dark blue is night). Made once per call on its own canvas texture, which goes when the part is destroyed.
  let lightKeys = 0;
  // a canvas texture from RGBA bytes (w x h), under a new __lightmapN key (the light map's and the light field's stamps, engine audit H5c)
  function pixelTexture(w, h, pixels) {
    const key = `__lightmap${++lightKeys}`;
    const tex = screen.scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext(), img = ctx.createImageData(w, h);
    img.data.set(pixels);
    ctx.putImageData(img, 0, 0);
    tex.refresh();
    return key;
  }
  function lightmap(layer, x, y, w, h, pixels) {
    const lay = screen.layer(layer);
    const key = pixelTexture(w, h, pixels);
    const g = screen.scene.add.image(x, y, key);
    g.setOrigin(0, 0);
    g.setBlendMode(Phaser.BlendModes.MULTIPLY);
    const item = {kind: 'lightmap', id: key, g, layer, x, y, w, h, alpha: 1, scale: 1, shown: true, dead: false, depth: undefined,
      crop: null, flip: false};
    const handle = add(lay, item);
    const gone = handle.destroy;
    handle.destroy = () => { gone(); if (screen.scene.textures.exists(key)) screen.scene.textures.remove(key); };
    return handle;
  }

  // A moving light field (11 Dec, the author picked A for the crypt: "torchlit: dim, the room still reads"): a w x h render texture
  // put over the layer with MULTIPLY, repainted by paint(ambient, stamps): filled with the dark ambient colour, then each stamp (a
  // texture of light made by texture()) added on at its place. A room's lights are one map-sized texture that scrolls with the map;
  // a carried lamp is a small one that follows its bearer.
  function lightfield(layer, w, h) {
    const lay = screen.layer(layer);
    const rt = screen.scene.add.renderTexture(0, 0, w, h);
    rt.setOrigin(0, 0);
    rt.setBlendMode(Phaser.BlendModes.MULTIPLY);
    const keys = [];
    const stampImages = new Map();   // light texture key -> its kept picture (paint)
    const item = {kind: 'lightmap', id: '__lightfield', g: rt, layer, x: 0, y: 0, w, h, alpha: 1, scale: 1, shown: true, dead: false,
      depth: undefined, crop: null, flip: false};
    const handle = add(lay, item, {
      // one pass (engine audit F8, 14 Dec): the fill covers the whole field, so no clear first; the stamps are kept pictures (one per
      // light texture, added in) drawn in a single draw call, not a stamp each (every call is a framebuffer switch)
      paint(ambient, stamps) {
        rt.fill(ambient, 1);
        if (!stamps.length) return;
        const list = stamps.map((st) => {
          let im = stampImages.get(st.key);
          if (!im) {
            im = screen.scene.make.image({key: st.key, add: false});
            im.setOrigin(0, 0);
            im.setBlendMode(Phaser.BlendModes.ADD);
            stampImages.set(st.key, im);
          }
          im.setPosition(st.x, st.y);
          return im;
        });
        rt.draw(list);
      },
    });
    // a texture of light from RGBA bytes (w2 x h2), for paint's stamps; it goes with the field
    handle.texture = (w2, h2, pixels) => { const key = pixelTexture(w2, h2, pixels); keys.push(key); return key; };
    const gone = handle.destroy;
    handle.destroy = () => { gone(); for (const im of stampImages.values()) im.destroy(); stampImages.clear(); for (const k of keys) if (screen.scene.textures.exists(k)) screen.scene.textures.remove(k); };
    return handle;
  }

  // A sheet's frames are numbered; a number it does not have would show the whole sheet with no word, so it throws.
  function checkFrame(key, frame) {
    if (!screen.scene.textures.get(key).has(frame)) throw new Error(`unknown frame: ${JSON.stringify(frame)} of "${key}"`);
  }

  // The methods only pictures have; a crop stays when the frame changes.
  function pictureMethods(item, isSprite) {
    const m = {
      // The crop is in the picture's own pixels (Phaser's setCrop is), so a scaled picture lists its crop scaled in drawn().
      crop(nx, ny, nw, nh) { item.crop = {x: nx, y: ny, w: nw, h: nh}; item.g.setCrop(nx, ny, nw, nh); },
    };
    // the same frame again does nothing (engine audit F9: the fight set it every step)
    if (isSprite) m.frame = (n) => { if (item.frameNow === n) return; checkFrame(item.id, n); item.g.setFrame(n); item.frameNow = n; };
    // Mirrored left to right in its own place (design action-battle, addendum A: a foe drawn facing one way turns to face Rowan)
    m.flip = (on) => { item.flip = !!on; item.g.setFlipX(item.flip); };
    // filled with one colour, its shape kept (fight redesign step 1: a body flashes white in the hit-stop, as in Capcom's arcade
    // fights); null gives it back its own colours
    m.fill = (c) => { if (c === null || c === undefined) { if (item.filled !== null && item.filled !== undefined) item.g.clearTint(); item.filled = null; return; }
      const v = colourOf(c, 'fill'); if (item.filled !== v) { item.g.setTintFill(v); item.filled = v; } };
    return m;
  }

  function picture(kind, layer, key, frame, x, y, opts) {
    const lay = screen.layer(layer);
    if (!screen.has(key)) throw new Error(`unknown key: "${key}"`);
    if (kind === 'sprite') checkFrame(key, frame);
    const alpha = alphaOf(opts?.alpha);
    const scale = scaleOf(opts?.scale);
    const g = kind === 'sprite' ? screen.scene.add.sprite(x, y, key, frame) : screen.scene.add.image(x, y, key);
    g.setOrigin(0, 0);
    g.setAlpha(alpha);
    // The scale was ignored before review 7: the battle's Rowan and foe came out half size, Rowan cut off at the screen's left.
    g.setScale(scale);
    const item = {kind, id: key, g, layer, x, y, w: g.displayWidth, h: g.displayHeight, alpha, scale, shown: true, dead: false,
      depth: undefined, crop: null, flip: false};
    const methods = pictureMethods(item, kind === 'sprite');
    if (opts?.crop) methods.crop(opts.crop.x, opts.crop.y, opts.crop.w, opts.crop.h);
    if (opts?.flip) methods.flip(true);
    return add(lay, item, methods);
  }

  // A filled polygon (fight redesign step 1: the blade trails, sparks and rings of a blow): points [[x, y], ...] in screen pixels,
  // concave allowed. set(points, colour, alpha) draws it again with new points (and colour and alpha, when given), so an effect that
  // changes every step keeps its part (engine audit F9). drawn() lists it as kind 'poly' with its bounding box.
  function poly(layer, points, colour, alpha) {
    const lay = screen.layer(layer);
    const item = {kind: 'poly', id: null, layer, x: 0, y: 0, w: 0, h: 0, pts: [], colour: colourOf(colour, 'colour'), alpha: alphaOf(alpha),
      shown: true, dead: false, depth: undefined};
    item.g = screen.scene.add.graphics();
    const paintPoly = () => {
      const g = item.g, P = item.pts;
      g.clear(); g.setAlpha(item.alpha);
      if (P.length < 3) { item.w = 0; item.h = 0; return; }
      g.fillStyle(item.colour, 1);
      g.fillPoints(P.map(([x, y]) => ({x, y})), true);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      item.x = Math.round(x0); item.y = Math.round(y0); item.w = Math.round(x1 - x0); item.h = Math.round(y1 - y0);
    };
    item.pts = points || [];
    paintPoly();
    return add(lay, item, {set(pts, c, a) {
      item.pts = pts || [];
      if (c !== undefined) item.colour = colourOf(c, 'colour');
      if (a !== undefined) item.alpha = alphaOf(a);
      paintPoly();
    }});
  }

  // A loaded picture at (x, y), its own size times opts.scale. opts: {alpha, scale, crop, flip}.
  function image(layer, key, x, y, opts) { return picture('image', layer, key, undefined, x, y, opts); }

  // Frame `frame` of a loaded sheet at (x, y), the frame's size times opts.scale. opts: {alpha, scale, crop, flip (mirrored)}.
  function sprite(layer, key, frame, x, y, opts) { return picture('sprite', layer, key, frame, x, y, opts); }

  // Every visible part, in draw order; for a cropped picture x/y/w/h are the visible part; a mirrored picture also has flip: true
  // (left out otherwise, so the parts read as before). Fresh objects each call.
  function drawn() {
    return items.filter(i => i.shown).map(i => {
      const c = i.crop;
      const k = i.scale ?? 1;
      const d = c ? {kind: i.kind, id: i.id, x: i.x + c.x * k, y: i.y + c.y * k, w: c.w * k, h: c.h * k, layer: i.layer}
        : {kind: i.kind, id: i.id, x: i.x, y: i.y, w: i.w, h: i.h, layer: i.layer};
      if (i.flip) d.flip = true;
      return d;
    });
  }

  // A layer whose depths changed is sorted once, just before the next frame is drawn (engine audit F3, 14 Dec): depth() was a whole
  // sort on every call, and every person, thing and animal sets theirs on each frame of a step. With no game to say when a frame is
  // drawn (a test's stand-in screen), it sorts at once as before.
  const dirty = new Set();
  let hooked = false;
  function markSort(lay) {
    const ev = screen.scene && screen.scene.sys && screen.scene.sys.game && screen.scene.sys.game.events;
    if (!ev) { sortLayer(lay); return; }
    if (!hooked) { hooked = true; ev.on('prerender', flushSorts); }
    dirty.add(lay);
  }
  function flushSorts() {
    for (const lay of dirty) sortLayer(lay);
    dirty.clear();
  }

  // Sort a layer's children by depth (higher in front); Array.sort is stable, so equal depths keep their draw order.
  function sortLayer(lay) {
    lay.list.sort((a, b) => ((a._item && a._item.depth) ?? 0) - ((b._item && b._item.depth) ?? 0));
  }

  return {rect, box, poly, image, sprite, lightmap, lightfield, drawn};
}
