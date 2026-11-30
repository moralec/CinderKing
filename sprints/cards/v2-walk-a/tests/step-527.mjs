// step 527 (systems/actors.js): node plans/v2-walk-a/tests/step-527.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-527: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-527: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-a/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset("../tests/fakes.mjs")).href);
const cast = JSON.parse(fs.readFileSync(asset("game/data/cast.json"), "utf8"));
// a fake map: the camera centres the point it is told (no edges), solid where the test says
const cam = {x: 0, y: 0, looks: []}, walls = new Set();
const fakeMap = {lookAt(px, py) { cam.looks.push([px, py]); cam.x = px - 160; cam.y = py - 120; }, toScreen: (px, py) => ({x: px - cam.x, y: py - cam.y}), solid: (x, y) => walls.has(x + "," + y) || x < 0 || y < 0 || x > 30 || y > 30};
const mkEngine = (extra) => Object.assign({config: {SCREEN: {W: 320, H: 240}, TILE: 16, WALK_MS: 200}, content: {cast}, screen: F.fakeScreen(asset("game")), draw: F.fakeDraw(), map: fakeMap}, extra);
const sp = (engine, key) => engine.draw.live().filter((h) => h.key === key);
const {makeClock} = await load('core/clock.js');
const A = await load('systems/actors.js');
const hc = F.handClock(makeClock), engine = mkEngine({clock: hc.clock}), actors = A.createActors(engine);
must(typeof actors.step === 'function', 'createActors(engine) returns step()');
await actors.put('rowan', 5, 6, 'down');
await actors.setPlaces([{who: 'elder-maren', x: 2, y: 3, facing: 'down', pose: null}]);
const r = sp(engine, 'sheet:rowan-0')[0];
let done = false; const t0 = hc.now();
const p = actors.step('rowan', 'right'); p.then(() => { done = true; });
must(p && typeof p.then === 'function', 'step returns a promise');
must(same(actors.where('rowan'), {x: 6, y: 6, facing: 'right'}) && same(actors.at(6, 6), {kind: 'person', id: 'rowan', solid: true}) && actors.at(5, 6) === null, 'from the start of a step, where() and at() give the cell he is walking to');
await hc.to(t0 + 60);
must(r.fr === 6, `in the first half of a step the walking frame shows (right: 6; got ${r.fr})`);
await hc.to(t0 + 100);
const mid = cam.looks[cam.looks.length - 1];
must(mid && Math.abs(mid[0] - 96) <= 1 && mid[1] === 104, `half way (100 of WALK_MS 200 by the clock) the camera follows him half way: lookAt(96, 104) (got ${JSON.stringify(mid)})`);
must(!done, 'the step is not over half way');
await hc.to(t0 + 199);
must(!done, 'the step is not over 1 ms before WALK_MS');
await hc.to(t0 + 200);
must(done, 'the step promise resolves once WALK_MS have passed by the clock');
must(same(cam.looks[cam.looks.length - 1], [104, 104]) && r.fr === 5 && r.dp === 112, `at the end he stands on the new tile: camera at its centre (104, 104), standing frame (5), depth 112 (got ${JSON.stringify(cam.looks[cam.looks.length - 1])}, frame ${r.fr}, depth ${r.dp})`);
const frames = [];
for (let i = 0; i < 2; i++) { const q = actors.step('rowan', 'down'); await hc.advance(50); frames.push(r.fr); await hc.run(q); }
must(same([...frames].sort(), [1, 2]), `walking down shows its two walking frames in turn, one per step (1 and 2; got ${JSON.stringify(frames)})`);
must(same(actors.where('rowan'), {x: 6, y: 8, facing: 'down'}), 'two steps down end two tiles down');
const m = sp(engine, 'sheet:elder-maren')[0], looks = cam.looks.length, x0 = m.x;
const tq = hc.now(), q = actors.step('elder-maren', 'left'); await hc.to(tq + 60);
must(m.fr === 4, `a person's step shows her walking frame (left: 4; got ${m.fr})`);
await hc.to(tq + 100);
must(m.x === x0 - 8, `half way her sprite has moved 8 px left (got ${m.x - x0})`);
const res = await hc.run(q);
must(res.done && !res.error && m.x === x0 - 16 && m.fr === 3 && cam.looks.length === looks, "after her step she stands one tile left; the camera only follows Rowan");
must(await rejects(actors.step('pella-thrushcombe', 'up'), /pella-thrushcombe/), 'step for someone not on the map rejects naming them');
} catch (e) { failed++; console.log(`FAIL step-527: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/actors.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-527: systems/actors.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-527' : 'PASS step-527'); process.exit(failed ? 1 : 0);
