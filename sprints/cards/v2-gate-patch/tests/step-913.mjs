// step 913 (core/story.js patchesOn, systems/map.js setPatches: map patches): node plans/v2-gate-patch/tests/step-913.mjs (build folder)
// The author, 30 Nov, on the east gate at the end of the Prologue: shown open once the road is ("This is approved": the gate hidden
// behind the stone). A patch is a small picture drawn over a map's ground at a map pixel while its `when` holds.
import fs from 'node:fs'; import path from 'node:path';
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-913: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-913: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
const IMG = 'plans/v2-gate-patch/assets/gate-open.png';
try {
  // 1. patchesOn: the map's patches whose `when` holds, in order, as {id, image, at}
  const r = await g.ev(`const S = await import('/core/story.js'); if (typeof S.patchesOn !== 'function') return 'missing';
    const pack = {quests: {}, patches: [{map: 'brindlemere', id: 'gate', image: 'a.png', at: [1, 2], when: 'p-open'},
      {map: 'brindlemere', image: 'b.png', at: [3, 4]}, {map: 'chapel', id: 'x', image: 'c.png', at: [0, 0]}]};
    const St = await import('/core/state.js');
    const st = (flags) => { const s = structuredClone(__main.engine.state); for (const f of flags) St.setFlag(s, f); return s; };
    return {off: S.patchesOn(pack, 'brindlemere', st([])), on: S.patchesOn(pack, 'brindlemere', st(['p-open'])), none: S.patchesOn({}, 'brindlemere', st([]))}`);
  must(r !== 'missing', 'core/story.js exports patchesOn');
  if (r !== 'missing') {
    must(J(r.off) === J([{id: 'b.png', image: 'b.png', at: [3, 4]}]), `a patch with no when always shows; one whose when is false does not; another map's never (got ${J(r.off)})`);
    must(J(r.on) === J([{id: 'gate', image: 'a.png', at: [1, 2]}, {id: 'b.png', image: 'b.png', at: [3, 4]}]), `when true: it shows, in the pack's order, its id or else its image as id (got ${J(r.on)})`);
    must(J(r.none) === '[]', 'a pack without patches has none');
  }
  // 2. setPatches draws on 'ground' at the map pixel, moves with the camera, takes away what is no longer listed
  await g.ev(`const e = __main.engine; e.walk.encounters(false); await e.walk.enter({map: 'brindlemere', x: 57, y: 11, facing: 'up'}, null); return 1`);
  must(await g.ev(`return typeof __main.engine.map.setPatches === 'function'`), 'engine.map.setPatches exists');
  const key = 'patch:brindlemere:gate';
  const pic = () => g.ev(`return __main.engine.draw.drawn().find((d) => d.kind === 'image' && d.id === '${key}') || null`);
  await g.ev(`await __main.engine.map.setPatches([{id: 'gate', image: '${IMG}', at: [910, 158]}]); return 1`);
  let p = await pic(), s = await g.ev(`return __main.engine.map.toScreen(910, 158)`);
  must(p && p.layer === 'ground' && p.x === s.x && p.y === s.y, `the patch is drawn on 'ground' at map pixel 910,158 (screen ${J(s)}, got ${J(p)})`);
  const order = await g.ev(`const d = __main.engine.draw.drawn().filter((x) => x.layer === 'ground'); return [d.findIndex((x) => x.id === 'map:brindlemere'), d.findIndex((x) => x.id === '${key}')]`);
  must(order[0] >= 0 && order[1] > order[0], `it is drawn after (over) the map's own picture (order ${J(order)})`);
  await g.ev(`__main.engine.map.lookAt(500, 300); return 1`);
  p = await pic(); s = await g.ev(`return __main.engine.map.toScreen(910, 158)`);
  must(p && p.x === s.x && p.y === s.y, `it moves with the camera (screen ${J(s)}, got ${p && [p.x, p.y]})`);
  await g.ev(`await __main.engine.map.setPatches([{id: 'gate', image: '${IMG}', at: [910, 158]}]); return 1`);
  must((await g.ev(`return __main.engine.draw.drawn().filter((d) => d.id === '${key}').length`)) === 1, 'the same list again draws it once, not twice');
  await g.ev(`await __main.engine.map.setPatches([]); return 1`);
  must(!(await pic()), 'an empty list takes it away');
  await g.ev(`await __main.engine.map.setPatches([{id: 'gate', image: '${IMG}', at: [910, 158]}]); await __main.engine.map.load('chapel'); return 1`);
  must(!(await pic()), 'loading another map takes the old map patches away');
} catch (x) { failed++; console.log(`FAIL step-913: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-913' : 'PASS step-913'); process.exit(failed ? 1 : 0);
