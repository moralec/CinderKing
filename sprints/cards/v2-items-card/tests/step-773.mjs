// step 773 (core/itemfacts.js part 3): node plans/v2-items-card/tests/step-773.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-773: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-773: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/engine.mjs')).href);
const IF = await load('core/itemfacts.js');
must(typeof IF.facts === 'function' && typeof IF.table === 'function', 'facts and table (parts 1 and 2) must still be exported');
must(typeof IF.foot === 'function' && typeof IF.card === 'function', 'core/itemfacts.js must export foot and card');
const e = await mkEngine(); const s = e.state, c = e.content;
s.hero.worn = {weapon: 'rapier'}; s.bag = {dagger: 1, 'potion-of-healing': 2, 'brass-key': 1, 'healing-draught': 1}; s.gold = 215.4;
const chk = (args, want, what) => { let got; try { got = IF.foot(...args.slice(0, 1), s, c, ...args.slice(1)); } catch (x) { must(false, `foot(${what}) threw: ${x.message}`); return; }
  for (const [k, v] of Object.entries(want)) must(same(got[k], v), `foot(${what}).${k} is ${JSON.stringify(v)} (got ${JSON.stringify(got[k])})`); };
// bag (the approved dagger, potion and key cards)
chk(['dagger'], {sentence: 'A hit does 2 less on average.', money: 'Worth 2 gp; sells for 1.', keys: 'A wield  B back', can: true, red: false}, 'dagger');
chk(['dagger', 'bag'], {keys: 'A wield  B back'}, 'dagger, bag');
chk(['rapier'], {money: 'Worth 25 gp; sells for 12.', keys: 'A take off  B back', can: true}, 'rapier (worn)');
chk(['potion-of-healing'], {sentence: 'In a fight: Item, then A.', money: 'Worth 50 gp; sells for 25.', keys: 'A drink  B back', can: false}, 'potion at full HP');
s.hero.hp = 4; chk(['potion-of-healing'], {can: true}, 'potion when hurt');
chk(['brass-key'], {sentence: '', money: 'Not for sale: a quest item.', keys: 'B back', can: false}, 'brass key');
chk(['fathers-note'], {money: 'Not for sale: a quest item.', keys: 'A read  B back', can: true}, "father's note");
chk(['healing-draught'], {money: 'No price: it cannot be sold.', keys: 'A drink  B back', can: true}, 'healing draught (hurt)');
// buy (the approved shield card: Gold 215 → 205, A buy 10 gp  B back)
chk(['shield', 'buy', 10], {sentence: 'Foes need 2 more to hit you.', money: 'Gold 215 → 205', keys: 'A buy 10 gp  B back', can: true, red: false}, 'shield, buy 10');
s.gold = 3.37; chk(['shield', 'buy', 10], {money: 'Gold 3: 7 short.', keys: 'Not enough gold.  B back', can: false, red: true}, 'shield, buy 10 with 3.37 gp');
must(throws(() => IF.foot('shield', s, c, 'buy'), /bad price: undefined/) && throws(() => IF.foot('shield', s, c, 'buy', '10'), /bad price: "10"/), 'buy with no number price throws "bad price: ..."');
// sell
chk(['dagger', 'sell', 1], {money: 'Gold 3 → 4', keys: 'A sell for 1 gp  B back', can: true, red: false}, 'dagger, sell 1');
chk(['rapier', 'sell', 12], {money: 'Worn: take it off to sell it.', keys: 'B back', can: false}, 'rapier (worn), sell');
chk(['brass-key', 'sell', 0], {money: 'Not for sale: a quest item.', keys: 'B back', can: false}, 'brass key, sell');
must(throws(() => IF.foot('dagger', s, c, 'steal', 1), /unknown card context: "steal"/), 'an unknown ctx throws');
// card: all in one
let k; try { k = IF.card('dagger', s, c, 'bag'); } catch (x) { must(false, `card threw: ${x.message}`); }
if (k) {
  const f = IF.facts('dagger', s, c), t = IF.table('dagger', s, c), ft = IF.foot('dagger', s, c, 'bag');
  must(same(k, {...f, ...t, ...ft}), `card("dagger") is facts + table + foot in one object (got keys ${Object.keys(k).join(',')})`);
  for (const key of ['id', 'name', 'line', 'icon', 'act', 'facts', 'head', 'rows', 'marks', 'sentence', 'money', 'keys', 'can', 'red']) must(key in k, `card has "${key}"`);
  const b = IF.card('shield', s, c, 'buy', 10); must(b.keys === 'Not enough gold.  B back' && b.name === 'Shield', 'card passes ctx and price on');
}
} catch (e) { failed++; console.log(`FAIL step-773: ${e && e.message}`); }
console.log(failed ? 'FAIL step-773' : 'PASS step-773'); process.exit(failed ? 1 : 0);
