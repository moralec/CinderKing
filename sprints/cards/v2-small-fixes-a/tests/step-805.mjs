// step 805 (systems/actors.js: a step may take a given time): node plans/v2-small-fixes-a/tests/step-805.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-805: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-805: ${msg}`); } };
try {
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/actors.js'), 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/actors.js: named exports only, no Phaser, window or document');
const {F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-small-fixes-a/tests/engine.mjs')).href);
const {createActors} = await load('systems/actors.js');
const {makeClock} = await load('core/clock.js');
const config = await load('config.js');
const content = F.loadGame(process.cwd());
async function setup() {
  const hc = F.handClock(makeClock); const looked = [];
  const e = {config: {TILE: 16, WALK_MS: config.WALK_MS}, content, clock: hc.clock, screen: F.fakeScreen(process.cwd()), draw: F.fakeDraw(),
    map: {toScreen: (x, y) => ({x, y}), lookAt: (x, y) => looked.push([x, y]), solid: () => false}};
  const a = createActors(e); await a.put('rowan', 5, 5, 'down'); await a.put('orwyn', 9, 5, 'down');
  return {a, hc, e, looked};
}
must(config.WALK_MS === 180, `config.WALK_MS is 180 (got ${config.WALK_MS})`);
// 1. no time given: one step takes config.WALK_MS, as before
{
  const {a, hc} = await setup();
  const r = await hc.run(a.step('rowan', 'right'), 10);
  must(r.done && !r.error && r.ms >= 180 && r.ms <= 190, `step('rowan', 'right') takes WALK_MS (180 ms; got ${r.ms}${r.error ? ', ' + r.error.message : ''})`);
  must(JSON.stringify(a.where('rowan')) === JSON.stringify({x: 6, y: 5, facing: 'right'}), `Rowan is on 6,5 facing right (got ${JSON.stringify(a.where('rowan'))})`);
}
// 2. a time given: the step takes that long (running: half of WALK_MS)
{
  const {a, hc, looked} = await setup();
  const r = await hc.run(a.step('rowan', 'right', 90), 10);
  must(r.done && !r.error && r.ms >= 90 && r.ms <= 100, `step('rowan', 'right', 90) takes 90 ms (got ${r.ms}${r.error ? ', ' + r.error.message : ''})`);
  must(JSON.stringify(a.where('rowan')) === JSON.stringify({x: 6, y: 5, facing: 'right'}), `after the quick step Rowan is on 6,5 (got ${JSON.stringify(a.where('rowan'))})`);
  const last = looked[looked.length - 1];
  must(last && last[0] === 6 * 16 + 8 && last[1] === 5 * 16 + 8, `the camera ends on his new cell's centre (got ${JSON.stringify(last)})`);
  const half = await (async () => { const p = a.step('rowan', 'down', 90); await hc.advance(45); const at = looked[looked.length - 1]; await hc.run(p, 10); return at; })();
  must(half && half[1] > 5 * 16 + 8 && half[1] < 6 * 16 + 8, `half way through a 90 ms step (45 ms) he is drawn between the two cells (camera y ${half && half[1]})`);
  const r2 = await hc.run(a.step('orwyn', 'left', 60), 10);
  must(r2.done && r2.ms >= 60 && r2.ms <= 70, `another person's step takes the time given too (60 ms; got ${r2.ms})`);
}
// 3. null or undefined: WALK_MS; a bad time throws
{
  const {a, hc} = await setup();
  const r = await hc.run(a.step('rowan', 'up', null), 10);
  must(r.done && r.ms >= 180 && r.ms <= 190, `step(..., null) takes WALK_MS (got ${r.ms})`);
  for (const bad of [0, -5, 'fast', NaN]) {
    let msg = null; try { const rb = await hc.run(a.step('rowan', 'up', bad), 10, 400); msg = rb.error ? rb.error.message : null; } catch (x) { msg = x.message; }
    must(msg && msg.includes('step time'), `step(..., ${JSON.stringify(bad)}) throws an Error naming "step time" (got ${msg})`);
  }
  let msg = null; try { await a.step('nobody', 'up'); } catch (x) { msg = x.message; }
  must(msg && /nobody is not on the map/.test(msg), 'a person not on the map still throws');
}
} catch (e) { failed++; console.log(`FAIL step-805: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-805' : 'PASS step-805'); process.exit(failed ? 1 : 0);
