// r49: the gold arrow over what A would use (author 28 Nov, mockup B; card V2HA). Real game from New game: Rowan stands facing the
// well (a thing), Old Hollis (a person) and the Kettle's counter (inside, a counter cell): the arrow's rects are drawn on the hud layer
// above the faced cell; facing empty grass, or with the talk box open, it is gone. Run from game-v2/: node test/review/r49-hint-arrow-real.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r49-hint-arrow-real');
const dog = setTimeout(() => { console.log('FAIL review-r49-hint-arrow-real: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const arrow = () => g.ev(`const L = __main.engine.content.layouts.hint; const ink = parseInt(L.ink.slice(1), 16);
  const r = __main.engine.draw.drawn().filter((d) => d.layer === L.layer && d.kind === 'rect' && d.h === 1);
  if (!r.length) return null; const top = Math.min(...r.map((d) => d.y)); const row0 = r.filter((d) => d.y === top && d.w === 11);
  return row0.length ? { x: row0[0].x + 5, y: top, n: r.length } : null;`);
const at = async (x, y, facing, map = 'brindlemere') => { await g.ev(`await __main.engine.walk.enter({ map: '${map}', x: ${x}, y: ${y}, facing: '${facing}' }, null); return true;`); await g.idle(5000); await g.wait(120); };
const cellScreen = (tx, ty, dy) => g.ev(`const s = __main.engine.map.toScreen(${tx} * 16 + 8, ${ty} * 16 + (${dy})); return s;`);
try {
  // the well: thing at 37,26, faced from 37,27 up
  await at(37, 27, 'up');
  let a = await arrow(); const L = await g.ev('return __main.engine.content.layouts.hint;');
  let want = await cellScreen(37, 26, L.thing_dy);
  T.must(a && a.x === want.x && (a.y === want.y || a.y === want.y + L.bob), `facing the well: the arrow over it at ${JSON.stringify(want)} (got ${JSON.stringify(a)})`);
  if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-well.png`);
  // empty grass
  await at(40, 30, 'down');
  T.must(!(await arrow()), `facing empty grass: no arrow (got ${JSON.stringify(await arrow())})`);
  // A on the well: the talk box opens, the arrow goes
  await at(37, 27, 'up'); await g.press('Space'); await g.wait(400);
  T.must(!(await arrow()), 'with the words of the well open: no arrow');
  for (let i = 0; i < 8 && (await g.ev('return !!window.__game.dialogueOpen;')); i++) { await g.press('Space'); await g.wait(200); }
  await g.idle(4000); await g.wait(120);
  T.must(!!(await arrow()), 'the box closed: the arrow is back');
  // a person: Old Hollis (where the pack places him now)
  const h = await g.ev(`const a = __main.engine.actors; for (let y = 0; y < 44; y++) for (let x = 0; x < 64; x++) { const o = a.at(x, y); if (o && o.kind === 'person' && o.id !== 'rowan') return { x, y, id: o.id }; } return null;`);
  T.must(!!h, `someone stands on the village map (got ${JSON.stringify(h)})`);
  if (h) {
    const free = await g.ev(`const m = __main.engine.map; for (const [dx, dy, f] of [[0, 1, 'up'], [1, 0, 'left'], [-1, 0, 'right'], [0, -1, 'down']]) { const x = ${h.x} + dx, y = ${h.y} + dy; if (!m.solid(x, y) && !__main.engine.actors.at(x, y)) return { x, y, f }; } return null;`);
    if (free) {
      await at(free.x, free.y, free.f);
      a = await arrow(); want = await cellScreen(h.x, h.y, 16 + L.person_dy);
      T.must(a && a.x === want.x && (a.y === want.y || a.y === want.y + L.bob), `facing ${h.id}: the arrow above the head at ${JSON.stringify(want)} (got ${JSON.stringify(a)})`);
      if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-person.png`);
    }
  }
  T.must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
