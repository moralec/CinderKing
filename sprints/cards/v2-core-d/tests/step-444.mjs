// step 444 (core/hero.js): node plans/v2-core-d/tests/step-444.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-444: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-444: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-d/assets/' + name), 'utf8'));
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const G = asset('hero-golden.json'), rules = asset('srd-rules.json');
const heroAt = (level, worn) => ({level, xp: 0, hp: 1, cls: G.hero.cls, stats: {...G.hero.stats}, worn: {...worn}});
const tag = (r) => `level ${r.level} wearing ${JSON.stringify(r.worn)}`;

const H = await load('core/hero.js');
const h = heroAt(1, {}); h.hp = 5;
must(H.grantXp(h, 100, rules) === 0 && h.xp === 100 && h.level === 1 && h.hp === 5, 'grantXp below the next level: no level, hp unchanged');
must(H.grantXp(h, 200, rules) === 1 && h.xp === 300 && h.level === 2 && h.hp === 20, `exactly 300 XP: level 2 and hp to the new maximum 20 (got level ${h.level}, hp ${h.hp})`);
must(H.grantXp(h, 2400, rules) === 2 && h.level === 4 && h.hp === 36, `a big reward skips levels: 2700 XP is level 4, hp 36 (got level ${h.level}, hp ${h.hp})`);
must(H.grantXp(h, 0, rules) === 0 && h.level === 4, 'grantXp 0 changes nothing');
must(throws(() => H.grantXp(h, -5, rules), /bad xp/), 'negative XP throws "bad xp"');
const top = heroAt(20, {}); top.xp = 355000; must(H.grantXp(top, 99999, rules) === 0 && top.level === 20, 'no level past the end of level_xp');
const k = heroAt(1, {}); k.hp = 3;
must(H.healHero(k, 4, 12) === 4 && k.hp === 7, 'heal 4 from 3: 7, restored 4');
must(H.healHero(k, 10, 12) === 5 && k.hp === 12, 'never above the maximum: restored 5');
must(H.healHero(k, 'full', 12) === 0 && k.hp === 12, 'already full: restored 0');
k.hp = 1; must(H.healHero(k, 'full', 12) === 11 && k.hp === 12, "'full' restores to the maximum");
// since V2PN (play notes 9 Dec #2, the apple took Rowan to 3 HP): a null hp is full, so a heal on it heals 0
const fresh = heroAt(1, {}); fresh.hp = null; must(H.healHero(fresh, 'full', 12) === 0 && fresh.hp === 12, 'a null hp counts as full');
must(throws(() => H.healHero(k, 'lots', 12), /bad heal/) && throws(() => H.healHero(k, 0, 12), /bad heal/), 'a heal that is not full or a number above 0 throws "bad heal"');
must(typeof H.whatIf === 'function' && typeof H.derive === 'function' && typeof H.mod === 'function', 'earlier exports stay');
} catch (e) { failed++; console.log(`FAIL step-444: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/hero.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-444: core/hero.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-444' : 'PASS step-444'); process.exit(failed ? 1 : 0);
