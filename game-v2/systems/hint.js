import { counterAt } from '../core/tiled.js';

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

    // 3. Faced cell
    let tx = p.x, ty = p.y;
    if (p.facing === 'up') ty -= 1;
    else if (p.facing === 'down') ty += 1;
    else if (p.facing === 'left') tx -= 1;
    else if (p.facing === 'right') tx += 1;

    // 4. Check what's at the faced cell
    const o = engine.actors.at(tx, ty);
    let top;
    if (o && o.kind === 'person' && o.id !== 'rowan') {
      // person: above the head
      top = ty * engine.config.TILE + engine.config.TILE + L.person_dy;
    } else if (o && o.kind === 'thing') {
      // thing: at cell top + thing_dy
      top = ty * engine.config.TILE + L.thing_dy;
    } else if (counterAt(engine.map.current(), tx, ty)) {
      // counter cell (even if someone stands on it, as long as it's not a person/thing target)
      top = ty * engine.config.TILE + L.thing_dy;
    } else {
      hide();
      return;
    }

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
