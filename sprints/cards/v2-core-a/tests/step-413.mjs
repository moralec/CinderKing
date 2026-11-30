// step 413 (core/bag.js): node plans/v2-core-a/tests/step-413.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-413: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-413: ${msg}`); } };
try {
const B = await load('core/bag.js');
const s = {bag: {}, gold: 10, hero: {worn: {weapon: 'rapier'}}};
must(B.count(s, 'potion') === 0 && !B.has(s, 'potion'), 'empty bag');
B.add(s, 'potion'); B.add(s, 'potion', 2); must(B.count(s, 'potion') === 3 && B.has(s, 'potion'), 'add');
must(B.has(s, 'rapier') && B.count(s, 'rapier') === 0, 'a worn thing: has, but not counted in the bag');
must(B.remove(s, 'potion', 5) === false && B.count(s, 'potion') === 3, 'remove more than there are: false, no change');
must(B.remove(s, 'potion', 3) === true && B.count(s, 'potion') === 0 && !('potion' in s.bag), 'remove to 0 deletes the key');
must(B.addGold(s, -11) === false && s.gold === 10, 'gold never below 0');
must(B.addGold(s, -10) === true && s.gold === 0 && B.addGold(s, 7) && s.gold === 7, 'addGold');
} catch (e) { failed++; console.log(`FAIL step-413: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/bag.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-413: core/bag.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-413' : 'PASS step-413'); process.exit(failed ? 1 : 0);
