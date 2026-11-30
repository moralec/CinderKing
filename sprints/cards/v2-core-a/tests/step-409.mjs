// step 409 (core/rng.js): node plans/v2-core-a/tests/step-409.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-409: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-409: ${msg}`); } };
try {
const {makeRng} = await load('core/rng.js');
const a = makeRng(42), b = makeRng(42), A = [], B = [];
for (let i = 0; i < 20; i++) { A.push(a.next()); B.push(b.next()); }
must(JSON.stringify(A) === JSON.stringify(B), 'the same seed must give the same sequence');
must(A.every(x => x >= 0 && x < 1), 'next() must be in [0, 1)');
must(new Set(A).size > 15, 'next() must vary');
const r = makeRng(7); for (let i = 0; i < 200; i++) { const v = r.int(6); must(Number.isInteger(v) && v >= 0 && v < 6, `int(6) gave ${v}`); }
must(makeRng(1).roll('1d1') === 1, "roll('1d1') must be 1");
for (let i = 0; i < 100; i++) { const v = r.roll('2d4+2'); must(v >= 4 && v <= 10, `roll('2d4+2') gave ${v}`); }
for (let i = 0; i < 50; i++) { const v = r.roll('1d6-1'); must(v >= 0 && v <= 5, `roll('1d6-1') gave ${v}`); }
let threw = false; try { r.roll('two dice'); } catch (e) { threw = /bad dice/.test(e.message); } must(threw, "roll('two dice') must throw Error('bad dice: ...')");
must(r.chance(1) === true && r.chance(0) === false, 'chance(1) is true, chance(0) false');
const c = makeRng(99); c.next(); c.next(); const d = makeRng(c.seed());
must(c.next() === d.next(), 'makeRng(r.seed()) must continue the same sequence');
} catch (e) { failed++; console.log(`FAIL step-409: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/rng.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-409: core/rng.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-409' : 'PASS step-409'); process.exit(failed ? 1 : 0);
