// step 441 (core/hero.js): node plans/v2-core-d/tests/step-441.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-441: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-441: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-d/assets/' + name), 'utf8'));
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const G = asset('hero-golden.json'), rules = asset('srd-rules.json');
const heroAt = (level, worn) => ({level, xp: 0, hp: 1, cls: G.hero.cls, stats: {...G.hero.stats}, worn: {...worn}});
const tag = (r) => `level ${r.level} wearing ${JSON.stringify(r.worn)}`;

const H = await load('core/hero.js');
for (const r of G.rows) { const d = H.derive(heroAt(r.level, r.worn), G.items, rules);
  must(d.ac === r.ac, `ac at ${tag(r)} must be ${r.ac} (got ${d.ac})`); }
const items = {...G.items, 'ring-of-protection': {id: 'ring-of-protection', name: 'Ring of Protection', kind: 'magic', slot: 'ring', effect: {ac_bonus: 1}},
  'chain-shirt-1': {id: 'chain-shirt-1', name: 'Chain Shirt +1', kind: 'armor', base: 'chain-shirt', effect: {ac_bonus: 1}},
  'gloves-of-grace': {id: 'gloves-of-grace', name: 'Gloves of Grace', kind: 'magic', slot: 'hands', effect: {set_ability: {dex: 18}}},
  'heavy-plate': {id: 'heavy-plate', name: 'Plate', kind: 'armor', category: 'heavy', ac: {base: 18, dex_bonus: false}}};
must(H.derive(heroAt(1, {ring: 'ring-of-protection'}), items, rules).ac === 13, "a worn item's effect.ac_bonus adds to AC (12 + 1)");
must(H.derive(heroAt(1, {armor: 'chain-shirt-1', shield: 'shield'}), items, rules).ac === 18, 'an item with base takes the base ac (13 + 2 + 2 shield + 1 magic)');
must(H.derive(heroAt(1, {hands: 'gloves-of-grace'}), items, rules).ac === 14, 'set_ability raises DEX for AC (10 + 4)');
must(H.derive(heroAt(1, {armor: 'heavy-plate'}), items, rules).ac === 18, 'heavy armour: no DEX');
must(H.derive(heroAt(1, {hands: 'gloves-of-grace'}), items, rules).maxHp === 12, 'derive still gives maxHp (part 1 kept)');
must(throws(() => H.derive(heroAt(1, {armor: 'cardboard'}), items, rules), /unknown item.*cardboard/), 'an unknown worn id throws "unknown item"');
} catch (e) { failed++; console.log(`FAIL step-441: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/hero.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-441: core/hero.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-441' : 'PASS step-441'); process.exit(failed ? 1 : 0);
