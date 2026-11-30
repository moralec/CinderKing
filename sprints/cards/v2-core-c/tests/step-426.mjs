// step 426 (core/battle-rules.js): node plans/v2-core-c/tests/step-426.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-426: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-426: ${msg}`); } };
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
const goblin = M['goblin'];
let r = fake([0]); let f = B.newFight({...HERO, hp: 5}, goblin, r); let ev = B.act(f, {type: 'item', heal: 4});
must(eq(ev, [{kind: 'drink', roll: null, dmg: 4, hp: 9}, {kind: 'foe_miss', roll: 1, dmg: 0, hp: 9}]), `a drink heals, then the foe answers: it costs the turn (got ${JSON.stringify(ev)})`);
must(f.heroHp === 9 && f.round === 1 && f.log.length === 3 && eq(r.calls, ['int(20)']), 'a drink: heroHp, round, log; only the foe rolls');
r = fake([0]); f = B.newFight({...HERO, hp: 9}, goblin, r); ev = B.act(f, {type: 'item', heal: 10});
must(ev[0] && ev[0].dmg === 3 && ev[0].hp === 12 && f.heroHp === 12, `a drink never heals above maxHp; dmg is what it restored (got ${JSON.stringify(ev[0])})`);
r = fake([14], [6]); f = B.newFight({...HERO, hp: 1}, goblin, r); ev = B.act(f, {type: 'item', heal: 1});
must(ev.length === 2 && ev[1].kind === 'foe_hit' && f.over === 'lost', 'the foe can still win after a drink');
r = fake([0]); f = B.newFight(HERO, goblin, r, {boss: true}); ev = B.act(f, {type: 'run'});
must(eq(ev, [{kind: 'boss_flee', roll: null, dmg: 0, hp: 12}, {kind: 'foe_miss', roll: 1, dmg: 0, hp: 12}]) && f.over === null, `run from a boss: boss_flee, then the foe answers (got ${JSON.stringify(ev)})`);
must(!r.calls.includes('next'), 'run from a boss rolls nothing');
const {makeRng} = await load('core/rng.js'); const g = makeRng(3); let fled = 0;
for (let i = 0; i < 30; i++) { const h = B.newFight({...HERO, hp: 999, maxHp: 999}, goblin, g, {boss: true}); B.act(h, {type: 'run'}); if (h.over === 'fled') fled++; }
must(fled === 0, `run on a boss never works (it worked ${fled} times in 30)`);
r = fake([], [], [0.59]); f = B.newFight(HERO, goblin, r); ev = B.act(f, {type: 'run'});
must(eq(ev, []) && f.over === 'fled' && f.round === 1, `rng.next() 0.59 < 0.6: he gets away, no answer (got ${JSON.stringify(ev)}, over ${f.over})`);
r = fake([0], [], [0.6]); f = B.newFight(HERO, goblin, r); ev = B.act(f, {type: 'run'});
must(eq(ev, [{kind: 'flee_fail', roll: null, dmg: 0, hp: 12}, {kind: 'foe_miss', roll: 1, dmg: 0, hp: 12}]) && f.over === null, `rng.next() 0.6: flee_fail, then the foe answers (got ${JSON.stringify(ev)})`);
r = fake([], [], [0.8]); f = B.newFight(HERO, goblin, r, {flee: 0.9}); B.act(f, {type: 'run'});
must(f.over === 'fled', 'opts.flee changes the chance');
r = fake([9, 10], [4, 3]); f = B.newFight(HERO, goblin, r); ev = B.act(f, {type: 'attack'});
must(ev.length === 2 && ev[0].kind === 'hero_hit', 'part 1 (the attack) must still work');
} catch (e) { failed++; console.log(`FAIL step-426: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/battle-rules.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-426: core/battle-rules.js must not use Phaser, window, document or a default export (engine rule D0)'); }
if (/Math\.random/.test(src)) { failed++; console.log('FAIL step-426: core/battle-rules.js must take every die from the rng it is given, not Math.random'); }
console.log(failed ? 'FAIL step-426' : 'PASS step-426'); process.exit(failed ? 1 : 0);
