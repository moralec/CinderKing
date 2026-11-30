// step 414 (core/bag.js): node plans/v2-core-a/tests/step-414.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-414: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-414: ${msg}`); } };
try {
const B = await load('core/bag.js');
const items = {rapier: {slot: 'weapon', name: 'Rapier', kind: 'weapon'}, dagger: {slot: 'weapon', name: 'Dagger', kind: 'weapon'},
  potion: {name: 'Potion of Healing', kind: 'potion'}, shield: {slot: 'shield', name: 'Shield', kind: 'shield'}};
const s = {bag: {rapier: 1, dagger: 1, potion: 2}, gold: 0, hero: {worn: {}}};
must(B.armed(s) === false, 'not armed');
let r = B.wear(s, 'rapier', items.rapier); must(r.slot === 'weapon' && r.was === null && s.hero.worn.weapon === 'rapier' && B.count(s, 'rapier') === 0, 'wear from the bag');
must(B.armed(s) === true, 'armed with a weapon worn');
r = B.wear(s, 'dagger', items.dagger); must(r.was === 'rapier' && B.count(s, 'rapier') === 1 && s.hero.worn.weapon === 'dagger', 'wearing a second weapon returns the first to the bag');
let threw = false; try { B.wear(s, 'potion', items.potion); } catch (e) { threw = /cannot wear/.test(e.message); } must(threw, 'wear with no slot throws');
must(B.takeOff(s, 'weapon') === 'dagger' && B.count(s, 'dagger') === 1 && !B.armed(s), 'takeOff');
must(B.takeOff(s, 'shield') === null, 'takeOff of an empty slot is null');
B.wear(s, 'rapier', items.rapier);
const rows = B.rows(s, items);
must(rows[0].id === 'rapier' && rows[0].worn === true && rows[0].count === 1, 'worn first');
must(JSON.stringify(rows.slice(1).map(x => x.name)) === JSON.stringify(['Dagger', 'Potion of Healing']), 'then the bag by name');
must(rows[2].count === 2 && rows[2].kind === 'potion', 'counts and kinds');
} catch (e) { failed++; console.log(`FAIL step-414: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/bag.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-414: core/bag.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-414' : 'PASS step-414'); process.exit(failed ? 1 : 0);
