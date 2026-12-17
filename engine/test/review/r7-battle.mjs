// Review 2 fixes F4, F5, F7 (core/battle-rules.js) and F8 (core/hero.js, the damage string battle-rules rolls).
// Run from the build folder: node review-tests/r7-battle.mjs
import fs from 'node:fs'; import {load, harness, RULES, hero} from './_lib.mjs';
const T = harness('review-r7-battle');
const B = await load('core/battle-rules.js'), {makeRng} = await load('core/rng.js'), H = await load('core/hero.js');
const M = Object.fromEntries(JSON.parse(fs.readFileSync('test/fixtures/v2-core-c/assets/monsters.json', 'utf8')).monsters.map(m => [m.id, m]));
const HERO = {hp: 12, maxHp: 12, ac: 15, attack: 5, damage: '1d8+3'};
// F4: a hero with no HP number yet (newState leaves hero.hp null until a heal; review 1 gap 7) used to start a fight that was
// lost at the first hit (Math.max(0, null - 3) = 0). Bad numbers now throw naming the field.
T.must(T.throws(() => B.newFight({...HERO, hp: null}, M.goblin, makeRng(1)), /bad hero hp: null/), 'newFight with hp null throws');
T.must(T.throws(() => B.newFight({...HERO, ac: undefined}, M.goblin, makeRng(1)), /bad hero ac/), 'newFight with no ac throws');
T.must(T.throws(() => B.newFight({...HERO, damage: 7}, M.goblin, makeRng(1)), /bad hero damage/), 'a damage that is not a string throws');
T.must(T.throws(() => B.newFight(HERO, {...M.goblin, attacks: []}, makeRng(1)), /bad foe: "goblin"/), 'a foe with no attack throws (was a TypeError mid-fight)');
// F5: the card names the fight's `as` and `flee`; the writer hid them as _as and _flee, where systems/battle.js will not look.
const f = B.newFight(HERO, M.goblin, makeRng(1), {as: 'Crypt Goblin'});
T.must(f.as === 'Crypt Goblin' && f.flee === 0.6, `fight.as and fight.flee (got ${f.as}, ${f.flee})`);
T.must(B.newFight(HERO, M.goblin, makeRng(1)).as === 'Goblin', 'as defaults to the foe name');
// F7: a drink with a bad heal, or by a hero above maxHp, must not lower HP.
const g = B.newFight({...HERO, hp: 14}, M.rat, {int: () => 0, roll: () => 1, next: () => 0.9});
const ev = B.act(g, {type: 'item', heal: 5});
T.must(ev[0].kind === 'drink' && ev[0].dmg === 0 && g.heroHp === 14, `a drink above maxHp restores 0, not -2 (got ${JSON.stringify(ev[0])})`);
const h = B.newFight(HERO, M.rat, makeRng(1));
T.must(T.throws(() => B.act(h, {type: 'item', heal: -4}), /bad heal: -4/) && T.throws(() => B.act(h, {type: 'item'}), /bad heal/), 'a negative or missing heal throws');
T.must(T.throws(() => B.simulate(HERO, M.rat, 0, 1), /bad fight count: 0/), 'simulate with n = 0 throws (was rounds NaN)');
// F8 (fit with hero.js): derive kept a weapon's '+K' twice ('1d8+1' -> '1d8+1+3'), a string rng.roll cannot read.
const items = {'odd-blade': {id: 'odd-blade', name: 'Odd Blade', kind: 'weapon', category: 'martial melee', damage: '1d8+1', properties: ['finesse']}};
const he = {...hero(), worn: {weapon: 'odd-blade'}}; let d = null; try { d = H.derive(he, items, RULES); } catch (e) { d = {damage: 'threw ' + e.message}; }
T.must(d.damage === '1d8+4', `derive with a 1d8+1 finesse weapon (STR 16, +3) gives '1d8+4' (got '${d.damage}')`);
let rolled = true; try { const fx = B.newFight({hp: 12, maxHp: 12, ac: 15, attack: 5, damage: d.damage}, M.goblin, makeRng(3)); while (!fx.over) B.act(fx, {type: 'attack'}); } catch (e) { rolled = false; }
T.must(rolled, 'a fight with that hero rolls its damage');
// The whole chain on real data: derive's numbers, a seeded fight, the same result twice.
const run = () => { const r = makeRng(9), fx = B.newFight(HERO, M.wolf, r); while (!fx.over) B.act(fx, {type: 'attack'}); return JSON.stringify(fx.log) + r.seed(); };
T.must(run() === run(), 'the same seed gives the same fight, log and seed');
T.end();
