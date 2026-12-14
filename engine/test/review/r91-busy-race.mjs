// Review 91 (found 14 Dec while measuring for engine audit F2; a fix to B1, ffdc400; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix
// all"): the walk stayed busy for good. B1 made walk.enter give back the busy it found instead of clearing it; when enter started
// during a step that was not its caller (the probe moving Rowan somewhere, a fight or a fall that ends in travel while a step runs)
// and the step ended first, enter gave back "busy" with no one left to clear it: every key was dropped from then on. The walk now
// counts who holds it busy. The real game. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r91-busy-race');
const g = await openReal();
try {
  await g.ev(`__main.engine.walk.encounters(false); return 1;`);
  // a step starts (its press holds the walk), then a travel starts outside it, and the step ends first
  const r = await g.ev(`const e = __main.engine, w = e.walk;
    const here = e.map.current().id;
    const step = e.input.top().press('right');
    await new Promise((res) => setTimeout(res, 20));
    const busyDuring = w.busy();
    const travel = w.enter('brindlemere#well', here);
    await step; await travel;
    await new Promise((res) => setTimeout(res, 300));
    return {busyDuring, after: w.busy(), idle: __game.idle, mode: __game.mode};`);
  T.must(r.busyDuring === true, `the step holds the walk busy (${JSON.stringify(r)})`);
  T.must(r.after === false && r.mode === 'walk', `once both end the walk is not busy (${JSON.stringify(r)})`);
  // and B1 still holds: a press whose script travels stays busy until its end (r64 checks it frame by frame)
  const at0 = await g.ev(`const p = __main.engine.actors.where(__main.engine.content.cast.hero.id); return p.x + ',' + p.y;`);
  let at1 = at0;
  for (const k of ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp']) {
    if (at1 !== at0) break;
    await g.press(k); await g.wait(600);
    at1 = await g.ev(`const p = __main.engine.actors.where(__main.engine.content.cast.hero.id); return p.x + ',' + p.y;`);
  }
  T.must(at0 !== at1, `and Rowan walks again (${at0} -> ${at1})`);
} finally { await g.close(); }
T.end();
