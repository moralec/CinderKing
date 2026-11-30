// step 443 (core/hero.js): node plans/v2-core-d/tests/step-443.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-443: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-443: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-d/assets/' + name), 'utf8'));
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const G = asset('hero-golden.json'), rules = asset('srd-rules.json');
const heroAt = (level, worn) => ({level, xp: 0, hp: 1, cls: G.hero.cls, stats: {...G.hero.stats}, worn: {...worn}});
const tag = (r) => `level ${r.level} wearing ${JSON.stringify(r.worn)}`;

const H = await load('core/hero.js');
const items = {...G.items, potion: {id: 'potion', name: 'Potion of Healing', kind: 'potion'},
  'ring-of-protection': {id: 'ring-of-protection', name: 'Ring of Protection', kind: 'magic', slot: 'ring', effect: {ac_bonus: 1}}};
const bare = heroAt(1, {});
let w = H.whatIf(bare, 'rapier', items, rules);
must(w.ac === 0 && w.attack === 0 && w.damage === 3.5, `rapier for a bare hand: {ac: 0, attack: 0, damage: 3.5} (got ${JSON.stringify(w)})`);
must(JSON.stringify(bare.worn) === '{}', 'whatIf leaves the hero as it was');
const dressed = heroAt(1, {weapon: 'rapier', armor: 'leather-armor'});
w = H.whatIf(dressed, 'chain-shirt', items, rules); must(w.ac === 2 && w.attack === 0 && w.damage === 0, `chain shirt over leather: ac +2 (got ${JSON.stringify(w)})`);
must(dressed.worn.armor === 'leather-armor', 'the leather armour is still worn after whatIf');
w = H.whatIf(dressed, 'shield', items, rules); must(w.ac === 2, `a shield: ac +2 (got ${JSON.stringify(w)})`);
w = H.whatIf(dressed, 'rapier', items, rules); must(w.ac === 0 && w.attack === 0 && w.damage === 0, 'the same weapon again changes nothing');
w = H.whatIf(dressed, 'ring-of-protection', items, rules); must(w.ac === 1, `an item with a slot of its own: ac +1 (got ${JSON.stringify(w)})`);
must(throws(() => H.whatIf(dressed, 'potion', items, rules), /cannot wear.*potion/), 'an item with no slot throws "cannot wear"');
must(throws(() => H.whatIf(dressed, 'nothing', items, rules), /unknown item.*nothing/), 'an unknown id throws "unknown item"');
must(H.derive(dressed, items, rules).damage === '1d8+3', 'derive still works (parts 1-3 kept)');
} catch (e) { failed++; console.log(`FAIL step-443: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/hero.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-443: core/hero.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-443' : 'PASS step-443'); process.exit(failed ? 1 : 0);
