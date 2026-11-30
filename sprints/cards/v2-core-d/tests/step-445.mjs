// step 445 (core/hero.js): node plans/v2-core-d/tests/step-445.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-445: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-445: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-d/assets/' + name), 'utf8'));
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const G = asset('hero-golden.json'), rules = asset('srd-rules.json');
const heroAt = (level, worn) => ({level, xp: 0, hp: 1, cls: G.hero.cls, stats: {...G.hero.stats}, worn: {...worn}});
const tag = (r) => `level ${r.level} wearing ${JSON.stringify(r.worn)}`;

const H = await load('core/hero.js');
const items = {...G.items, plate: {id: 'plate', name: 'Plate', kind: 'armor', category: 'heavy', ac: {base: 18, dex_bonus: false}},
  'chain-shirt-1': {id: 'chain-shirt-1', name: 'Chain Shirt +1', kind: 'armor', base: 'chain-shirt', effect: {ac_bonus: 1}},
  robe: {id: 'robe', name: 'Robe', kind: 'armor', category: 'cloth', ac: {base: 10, dex_bonus: true}}};
const sheets = {}; for (let i = 0; i < 8; i++) sheets['rowan-' + i] = 'assets/people/rowan-' + i + '.png';
const cast = {hero: {id: 'rowan', name: 'Rowan', sheets, outfits: {armor: {none: 0, light: 1, medium: 2, heavy: 3}, shield: 4}}};
const want = [[{}, 'rowan-0'], [{weapon: 'rapier'}, 'rowan-0'], [{armor: 'leather-armor'}, 'rowan-1'], [{armor: 'chain-shirt'}, 'rowan-2'],
  [{armor: 'plate'}, 'rowan-3'], [{shield: 'shield'}, 'rowan-4'], [{armor: 'leather-armor', shield: 'shield'}, 'rowan-5'],
  [{armor: 'chain-shirt-1', shield: 'shield'}, 'rowan-6'], [{armor: 'plate', shield: 'shield', weapon: 'rapier'}, 'rowan-7']];
for (const [worn, key] of want) { const got = H.outfit(heroAt(1, worn), items, cast); must(got === key, `outfit wearing ${JSON.stringify(worn)} must be ${key} (got ${got})`); }
must(throws(() => H.outfit(heroAt(1, {armor: 'robe'}), items, cast), /unknown armour weight.*cloth/), 'a category not in outfits.armor throws');
const few = {hero: {...cast.hero, sheets: {'rowan-0': 'x.png'}}};
must(throws(() => H.outfit(heroAt(1, {armor: 'leather-armor'}), items, few), /no sheet.*rowan-1/), 'a key missing from cast.hero.sheets throws "no sheet"');
must(H.outfit(heroAt(1, {armor: 'leather-armor'}), items, {hero: {id: 'rowan', outfits: cast.hero.outfits}}) === 'rowan-1', 'with no sheets list, the key is still made');
must(typeof H.grantXp === 'function' && typeof H.healHero === 'function' && typeof H.whatIf === 'function', 'earlier exports stay');
} catch (e) { failed++; console.log(`FAIL step-445: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/hero.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-445: core/hero.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-445' : 'PASS step-445'); process.exit(failed ? 1 : 0);
