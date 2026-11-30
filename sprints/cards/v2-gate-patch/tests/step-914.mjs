// step 914 (systems/walk.js: the map shows its patches): node plans/v2-gate-patch/tests/step-914.mjs (build folder)
// The east gate open (the author, 30 Nov, approved): walk's refresh shows the patches of the map whose `when` holds, so the gate is
// drawn open the moment the road opens (the same condition as the gate's own `until`) and stays so on the next visit.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-914: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-914: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const IMG = 'plans/v2-gate-patch/assets/gate-open.png';
try {
  const until = await g.ev(`const gt = (__main.engine.content.pack.gates || []).find((x) => x.map === 'brindlemere' && x.block === 'east-gate'); return gt && gt.until`);
  must(typeof until === 'string', `set-up: the east gate has an until (got ${until})`);
  await g.ev(`const e = __main.engine; e.content.pack.patches = (e.content.pack.patches || []).filter((p) => p.id !== 'east-gate-open');
    e.content.pack.patches.push({map: 'brindlemere', id: 'east-gate-open', image: '${IMG}', at: [910, 158], when: ${JSON.stringify(until)}});
    e.walk.encounters(false); await e.walk.enter({map: 'brindlemere', x: 57, y: 11, facing: 'up'}, null); return 1`);
  const pic = () => g.ev(`return __main.engine.draw.drawn().find((d) => d.kind === 'image' && d.id === 'patch:brindlemere:east-gate-open') || null`);
  must(!(await pic()), 'before the road opens the gate is drawn closed (no patch)');
  // the road opens: the crypt quest at stage 1
  await g.ev(`window.__game.actions.setQuest('the-restless-crypt', 1); return 1`);
  await g.wait(200);
  must(!!(await pic()), 'once the road is open (the-restless-crypt at stage 1) the open gate is drawn');
  // the next visit: still open
  await g.ev(`await __main.engine.walk.enter({map: 'chapel', x: 6, y: 9, facing: 'up'}, null); await __main.engine.walk.enter({map: 'brindlemere', x: 57, y: 11, facing: 'up'}, null); return 1`);
  must(!!(await pic()), 'and on the next visit to the village it is still open');
} catch (x) { failed++; console.log(`FAIL step-914: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-914' : 'PASS step-914'); process.exit(failed ? 1 : 0);
