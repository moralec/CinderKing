// step 427 (core/battle-rules.js): node plans/v2-core-c/tests/step-427.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-427: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-427: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-c/assets/' + name), 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
try {
// a scripted rng: the test says what each die gives, and sees which dice were asked for
const fake = (ints = [], rolls = [], nexts = []) => { const r = {calls: []};
  r.int = (k) => { r.calls.push('int(' + k + ')'); if (!ints.length) throw new Error('the fake rng was asked for one rng.int too many'); return ints.shift(); };
  r.roll = (d) => { r.calls.push(d); if (!rolls.length) throw new Error('the fake rng was asked for one rng.roll too many (' + d + ')'); return rolls.shift(); };
  r.next = () => { r.calls.push('next'); if (!nexts.length) throw new Error('the fake rng was asked for one rng.next too many'); return nexts.shift(); };
  r.chance = () => { throw new Error('use rng.next() for running away (the page says so), not rng.chance'); };
  return r; };
const M = Object.fromEntries(asset('monsters.json').monsters.map(m => [m.id, m]));
const HERO = {hp: 12, maxHp: 12, ac: 15, attack: 5, damage: '1d8+3'};
const B = await load('core/battle-rules.js');
must(typeof B.newFight === 'function' && typeof B.act === 'function', 'parts 1 and 2 must still be there');
const rules = asset('rules.json');
for (const [id, gold] of [['rat', 1], ['giant-rat', 3], ['goblin', 5], ['orc', 10]]) { const m = M[id], s = B.spoils(m, fake());
  must(eq(s, {xp: m.xp, gold, items: []}), `spoils(${id}) must be {xp: ${m.xp}, gold: ${gold}, items: []} (got ${JSON.stringify(s)})`);
  must(m.xp === rules.xp_by_cr[String(m.cr)], `${id}: the XP is the SRD's for its challenge rating`); }
must(B.spoils(M['goblin'], fake(), 0.5).gold === 25, 'spoils with a rate');
const drops = ['brass-key']; const sp = B.spoils({xp: 10, items: drops}, fake());
must(eq(sp.items, ['brass-key']) && sp.items !== drops, 'items: a copy of foe.items');
const a = B.simulate(HERO, M['wolf'], 300, 5), b = B.simulate(HERO, M['wolf'], 300, 5);
must(eq(a, b) && a.won + a.lost === 300, `simulate: the same seed gives the same answer; won + lost = n (got ${JSON.stringify(a)})`);
// win rates of the current build's rules (assets/battle-bands.json)
const BANDS = asset('battle-bands.json');
for (const c of BANDS.cases) { const s = B.simulate(BANDS.heroes[c.hero], M[c.foe], 4000, 7); const win = s.won / 4000;
  must(Math.abs(win - c.win) <= 0.04 && Math.abs(s.rounds - c.rounds) <= 0.15, `${c.hero} against ${c.foe}: win rate ${c.win} +- 0.04 and ${c.rounds} rounds +- 0.15 (got ${win.toFixed(3)}, ${s.rounds && s.rounds.toFixed(2)})`); }
must(/from\s+['"]\.\/rng\.js['"]/.test(fs.readFileSync(path.resolve(process.cwd(), 'core/battle-rules.js'), 'utf8')), "battle-rules.js must import makeRng from './rng.js'");
} catch (e) { failed++; console.log(`FAIL step-427: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/battle-rules.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-427: core/battle-rules.js must not use Phaser, window, document or a default export (engine rule D0)'); }
if (/Math\.random/.test(src)) { failed++; console.log('FAIL step-427: core/battle-rules.js must take every die from the rng it is given, not Math.random'); }
console.log(failed ? 'FAIL step-427' : 'PASS step-427'); process.exit(failed ? 1 : 0);
