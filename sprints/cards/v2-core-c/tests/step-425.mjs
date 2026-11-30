// step 425 (core/battle-rules.js): node plans/v2-core-c/tests/step-425.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-425: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-425: ${msg}`); } };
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
const goblin = M['goblin'];   // AC 15, 7 HP, Scimitar +4, 1d6+2
const hero0 = JSON.stringify(HERO), gob0 = JSON.stringify(goblin);
let r = fake([9, 10], [4, 3]); let f = B.newFight(HERO, goblin, r, {as: 'the Goblin'});
must(f.heroHp === 12 && f.foeHp === 7 && f.round === 0 && f.over === null && f.boss === false, `newFight: heroHp, foeHp, round 0, over null, boss false (got ${JSON.stringify({heroHp: f.heroHp, foeHp: f.foeHp, round: f.round, over: f.over, boss: f.boss})})`);
must(eq(f.log, [{kind: 'start', roll: null, dmg: 0, hp: 7}]), `the log starts with the start event (got ${JSON.stringify(f.log)})`);
must(B.newFight(HERO, goblin, r).boss === false && B.newFight(HERO, goblin, r, {boss: true}).boss === true, 'opts may be missing; boss from opts');
let ev = B.act(f, {type: 'attack'});
must(eq(ev, [{kind: 'hero_hit', roll: 10, dmg: 4, hp: 3}, {kind: 'foe_hit', roll: 11, dmg: 3, hp: 9}]), `d20 10 + 5 against AC 15 hits; the foe answers (got ${JSON.stringify(ev)})`);
must(eq(r.calls, ['int(20)', '1d8+3', 'int(20)', '1d6+2']), `the dice asked for: rng.int(20) then rng.roll(damage), both sides (got ${JSON.stringify(r.calls)})`);
must(f.heroHp === 9 && f.foeHp === 3 && f.round === 1 && f.log.length === 3, 'act updates heroHp, foeHp, round and pushes onto the log');
must(JSON.stringify(HERO) === hero0 && JSON.stringify(goblin) === gob0, 'newFight and act must not change heroNow or the foe data');
r = fake([8, 0]); f = B.newFight(HERO, goblin, r); ev = B.act(f, {type: 'attack'});
must(eq(ev, [{kind: 'hero_miss', roll: 9, dmg: 0, hp: 7}, {kind: 'foe_miss', roll: 1, dmg: 0, hp: 12}]), `9 + 5 against AC 15 misses; a natural 1 misses; a miss rolls no damage (got ${JSON.stringify(ev)})`);
const wall = {name: 'Wall', hp: 40, ac: 30, attacks: [{bonus: 0, damage: '1'}]};
r = fake([19, 19], [5, 6]); f = B.newFight(HERO, wall, r); ev = B.act(f, {type: 'attack'});
must(eq(ev, [{kind: 'hero_crit', roll: 20, dmg: 11, hp: 29}, {kind: 'foe_crit', roll: 20, dmg: 1, hp: 11}]), `a natural 20 always hits and is critical: the dice twice, the +3 once; a plain '1' stays 1 (got ${JSON.stringify(ev)})`);
must(eq(r.calls, ['int(20)', '1d8+3', '1d8', 'int(20)']), `a critical hit rolls rng.roll(damage) then rng.roll('1d8') (got ${JSON.stringify(r.calls)})`);
const paper = {name: 'Paper', hp: 5, ac: 1, attacks: [{bonus: 0, damage: '1'}]};
r = fake([0, 0]); f = B.newFight(HERO, paper, r); ev = B.act(f, {type: 'attack'});
must(ev[0] && ev[0].kind === 'hero_miss', 'a natural 1 misses even against AC 1');
r = fake([14, 0], [-2]); f = B.newFight({...HERO, damage: '1d4-3'}, paper, r); ev = B.act(f, {type: 'attack'});
must(ev[0] && ev[0].kind === 'hero_hit' && ev[0].dmg === 1 && ev[0].hp === 4, `a hit does at least 1 damage (got ${JSON.stringify(ev[0])})`);
r = fake([14], [4]); f = B.newFight(HERO, M['rat'], r); ev = B.act(f, {type: 'attack'});
must(eq(ev, [{kind: 'hero_hit', roll: 15, dmg: 4, hp: 0}]) && f.over === 'won' && f.foeHp === 0, `the foe at 0: over 'won', foeHp never below 0, no answer (got ${JSON.stringify(ev)}, over ${f.over})`);
must(throws(() => B.act(f, {type: 'attack'}), /fight is over/), "act on a fight that is over throws Error('fight is over: ...')");
r = fake([0, 14], [5]); f = B.newFight({...HERO, hp: 2}, goblin, r); ev = B.act(f, {type: 'attack'});
must(ev[1] && ev[1].kind === 'foe_hit' && ev[1].hp === 0 && f.heroHp === 0 && f.over === 'lost', `the hero at 0: over 'lost', heroHp never below 0 (got ${JSON.stringify(ev)}, over ${f.over})`);
must(throws(() => B.act(B.newFight(HERO, goblin, fake()), {type: 'dance'}), /unknown action/), "an unknown action throws Error('unknown action: ...')");
const {makeRng} = await load('core/rng.js');
const play = (seed) => { const g = B.newFight(HERO, M['wolf'], makeRng(seed)); for (let i = 0; i < 60 && !g.over; i++) B.act(g, {type: 'attack'}); return JSON.stringify([g.log, g.over]); };
must(play(11) === play(11) && play(11) !== play(12), 'the same seed gives the same fight');
} catch (e) { failed++; console.log(`FAIL step-425: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/battle-rules.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-425: core/battle-rules.js must not use Phaser, window, document or a default export (engine rule D0)'); }
if (/Math\.random/.test(src)) { failed++; console.log('FAIL step-425: core/battle-rules.js must take every die from the rng it is given, not Math.random'); }
console.log(failed ? 'FAIL step-425' : 'PASS step-425'); process.exit(failed ? 1 : 0);
