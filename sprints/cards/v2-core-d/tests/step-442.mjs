// step 442 (core/hero.js): node plans/v2-core-d/tests/step-442.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-442: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-442: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-d/assets/' + name), 'utf8'));
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const G = asset('hero-golden.json'), rules = asset('srd-rules.json');
const heroAt = (level, worn) => ({level, xp: 0, hp: 1, cls: G.hero.cls, stats: {...G.hero.stats}, worn: {...worn}});
const tag = (r) => `level ${r.level} wearing ${JSON.stringify(r.worn)}`;

const H = await load('core/hero.js');
for (const r of G.rows) { const d = H.derive(heroAt(r.level, r.worn), G.items, rules);
  must(d.attack === r.attack, `attack at ${tag(r)} must be ${r.attack} (got ${d.attack})`);
  must(d.damage === r.damage, `damage at ${tag(r)} must be ${JSON.stringify(r.damage)} (got ${JSON.stringify(d.damage)})`);
  must(d.ac === r.ac && d.maxHp === r.maxHp, `ac and maxHp at ${tag(r)} still right (parts 1 and 2 kept)`); }
const items = {...G.items, longbow: {id: 'longbow', name: 'Longbow', kind: 'weapon', category: 'martial ranged', damage: '1d8', properties: ['two-handed']},
  club: {id: 'club', name: 'Club', kind: 'weapon', category: 'simple melee', damage: '1d4', properties: ['light']},
  'rapier-1': {id: 'rapier-1', name: 'Rapier +1', kind: 'weapon', base: 'rapier', effect: {attack_bonus: 1, damage_bonus: 1}},
  'gloves-of-grace': {id: 'gloves-of-grace', name: 'Gloves of Grace', kind: 'magic', slot: 'hands', effect: {set_ability: {dex: 20}}}};
const nimble = (worn) => ({level: 1, xp: 0, hp: 1, cls: 'Ranger', stats: {str: 8, dex: 18, con: 12, int: 10, wis: 10, cha: 10}, worn});
let d = H.derive(nimble({weapon: 'rapier'}), items, rules); must(d.attack === 6 && d.damage === '1d8+4', `finesse uses the better of STR and DEX (want +6, 1d8+4; got ${d.attack}, ${d.damage})`);
d = H.derive(nimble({weapon: 'longbow'}), items, rules); must(d.attack === 6 && d.damage === '1d8+4', `a ranged weapon uses DEX (got ${d.attack}, ${d.damage})`);
d = H.derive(nimble({weapon: 'club'}), items, rules); must(d.attack === 1 && d.damage === '1d4-1', `a plain melee weapon uses STR (want +1, 1d4-1; got ${d.attack}, ${d.damage})`);
d = H.derive(nimble({}), items, rules); must(d.attack === 1 && d.damage === '1', `a bare hand uses STR, and damage is at least '1' (got ${d.attack}, ${JSON.stringify(d.damage)})`);
d = H.derive({...nimble({weapon: 'club'}), stats: {str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10}}, items, rules); must(d.damage === '1d4', `a total of 0 is written with no bonus (got ${d.damage})`);
d = H.derive(heroAt(1, {weapon: 'rapier-1'}), items, rules); must(d.attack === 6 && d.damage === '1d8+4', `magic attack_bonus and damage_bonus add (got ${d.attack}, ${d.damage})`);
d = H.derive(heroAt(1, {weapon: 'rapier', hands: 'gloves-of-grace'}), items, rules); must(d.attack === 7 && d.damage === '1d8+5', `set_ability raises DEX for attack and damage (got ${d.attack}, ${d.damage})`);
} catch (e) { failed++; console.log(`FAIL step-442: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/hero.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-442: core/hero.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-442' : 'PASS step-442'); process.exit(failed ? 1 : 0);
