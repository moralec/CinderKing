// step 410 (core/clock.js): node plans/v2-core-a/tests/step-410.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-410: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-410: ${msg}`); } };
try {
const {makeClock} = await load('core/clock.js');
let t = 0; const c = makeClock(() => t); let done = false;
c.after(1000).then(() => { done = true; });
for (let i = 0; i < 5; i++) { t += 100; c.tick(); await Promise.resolve(); }
must(!done, 'after(1000) must not resolve at 500 ms');
t = 999; c.tick(); await Promise.resolve(); must(!done, 'after(1000) must not resolve at 999 ms');
t = 1000; c.tick(); await new Promise(r => setTimeout(r, 0)); must(done, 'after(1000) must resolve on the first tick at 1000 ms');
must(c.now() === 1000, 'now() returns the given clock');
let order = []; t = 0; const d = makeClock(() => t);
d.after(300).then(() => order.push('b')); d.after(100).then(() => order.push('a'));
t = 500; d.tick(); await new Promise(r => setTimeout(r, 0));
must(order.join('') === 'ab', `due waits resolve in the order they are due (got ${order.join('')})`);
} catch (e) { failed++; console.log(`FAIL step-410: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/clock.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-410: core/clock.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-410' : 'PASS step-410'); process.exit(failed ? 1 : 0);
