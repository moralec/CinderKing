// gfx/draw.js: pictures, sprites, boxes, rectangles (part 1: rect + box; part 2 adds image + sprite).
// Draws through the screen it is given; keeps the list of drawn parts so tests can read the screen.
// No imports: every file is an ES module with named exports only.

// All items drawn so far, in order.
const items = [];

export function createDraw(screen) {
  // Draw a filled rectangle at top-left (x, y) with size (w, h).
  function rect(layer, x, y, w, h, colour, alpha) {
    const g = screen.scene.add.graphics();
    g.fillStyle(colour, alpha ?? 1);
    g.fillRect(x, y, w, h);
    g.setAlpha(alpha ?? 1);
    const lay = screen.layer(layer);
    lay.add(g);
    const item = {kind: 'rect', id: null, g, layer, x, y, w, h, colour, alpha: alpha ?? 1, shown: true, dead: false, depth: undefined};
    items.push(item);
    g._item = item;
    return {
      move(nx, ny) { if (!item.dead) { item.x = nx; item.y = ny; redraw(item); } },
      frame(n) { },
      depth(n) { if (!item.dead) { item.depth = n; sortLayer(lay); } },
      show(on) { if (!item.dead) { item.shown = !!on; item.g.setVisible(item.shown); } },
      crop(nx, ny, nw, nh) { },
      alpha(a) { if (!item.dead) { item.alpha = a; item.g.setAlpha(a); } },
      destroy() { if (!item.dead) { item.dead = true; item.g.destroy(); } },
    };
  }

  // A panel: w x h with a 1 px edge inside that size and fill inside the edge.
  function box(layer, x, y, w, h, style) {
    const s = style || {};
    const fill = s.fill ?? 0x101830;
    const edge = s.edge ?? 0xffffff;
    const alpha = s.alpha ?? 1;
    const radius = s.radius ?? 0;
    const g = screen.scene.add.graphics();
    g.setAlpha(alpha);
    if (radius > 0) {
      g.fillStyle(fill, 1);
      g.fillRoundedRect(x, y, w, h, radius);
      g.lineStyle(1, edge, 1);
      g.strokeRoundedRect(x, y, w, h, radius);
    } else {
      g.fillStyle(fill, 1);
      g.fillRect(x, y, w, h);
      g.lineStyle(1, edge, 1);
      g.strokeRect(x, y, w, h);
    }
    const lay = screen.layer(layer);
    lay.add(g);
    const item = {kind: 'box', id: null, g, layer, x, y, w, h, alpha, fill, edge, radius, shown: true, dead: false, depth: undefined};
    items.push(item);
    g._item = item;
    return {
      move(nx, ny) { if (!item.dead) { item.x = nx; item.y = ny; redraw(item); } },
      frame(n) { },
      depth(n) { if (!item.dead) { item.depth = n; sortLayer(lay); } },
      show(on) { if (!item.dead) { item.shown = !!on; item.g.setVisible(item.shown); } },
      crop(nx, ny, nw, nh) { },
      alpha(a) { if (!item.dead) { item.alpha = a; item.g.setAlpha(a); } },
      destroy() { if (!item.dead) { item.dead = true; item.g.destroy(); } },
    };
  }

  // Redraw an item at its current position.
  function redraw(item) {
    const g = item.g;
    g.clear();
    g.setAlpha(item.alpha);
    if (item.kind === 'rect') {
      g.fillStyle(item.colour, 1);
      g.fillRect(item.x, item.y, item.w, item.h);
    } else {
      if (item.radius > 0) {
        g.fillStyle(item.fill, 1);
        g.fillRoundedRect(item.x, item.y, item.w, item.h, item.radius);
        g.lineStyle(1, item.edge, 1);
        g.strokeRoundedRect(item.x, item.y, item.w, item.h, item.radius);
      } else {
        g.fillStyle(item.fill, 1);
        g.fillRect(item.x, item.y, item.w, item.h);
        g.lineStyle(1, item.edge, 1);
        g.strokeRect(item.x, item.y, item.w, item.h);
      }
    }
  }

  // Draw a loaded picture at (x, y), its own size.
  // opts: { alpha } (default 1). Throws if key is not loaded.
  function image(layer, key, x, y, opts) {
    if (!screen.has(key)) throw new Error(`unknown key: "${key}"`);
    const g = screen.scene.add.image(x, y, key);
    g.setOrigin(0, 0);
    g.setAlpha(opts?.alpha ?? 1);
    const lay = screen.layer(layer);
    lay.add(g);
    const crop = opts?.crop ?? null;
    if (crop) {
      g.setCrop(crop.x, crop.y, crop.w, crop.h);
    }
    const item = {kind: 'image', id: key, g, layer, x, y, w: g.displayWidth, h: g.displayHeight, alpha: opts?.alpha ?? 1, shown: true, dead: false, depth: undefined, crop: crop ? {...crop} : null};
    items.push(item);
    g._item = item;
    return {
      move(nx, ny) { if (!item.dead) { item.x = nx; item.y = ny; g.setPosition(nx, ny); } },
      frame() { },
      depth(n) { if (!item.dead) { item.depth = n; sortLayer(lay); } },
      show(on) { if (!item.dead) { item.shown = !!on; g.setVisible(item.shown); } },
      crop(nx, ny, nw, nh) { if (!item.dead) { item.crop = {x: nx, y: ny, w: nw, h: nh}; g.setCrop(nx, ny, nw, nh); } },
      alpha(a) { if (!item.dead) { item.alpha = a; g.setAlpha(a); } },
      destroy() { if (!item.dead) { item.dead = true; g.destroy(); } },
    };
  }

  // Draw frame number `frame` of a loaded spritesheet at (x, y).
  // opts: { alpha } (default 1). Throws if key is not loaded.
  function sprite(layer, key, frame, x, y, opts) {
    if (!screen.has(key)) throw new Error(`unknown key: "${key}"`);
    const g = screen.scene.add.sprite(x, y, key);
    g.setFrame(frame);
    g.setOrigin(0, 0);
    g.setAlpha(opts?.alpha ?? 1);
    const lay = screen.layer(layer);
    lay.add(g);
    const crop = opts?.crop ?? null;
    if (crop) {
      g.setCrop(crop.x, crop.y, crop.w, crop.h);
    }
    const item = {kind: 'sprite', id: key, g, layer, x, y, w: g.displayWidth, h: g.displayHeight, alpha: opts?.alpha ?? 1, shown: true, dead: false, depth: undefined, crop: crop ? {...crop} : null};
    items.push(item);
    g._item = item;
    return {
      move(nx, ny) { if (!item.dead) { item.x = nx; item.y = ny; g.setPosition(nx, ny); } },
      frame(n) { if (!item.dead) { g.setFrame(n); } },
      depth(n) { if (!item.dead) { item.depth = n; sortLayer(lay); } },
      show(on) { if (!item.dead) { item.shown = !!on; g.setVisible(item.shown); } },
      crop(nx, ny, nw, nh) { if (!item.dead) { item.crop = {x: nx, y: ny, w: nw, h: nh}; g.setCrop(nx, ny, nw, nh); } },
      alpha(a) { if (!item.dead) { item.alpha = a; g.setAlpha(a); } },
      destroy() { if (!item.dead) { item.dead = true; g.destroy(); } },
    };
  }

  // Every visible part not destroyed, in draw order.
  // For cropped items, x/y/w/h describe the visible portion.
  function drawn() {
    return items.filter(i => i.shown && !i.dead).map(i => {
      const c = i.crop;
      if (c) {
        return {kind: i.kind, id: i.id, x: i.x + c.x, y: i.y + c.y, w: c.w, h: c.h, layer: i.layer};
      }
      return {kind: i.kind, id: i.id, x: i.x, y: i.y, w: i.w, h: i.h, layer: i.layer};
    });
  }

  // Sort a layer's children by depth (higher depth in front).
  function sortLayer(lay) {
    const children = lay.list;
    children.sort((a, b) => {
      const da = a._item ? a._item.depth : 0;
      const db = b._item ? b._item.depth : 0;
      return (da ?? 0) - (db ?? 0);
    });
  }

  return {rect, box, image, sprite, drawn};
}
