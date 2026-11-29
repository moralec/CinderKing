import { counterAt } from '../core/tiled.js';
import { entryFor } from '../core/story.js';

export function createHint(engine) {
  const L = engine.content.layouts.hint;
  const ink = parseInt(L.ink.slice(1), 16);
  const fill = parseInt(L.fill.slice(1), 16);
  let rects = null; // array of rect handles, or null

  function hide() {
    if (rects) {
      for (const r of rects) r.show(false);
    }
  }

  function update() {
    // 1. If no walk mode, wrong mode, or busy: hide and stop
    if (!engine.walk || engine.input.top() !== engine.walk.mode || engine.walk.busy()) {
      hide();
      return;
    }

    // 2. Get Rowan
    const p = engine.actors.where('rowan');
    if (!p) { hide(); return; }

    // 3. The target (steps 864, 876): the faced cell; then, nearest first out to L.near steps (1 when not given), a person or a
    //    thing with something to say now, then a door into a room, at each distance
    const step = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
    const m = engine.map.current();
    const T = engine.config.TILE;
    const usable = (x, y) => {
      const o = engine.actors.at(x, y);
      if (o && o.kind === 'person' && o.id !== 'rowan') return y * T + T + L.person_dy;
      if (o && o.kind === 'thing') {
        const t = engine.content.pack.things.find((k) => k.id === o.id);
        return t && entryFor(t, engine.state, engine.content.pack.quests) ? y * T + L.thing_dy : null;
      }
      return null;
    };
    const rooms = engine.content.game.maps;
    const doors = Object.values(m.doors || {});
    const doorTop = (x, y) => (doors.some((d) => d.x === x && d.y === y && d.to && rooms.includes(d.to.split('#')[0])) ? y * T + L.thing_dy : null);
    // the cells d steps from Rowan: at 1, up, right, down, left; further out, row by row from the top, left to right
    const ring = (d) => {
      if (d === 1) return Object.values(step);
      const out = [];
      for (let dy = -d; dy <= d; dy++) {
        const r = d - Math.abs(dy);
        for (const dx of r ? [-r, r] : [0]) out.push([dx, dy]);
      }
      return out;
    };
    const [fdx, fdy] = step[p.facing] || [0, 0];
    let tx = p.x + fdx, ty = p.y + fdy;
    let top = usable(tx, ty);
    if (top == null && !engine.actors.at(tx, ty) && counterAt(m, tx, ty)) top = ty * T + L.thing_dy;
    const near = L.near || 1;
    for (let d = 1; d <= near && top == null; d++) {
      const cells = ring(d);
      for (const [dx, dy] of cells) {
        const t2 = usable(p.x + dx, p.y + dy);
        if (t2 != null) { tx = p.x + dx; ty = p.y + dy; top = t2; break; }
      }
      if (top != null) break;
      for (const [dx, dy] of d === 1 ? [[fdx, fdy], ...cells] : cells) {
        const t2 = doorTop(p.x + dx, p.y + dy);
        if (t2 != null) { tx = p.x + dx; ty = p.y + dy; top = t2; break; }
      }
    }
    if (top == null) { hide(); return; }

    // 5. Bob
    const bob = Math.floor(engine.clock.now() / L.bob_ms) % 2 ? L.bob : 0;

    // 6. Screen coords
    const s = engine.map.toScreen(tx * engine.config.TILE + engine.config.TILE / 2, top + bob);

    // 7. Draw rects (create once, reuse)
    if (!rects) {
      rects = [];
      for (let r = 0; r < L.rows.length; r++) {
        const [dx, w, gold] = L.rows[r];
        const dark = engine.draw.rect(L.layer, s.x + dx, s.y + r, w, 1, ink, 1);
        rects.push(dark);
        if (gold) {
          const goldRect = engine.draw.rect(L.layer, s.x + dx + 1, s.y + r, w - 2, 1, fill, 1);
          rects.push(goldRect);
        }
      }
    } else {
      // Move existing rects
      let idx = 0;
      for (let r = 0; r < L.rows.length; r++) {
        const [dx, w, gold] = L.rows[r];
        rects[idx].move(s.x + dx, s.y + r);
        idx++;
        if (gold) {
          rects[idx].move(s.x + dx + 1, s.y + r);
          idx++;
        }
      }
    }

    // Show all
    for (const r of rects) r.show(true);
  }

  return { update };
}
