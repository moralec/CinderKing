// step 423 (core/shop-rules.js): node plans/v2-core-c/tests/step-423.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-423: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-423: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-c/assets/' + name), 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const S = await load('core/shop-rules.js');
const items = {rope: {name: 'Rope', cost_gp: 1}, dagger: {name: 'Dagger', cost_gp: 2}, rapier: {name: 'Rapier', cost_gp: 25, slot: 'weapon'},
  'potion-of-healing': {name: 'Potion of Healing', cost_gp: 50}, 'fathers-note': {name: "Father's Note"}, rations: {name: 'Rations', cost_gp: 0.5}};
must(typeof S.wares === 'function' && typeof S.sellPrice === 'function', 'part 1 must still be there');
const s = {gold: 2, bag: {}, hero: {worn: {weapon: 'rapier'}}};
let r = S.buy(s, 'dagger', items);
must(eq(r, {ok: true, why: null}) && s.gold === 0 && s.bag.dagger === 1, `buying with exactly the price leaves 0 gold and one in the bag (got ${JSON.stringify(r)}, gold ${s.gold})`);
r = S.buy(s, 'rope', items);
must(eq(r, {ok: false, why: 'gold'}) && s.gold === 0 && !s.bag.rope, `cannot pay: {ok: false, why: 'gold'} and nothing changes (got ${JSON.stringify(r)})`);
must(throws(() => S.buy(s, 'nope', items), /unknown item/), "buy of an unknown id throws Error('unknown item: ...')");
must(throws(() => S.buy({gold: 99, bag: {}}, 'fathers-note', items), /not for sale/), "buy of a thing with no price throws Error('not for sale: ...')");
const t = {gold: 0, bag: {'potion-of-healing': 2, 'fathers-note': 1, rations: 1}, hero: {worn: {weapon: 'rapier'}}};
r = S.sell(t, 'potion-of-healing', items);
must(eq(r, {ok: true, gold: 25}) && t.gold === 25 && t.bag['potion-of-healing'] === 1, `sell: one fewer in the bag, half the price in gold (got ${JSON.stringify(r)})`);
must(eq(S.sell(t, 'rapier', items), {ok: false, gold: 0}) && t.hero.worn.weapon === 'rapier' && t.gold === 25, 'a worn thing cannot be sold');
must(eq(S.sell(t, 'fathers-note', items), {ok: false, gold: 0}) && t.bag['fathers-note'] === 1, 'a thing with no price cannot be sold');
must(eq(S.sell(t, 'rations', items), {ok: false, gold: 0}) && t.bag.rations === 1, 'a thing that sells for 0 cannot be sold');
must(eq(S.sell(t, 'dagger', items), {ok: false, gold: 0}), 'a thing not in the bag cannot be sold');
must(eq(S.sell(t, 'nope', items), {ok: false, gold: 0}), 'an unknown thing cannot be sold');
must(/from\s+['"]\.\/bag\.js['"]/.test(fs.readFileSync(path.resolve(process.cwd(), 'core/shop-rules.js'), 'utf8')), "shop-rules.js must change the gold and bag through './bag.js'");
} catch (e) { failed++; console.log(`FAIL step-423: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/shop-rules.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-423: core/shop-rules.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-423' : 'PASS step-423'); process.exit(failed ? 1 : 0);
