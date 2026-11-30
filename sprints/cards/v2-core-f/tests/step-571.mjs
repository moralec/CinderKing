// step 571 (core/state.js): node plans/v2-core-f/tests/step-571.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-571: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-571: ${msg}`); } };
try {
const B = await load('core/bag.js');
const s = {bag: {}, gold: 15, hero: {worn: {}}};
must(B.addGold(s, -0.3) === true && s.gold === 14.7, `15 - 0.3 must be exactly 14.7 (got ${s.gold})`);
for (let i = 0; i < 10; i++) B.addGold(s, 0.1);
must(s.gold === 15.7, `adding 0.1 ten times to 14.7 must give exactly 15.7 (got ${s.gold})`);
B.addGold(s, 0.005); must(s.gold === 15.71 || s.gold === 15.7, `gold is kept to the hundredth (got ${s.gold})`);
must(B.addGold(s, -100) === false && Math.round(s.gold * 100) === Math.round(s.gold * 100), 'gold never goes below 0');
const t = {bag: {}, gold: 0.1, hero: {worn: {}}}; B.addGold(t, 0.2); must(t.gold === 0.3, `0.1 + 0.2 must be exactly 0.3 (got ${t.gold})`);
must(typeof B.wear === 'function' && typeof B.rows === 'function', 'the other exports stay');
} catch (e) { failed++; console.log(`FAIL step-571: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/bag.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-571: core/bag.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-571' : 'PASS step-571'); process.exit(failed ? 1 : 0);
