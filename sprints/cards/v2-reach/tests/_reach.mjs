// Shared set-up for card V2RC's step tests (steps 890-892): the real game, encounters off, and the finders the three steps use.
import { openReal } from '../../../test/review/_game.mjs';
export async function setUp() {
  const g = await openReal();
  await g.ev(`window.__T = await import('/core/tiled.js'); window.__S = await import('/core/story.js'); __main.engine.walk.encounters(false); return 1`);
  g.at = async (x, y, facing, map = 'brindlemere') => { await g.ev(`await __main.engine.walk.enter({map: '${map}', x: ${x}, y: ${y}, facing: '${facing}'}, null); return 1`); await g.wait(500); };
  g.key = async (k, ms = 900) => { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(ms); };
  g.rowan = () => g.ev(`return __main.engine.actors.where('rowan')`);
  g.mapId = () => g.ev(`return __main.engine.map.current().id`);
  g.talking = () => g.ev(`return !!window.__game.dialogueOpen`);
  g.close2 = async () => { for (let i = 0; i < 12 && (await g.talking()); i++) await g.key('a', 300); await g.ev(`return 1`); };
  return g;
}
// On Brindlemere: a person or a live thing (`kind`) with a free cell exactly 2 steps from it (straight or diagonal), and nothing else
// usable (person, live thing, door, counter) within 3 steps of that cell; `away`: a facing from that cell toward nothing.
export const FIND2 = (kind) => `const e = __main.engine, m = e.map.current(), T = window.__T, S = window.__S, out = [];
  const doors = Object.values(m.doors || {});
  const live = (o) => o && o.id !== 'rowan' && (o.kind === 'person' || (o.kind === 'thing' && (() => { const t = e.content.pack.things.find((k) => k.id === o.id); return t && S.entryFor(t, e.state, e.content.pack.quests); })()));
  const busy = (x, y) => { const o = e.actors.at(x, y); return (o && o.id !== 'rowan') || doors.some((d) => d.x === x && d.y === y) || T.counterAt(m, x, y); };
  const free = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && T.kindAt(m, x, y) === 'walk' && !busy(x, y);
  const step = {up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0]};
  for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
    const o = e.actors.at(tx, ty); if (!live(o) || o.kind !== '${kind}') continue;
    for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2], [0, -2], [2, 0], [-2, 0]]) {
      const nx = tx + dx, ny = ty + dy; if (!free(nx, ny)) continue;
      let alone = true;
      for (let a = -3; a <= 3 && alone; a++) for (let b = -3; b <= 3; b++) { const x = nx + a, y = ny + b; if (Math.abs(a) + Math.abs(b) > 3 || (x === tx && y === ty)) continue; if (busy(x, y)) { alone = false; break; } }
      if (!alone) continue;
      const away = Object.entries(step).find(([k, [a, b]]) => Math.abs(nx + a - tx) + Math.abs(ny + b - ty) > 2);
      if (!away) continue;
      out.push({id: o.id, tx, ty, nx, ny, away: away[0], diag: dx !== 0 && dy !== 0});
    }
  }
  return out;`;
export const toward = (k) => { const dx = k.tx - k.nx, dy = k.ty - k.ny;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left'; if (Math.abs(dy) > Math.abs(dx)) return dy > 0 ? 'down' : 'up';
  return [dx > 0 ? 'right' : 'left', dy > 0 ? 'down' : 'up']; };
// On Brindlemere: a door into a room whose out cell has no person, live thing, other door or counter within 2 steps.
export const LONEDOOR = `const e = __main.engine, m = e.map.current(), T = window.__T, S = window.__S, rooms = e.content.game.maps;
  const live = (o) => o && o.id !== 'rowan' && (o.kind === 'person' || (o.kind === 'thing' && (() => { const t = e.content.pack.things.find((k) => k.id === o.id); return t && S.entryFor(t, e.state, e.content.pack.quests); })()));
  for (const [name, d] of Object.entries(m.doors)) {
    if (!d.out || !d.to || !rooms.includes(d.to.split('#')[0])) continue;
    let alone = true;
    for (let a = -2; a <= 2 && alone; a++) for (let b = -2; b <= 2; b++) { const x = d.out.x + a, y = d.out.y + b; if (Math.abs(a) + Math.abs(b) > 2) continue;
      if (live(e.actors.at(x, y)) || T.counterAt(m, x, y) || Object.entries(m.doors).some(([n2, d2]) => n2 !== name && d2.x === x && d2.y === y)) { alone = false; break; } }
    if (alone) return {name, ...d};
  }
  return null;`;
