// step 463 (core/story.js): node plans/v2-core-e/tests/step-463.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-463: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-463: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const S = await load('core/story.js');
const read = (f) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-e/assets/' + f), 'utf8'));
const pack = read('prologue-pack.json'); const ST = read('prologue-states.json').states;
const st = (k) => JSON.parse(J(ST[k]));   // a fresh copy of a story state
for (const name of ["talkFor", "repliesFor", "lineFor", "thingsOn", "entryFor", "placesOn"]) must(typeof S[name] === 'function', `core/story.js must export ${name}`);
const thing = (id) => pack.things.find(t => t.id === id);
const pl = (k, m) => S.placesOn(pack, m, st(k));
let p = pl('start', 'brindlemere');
must(J(p) === J([{who: 'orwyn', spot: 'pond-bench', facing: 'down', pose: null}, {who: 'elder-maren', spot: 'maren-door', facing: 'down', pose: null}]),
  `placesOn: Orwyn and Maren on brindlemere at the start, each from their first true entry (got ${J(p)})`);
p = pl('storm', 'brindlemere');
must(J(p.map(x => x.who)) === J(['elder-maren']), `placesOn: Orwyn is hidden on the storm night (his first true entry has at: null), even though a later entry is on this map (got ${J(p)})`);
p = pl('morning', 'brindlemere');
must(p.length === 2 && J(p[0]) === J({who: 'orwyn', spot: 'pond-bench', facing: 'left', pose: 'rods'}), `placesOn: Orwyn back in the morning, with his facing and pose (got ${J(p[0])})`);
must(J(pl('start', 'fenn-store')) === J([{who: 'mabel-fenn', spot: 'counter', facing: 'down', pose: null}]), "placesOn: facing defaults to 'down' and pose to null");
must(J(pl('storm', 'brass-kettle').map(x => x.who)) === J(['pella-thrushcombe']), 'placesOn: Pella at the bar');
must(J(pl('start', 'rowan-house')) === '[]', 'placesOn: [] when nobody stands on the map');
must(typeof S.thingsOn === 'function' && S.thingsOn(pack, 'brindlemere', st('start')).length === 3, 'thingsOn still works');
} catch (e) { failed++; console.log(`FAIL step-463: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only; imports only cond.js and state.js
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/story.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-463: core/story.js must not use Phaser, window, document or a default export (engine rule D0)'); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (!['./cond.js', './state.js'].includes(m[1])) { failed++; console.log(`FAIL step-463: core/story.js may import only ./cond.js and ./state.js (found ${m[1]})`); }
if (!/from\s+['"]\.\/cond\.js['"]/.test(src)) { failed++; console.log("FAIL step-463: core/story.js must import cond from './cond.js'"); }
console.log(failed ? 'FAIL step-463' : 'PASS step-463'); process.exit(failed ? 1 : 0);
