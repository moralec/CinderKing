// step 949 (core/battle-rules.js): node plans/v2-fight-dice/tests/step-949.mjs   (in the build folder; exit 0 = pass)
// strike(attacker, defender, dice): one attack, d20 against AC, as data. act() must give exactly the same fights as before.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-949: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-949: ${msg}`); } };
const here = path.dirname(new URL(import.meta.url).pathname);
const asset = (rel) => JSON.parse(fs.readFileSync(path.join(here, '../assets', rel), 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
// a scripted rng: the test says what each die gives, and sees which dice were asked for
const fake = (ints = [], rolls = []) => { const r = {calls: []};
  r.int = (k) => { r.calls.push('int(' + k + ')'); if (!ints.length) throw new Error('the fake dice were asked for one int too many'); return ints.shift(); };
  r.roll = (d) => { r.calls.push(d); if (!rolls.length) throw new Error('the fake dice were asked for one roll too many (' + d + ')'); return rolls.shift(); };
  r.next = () => { throw new Error('strike must not call next()'); };
  return r; };
try {
const B = await load('core/battle-rules.js'); const {makeRng} = await load('core/rng.js');
must(typeof B.strike === 'function', 'core/battle-rules.js exports strike');
const ROWAN = {bonus: 5, damage: '1d8+3'}, GOB = {ac: 15};
let r = fake([9], [4]);
must(eq(B.strike(ROWAN, GOB, r), {d20: 10, hit: true, crit: false, dmg: 4}), '10 + 5 against AC 15 hits for the damage rolled');
must(eq(r.calls, ['int(20)', '1d8+3']), `dice asked: int(20), then the damage (got ${JSON.stringify(r.calls)})`);
r = fake([8]);
must(eq(B.strike(ROWAN, GOB, r), {d20: 9, hit: false, crit: false, dmg: 0}) && eq(r.calls, ['int(20)']), '9 + 5 against AC 15 misses; a miss rolls no damage');
r = fake([0]);
must(eq(B.strike({bonus: 30, damage: '1d4'}, {ac: 1}, r), {d20: 1, hit: false, crit: false, dmg: 0}), 'a natural 1 always misses');
r = fake([19], [5, 6]);
must(eq(B.strike(ROWAN, {ac: 40}, r), {d20: 20, hit: true, crit: true, dmg: 11}), 'a natural 20 always hits and is critical: dice twice, the +3 once');
must(eq(r.calls, ['int(20)', '1d8+3', '1d8']), `a critical rolls the damage, then its dice part (got ${JSON.stringify(r.calls)})`);
r = fake([14], [-2]);
must(B.strike({bonus: 5, damage: '1d4-3'}, {ac: 10}, r).dmg === 1, 'a hit does at least 1 damage');
r = fake([19]);
must(eq(B.strike({bonus: 0, damage: '1'}, {ac: 10}, r), {d20: 20, hit: true, crit: true, dmg: 1}), 'a plain number of damage stays that number, even on a critical');
must(throws(() => B.strike({bonus: 'x', damage: '1d4'}, {ac: 10}, fake([5])), /bonus/), 'a bonus that is not a number throws naming it');
must(throws(() => B.strike({bonus: 1, damage: '1d4'}, {ac: null}, fake([5])), /ac/), 'an AC that is not a number throws naming it');
const att = {bonus: 2, damage: '1d6'}; const att0 = JSON.stringify(att);
B.strike(att, {ac: 12}, makeRng(4)); must(JSON.stringify(att) === att0, 'strike does not change the attacker');
// act() through strike: the same 200 fights, event for event, and the same dice left over
const M = asset('game/data/srd/monsters.json').monsters, GOLD = asset('golden-act.json');
const heroes = [{hp: 12, maxHp: 12, ac: 15, attack: 5, damage: '1d8+3'}, {hp: 7, maxHp: 20, ac: 11, attack: 2, damage: '1d4'}];
let bad = 0;
for (const g of GOLD) {
  const s = g.seed, rng = makeRng(s), foe = M[s % M.length];
  const f = B.newFight(heroes[s % 2], foe, rng, {boss: s % 7 === 0});
  for (let i = 0; f.over === null && i < 60; i++) { const k = (s + i) % 5; B.act(f, k === 3 ? {type: 'item', heal: 4} : k === 4 ? {type: 'run'} : {type: 'attack'}); }
  if (!(f.over === g.over && f.round === g.round && eq(f.log, g.log) && rng.next() === g.next)) { if (bad++ < 3) console.log(`  fight seed ${s} (${g.foe}) differs from before`); }
}
must(bad === 0, `act() gives the same 200 fights as before step 949 (attack, item, run, boss; same log, rounds, end and dice left) (${bad} differ)`);
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/battle-rules.js'), 'utf8');
const body = (name) => { const i = src.indexOf('function ' + name + '('); return i < 0 ? '' : src.slice(i, src.indexOf('\n}', i)); };
must(/strike\(/.test(body('doAttack')) && /strike\(/.test(body('foeAnswer')), 'doAttack and foeAnswer call strike (one rule for every attack)');
must(!/checkHit\(/.test(body('doAttack')) && !/checkHit\(/.test(body('foeAnswer')), 'doAttack and foeAnswer no longer call checkHit themselves');
} catch (e) { failed++; console.log(`FAIL step-949: ${e && e.message}`); }
console.log(failed ? 'FAIL step-949' : 'PASS step-949'); process.exit(failed ? 1 : 0);
