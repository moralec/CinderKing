import { reachTarget } from './reach.js';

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

    // 2. Get the hero (step 920: by the cast's id)
    const p = engine.actors.where(engine.content.cast.hero.id);
    if (!p) { hide(); return; }

    // 3. The target (steps 864, 876, 890): the one thing the hero can reach (systems/reach.js), which A acts on too
    const target = reachTarget(engine);
    if (!target) { hide(); return; }
    const T = engine.config.TILE;
    const tx = target.x, ty = target.y;
    const top = target.kind === 'person' ? ty * T + T + L.person_dy : ty * T + L.thing_dy;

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
