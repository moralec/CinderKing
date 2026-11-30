// step 424 (core/rng.js): node plans/v2-core-c/tests/step-424.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-424: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-424: ${msg}`); } };
try {
const {makeRng} = await load('core/rng.js');
const a = makeRng(42), b = makeRng(42), A = [], B = [];
for (let i = 0; i < 20; i++) { A.push(a.next()); B.push(b.next()); }
must(JSON.stringify(A) === JSON.stringify(B), 'the same seed must give the same sequence');
must(A.every(x => x >= 0 && x < 1), 'next() must be in [0, 1)');
// Mulberry32 with seed 1: the first three numbers
const m = makeRng(1), first = [m.next(), m.next(), m.next()].map(x => x.toFixed(9));
must(JSON.stringify(first) === JSON.stringify(['0.627073941', '0.002735721', '0.527447040']), `makeRng(1) must give Mulberry32's numbers 0.627073941, 0.002735721, 0.527447040 (got ${first})`);
for (const seed of [7, 42, 2026]) { const r = makeRng(seed), c = Array(20).fill(0);
  for (let i = 0; i < 20000; i++) c[r.int(20)]++;
  must(c.every(k => k > 800 && k < 1200), `int(20) over 20000 draws (seed ${seed}) must give each of 0..19 about 1000 times (got ${c})`); }
const r = makeRng(5); let sum = 0; for (let i = 0; i < 20000; i++) sum += r.next();
must(Math.abs(sum / 20000 - 0.5) < 0.02, `next() must average about 0.5 (got ${(sum / 20000).toFixed(3)})`);
for (let i = 0; i < 100; i++) { const v = r.roll('2d4+2'); must(v >= 4 && v <= 10, `roll('2d4+2') gave ${v}`); }
let threw = false; try { r.roll('two dice'); } catch (e) { threw = /bad dice/.test(e.message); } must(threw, "roll('two dice') must throw Error('bad dice: ...')");
must(r.chance(1) === true && r.chance(0) === false, 'chance(1) is true, chance(0) false');
const c = makeRng(99); c.next(); c.next(); const d = makeRng(c.seed());
must(c.next() === d.next(), 'makeRng(r.seed()) must continue the same sequence');
} catch (e) { failed++; console.log(`FAIL step-424: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/rng.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-424: core/rng.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-424' : 'PASS step-424'); process.exit(failed ? 1 : 0);
