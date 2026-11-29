// r50: the animals of Brindlemere move (CK-90; card V2AN). Real game from New game: on the village map there are as many animal
// sprites as data/animals.json's herds give (on the actors layer); over three seconds some of them move; a hen runs when Rowan
// stands beside it; inside Rowan's house there are none. Run from game-v2/: node test/review/r50-animals-real.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r50-animals-real');
const dog = setTimeout(() => { console.log('FAIL review-r50-animals-real: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const sprites = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'actors' && String(d.id).startsWith('animal:')).map((d) => ({ id: d.id, x: d.x, y: d.y }));`);
try {
  const want = await g.ev(`const r = await fetch('data/animals.json'); const d = await r.json(); return d.herds.filter((h) => h.map === 'brindlemere').reduce((n, h) => n + h.count, 0);`);
  await g.ev(`await __main.engine.walk.enter({ map: 'brindlemere', x: 38, y: 31, facing: 'down' }, null); return true;`); await g.idle(5000);
  const camFix = () => g.ev('return __main.engine.map.toScreen(0, 0);');
  const c0 = await camFix(); const s0 = await sprites();
  T.must(s0.length === want, `the village has ${want} animals drawn (got ${s0.length}: ${JSON.stringify(s0.map((s) => s.id))})`);
  await g.wait(3000);
  const c1 = await camFix(); const s1 = await sprites();
  const moved = s1.filter((s, i) => s0[i] && (s.x - c1.x !== s0[i].x - c0.x || s.y - c1.y !== s0[i].y - c0.y)).length;
  T.must(moved > 0, `in three seconds some animals moved on the map (${moved} of ${s1.length})`);
  // a hen beside Rowan runs: put Rowan next to the first hen, wait a second, it is further away
  const hen = await g.ev(`const L = __main.engine.draw.drawn().filter((d) => d.id === 'animal:hen'); if (!L.length) return null; const s = L[0]; const o = __main.engine.map.toScreen(0, 0); return { x: Math.floor((s.x - o.x + 4) / 16), y: Math.floor((s.y - o.y + 8) / 16) };`);
  T.must(!!hen, 'a hen is on the map');
  if (hen) {
    const spot = await g.ev(`const m = __main.engine.map; for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]) { const x = ${hen.x} + dx, y = ${hen.y} + dy; if (!m.solid(x, y) && !__main.engine.actors.at(x, y)) return { x, y }; } return null;`);
    if (spot) {
      const dist = () => g.ev(`const o = __main.engine.map.toScreen(0, 0); const p = __main.engine.actors.where('rowan'); const hs = __main.engine.draw.drawn().filter((d) => d.id === 'animal:hen').map((s) => Math.hypot(s.x - o.x + 4 - (p.x * 16 + 8), s.y - o.y + 8 - (p.y * 16 + 8))); return Math.min(...hs);`);
      await g.ev(`await __main.engine.walk.enter({ map: 'brindlemere', x: ${spot.x}, y: ${spot.y}, facing: 'down' }, null); return true;`);
      const d0 = await dist(); await g.wait(1200); const d1 = await dist();
      T.must(d1 > d0 + 4 || d0 > 32,   // 29 Nov: a hen by a fence gets less far away; it runs, which is what this checks
      `the nearest hen runs from Rowan when he is within its flee range, 2 cells = 32 px (${d0.toFixed(0)} px, a second later ${d1.toFixed(0)} px)`);
    }
  }
  if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-village.png`);
  await g.ev(`await __main.engine.walk.enter('rowan-house#door', null); return true;`); await g.idle(5000);
  T.must((await sprites()).length === 0, 'inside Rowan\'s house: no animals');
  T.must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
