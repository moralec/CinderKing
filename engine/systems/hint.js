import { reachTarget } from './reach.js';
import { colour } from '../core/colour.js';

export function createHint(engine) {
  const L = engine.content.layouts.hint;
  const ink = colour(L.ink);
  const fill = colour(L.fill);
  let rects = null; // array of rect handles, or null
  // what it worked out last (engine audit F4, 14 Dec): the target again only when Rowan's cell or facing, the map, the people and
  // things (actors.version) or the story's state changed, and at least every quarter second; the rects move only when their place
  // or the bob changes, and show or hide only on a change
  let key = null, target = null, at = -1e9, placed = null, visible = false;
  const n = { frames: 0, computes: 0, moves: 0 };

  function hide() {
    if (rects && visible) {
      for (const r of rects) r.show(false);
    }
    visible = false;
  }

  function update() {
    n.frames++;
    // 1. If no walk mode, wrong mode, or busy: hide and stop
    if (!engine.walk || engine.input.top() !== engine.walk.mode || engine.walk.busy()) {
      hide();
      return;
    }

    // 2. Get the hero (step 920: by the cast's id)
    const p = engine.actors.where(engine.content.cast.hero.id);
    if (!p) { hide(); return; }

    // 3. The target (steps 864, 876, 890): the one thing the hero can reach (systems/reach.js), which A acts on too
    const m = engine.map.current(), st = engine.state;
    const ver = engine.actors.version ? engine.actors.version() : n.frames;
    const k = (m && m.id) + '|' + p.x + ',' + p.y + ',' + p.facing + '|' + ver + '|' + st.flags.length + ',' + st.used.length + ','
      + Object.values(st.quests || {}).map((q) => q.stage + (q.done ? 'd' : '')).join('.');
    const now = engine.clock.now();
    if (k !== key || now - at >= 250) { key = k; at = now; target = reachTarget(engine); n.computes++; }
    if (!target) { hide(); return; }
    const T = engine.config.TILE;
    const tx = target.x, ty = target.y;
    const top = target.kind === 'person' ? ty * T + T + L.person_dy : ty * T + L.thing_dy;

    // 5. Bob
    const bob = Math.floor(engine.clock.now() / L.bob_ms) % 2 ? L.bob : 0;

    // 6. Screen coords
    const s = engine.map.toScreen(tx * engine.config.TILE + engine.config.TILE / 2, top + bob);

    // 7. Draw rects (create once, reuse); moved only when their place changes
    const here = s.x + ',' + s.y;
    if (rects && here === placed) { if (!visible) { for (const r of rects) r.show(true); visible = true; } return; }
    placed = here;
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
        idx++; n.moves++;
        if (gold) {
          rects[idx].move(s.x + dx + 1, s.y + r);
          idx++; n.moves++;
        }
      }
    }

    // Show all
    if (!visible) { for (const r of rects) r.show(true); visible = true; }
  }

  return { update, shown: () => visible, stats: () => ({ ...n }) };
}
