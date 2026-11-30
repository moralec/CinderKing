// step 417 (core/cond.js): node plans/v2-core-b/tests/step-417.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-417: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-417: ${msg}`); } };
try {
const C = await load('core/cond.js');
const V = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-b/assets/cond-vectors.json'), 'utf8'));
for (const c of V.cases) { const st = V.states[c.state]; let got;
  try { got = C.cond(c.when === null ? undefined : c.when, st, V.quests); } catch (e) { got = 'threw: ' + e.message; }
  must(got === c.want, `cond(${JSON.stringify(c.when)}) on the ${c.state} state must be ${c.want} (got ${got})`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/cond.js'), 'utf8');
must(/from\s+['"]\.\/bag\.js['"]/.test(src), "cond.js must import has and armed from './bag.js'");
} catch (e) { failed++; console.log(`FAIL step-417: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/cond.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-417: core/cond.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-417' : 'PASS step-417'); process.exit(failed ? 1 : 0);
