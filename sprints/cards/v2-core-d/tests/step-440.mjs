// step 440 (core/hero.js): node plans/v2-core-d/tests/step-440.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-440: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-440: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-d/assets/' + name), 'utf8'));
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const G = asset('hero-golden.json'), rules = asset('srd-rules.json');
const heroAt = (level, worn) => ({level, xp: 0, hp: 1, cls: G.hero.cls, stats: {...G.hero.stats}, worn: {...worn}});
const tag = (r) => `level ${r.level} wearing ${JSON.stringify(r.worn)}`;

const H = await load('core/hero.js');
for (const [s, m] of [[1, -5], [8, -1], [9, -1], [10, 0], [11, 0], [15, 2], [16, 3], [20, 5]]) must(H.mod(s) === m, `mod(${s}) must be ${m} (got ${H.mod(s)})`);
for (const r of G.rows) { const d = H.derive(heroAt(r.level, r.worn), G.items, rules);
  must(d.maxHp === r.maxHp, `maxHp at ${tag(r)} must be ${r.maxHp} (got ${d.maxHp})`);
  must(d.xpNext === r.xpNext, `xpNext at ${tag(r)} must be ${r.xpNext} (got ${d.xpNext})`);
  must(d.proficiency === r.proficiency, `proficiency at ${tag(r)} must be ${r.proficiency} (got ${d.proficiency})`); }
must(H.derive(heroAt(20, {}), G.items, rules).xpNext === null, 'xpNext at level 20 must be null');
const weak = {...heroAt(3, {}), cls: 'Wizard', stats: {...G.hero.stats, con: 3}};
must(H.derive(weak, G.items, rules).maxHp === 6 - 4 + 2 * 1, 'each later level adds at least 1 HP (Wizard, CON 3, level 3: 2 + 1 + 1 = 4)');
must(throws(() => H.derive({...heroAt(1, {}), cls: 'Pirate'}, G.items, rules), /unknown class.*Pirate/), 'an unknown class throws "unknown class"');
} catch (e) { failed++; console.log(`FAIL step-440: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/hero.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-440: core/hero.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-440' : 'PASS step-440'); process.exit(failed ? 1 : 0);
