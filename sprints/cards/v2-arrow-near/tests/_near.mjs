// shared set-up for steps 864-865: the real game in headless Chromium on Brindlemere; helpers that find a thing with a free cell
// beside it from which Rowan can face away from it onto a cell with nothing to use.
import { openReal } from '../../../test/review/_game.mjs';
export async function setUp() {
  const g = await openReal();
  await g.ev(`window.__T = await import('/core/tiled.js'); window.__S = await import('/core/story.js'); return 1`);
  return g;
}
// in-page: the candidates on the current map: [{thing, tx, ty, nx, ny, away, toward}]
export const FIND = `
  const e = __main.engine, m = e.map.current(), T = window.__T, S = window.__S, out = [];
  const step = {up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0]};
  const back = {up: 'down', down: 'up', left: 'right', right: 'left'};
  const doorAt = (x, y) => Object.values(m.doors || {}).some((d) => d.x === x && d.y === y);
  const free = (x, y) => T.kindAt(m, x, y) === 'walk' && !e.actors.at(x, y) && !doorAt(x, y) && !T.counterAt(m, x, y);
  for (const t of e.content.pack.things) {
    const a = e.actors.where ? null : null;
    for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
      const o = e.actors.at(tx, ty); if (!o || o.kind !== 'thing' || o.id !== t.id) continue;
      if (!S.entryFor(t, e.state, e.content.pack.quests)) continue;
      for (const [d, [ax, ay]] of Object.entries(step)) {
        const nx = tx - ax, ny = ty - ay;          // Rowan's cell: the thing is at his side d
        if (!free(nx, ny)) continue;
        const around = Object.entries(step).filter(([d2, [bx, by]]) => { const o2 = e.actors.at(nx + bx, ny + by); return o2 && o2.id !== 'rowan'; });
        if (around.length !== 1) continue;          // only this thing around him
        for (const [aw, [cx, cy]] of Object.entries(step)) {
          if (aw === d) continue;
          const fx = nx + cx, fy = ny + cy;
          if (e.actors.at(fx, fy) || doorAt(fx, fy) || T.counterAt(m, fx, fy)) continue;
          out.push({thing: t.id, tx, ty, nx, ny, away: aw, toward: d});
          break;
        }
      }
    }
  }
  return out;`;
