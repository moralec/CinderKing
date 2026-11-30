// step 761 (core/shop-rules.js): node plans/v2-shop-packs/tests/step-761.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-761: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-761: ${msg}`); } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const S = await load('core/shop-rules.js');
must(['wares', 'sellPrice', 'buy', 'sell'].every((k) => typeof S[k] === 'function'), 'wares, sellPrice, buy and sell must still be there');
must(typeof S.packPrice === 'function', 'core/shop-rules.js must export packPrice');
if (typeof S.packPrice === 'function') {
  for (const [c, n, want] of [[0.1, undefined, 1], [0.01, 10, 1], [0.5, 2, 1], [0.2, 5, 1], [0.1, 10, 1], [2, undefined, 2], [10, 1, 10], [0.5, 3, 2], [12.5, 1, 13], [50, 1, 50]]) {
    const got = n === undefined ? S.packPrice(c) : S.packPrice(c, n);
    must(got === want, `packPrice(${c}${n === undefined ? '' : ', ' + n}) is ${want} (got ${got})`);
  }
  must(throws(() => S.packPrice(1, 0), /bad pack: 0/) && throws(() => S.packPrice(1, 2.5), /bad pack: 2\.5/) && throws(() => S.packPrice(1, '3'), /bad pack: "3"/), 'a pack that is not a whole number of 1 or more throws "bad pack: ..."');
}
// the real SRD items
const raw = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/srd/items.json'), 'utf8'));
const items = Object.fromEntries(raw.items.map((x) => [x.id, x]));
items['fathers-note'] = {id: 'fathers-note', name: "Father's Note", kind: 'note'};
const shop = {keeper: 'mabel-fenn', wares: ['dagger', 'club', 'quarterstaff', {id: 'torch', pack: 10}, {id: 'rations-1-day', pack: 2}, {id: 'shield', pack: 1}, 'potion-of-healing']};
const w = S.wares(shop, items);
const want = [{id: 'dagger', name: 'Dagger', price: 2, pack: 1}, {id: 'club', name: 'Club', price: 1, pack: 1}, {id: 'quarterstaff', name: 'Quarterstaff', price: 1, pack: 1},
  {id: 'torch', name: 'Torch', price: 1, pack: 10}, {id: 'rations-1-day', name: 'Rations (1 day)', price: 1, pack: 2}, {id: 'shield', name: 'Shield', price: 10, pack: 1},
  {id: 'potion-of-healing', name: 'Potion of Healing', price: 50, pack: 1}];
must(eq(w, want), `wares: plain ids and {id, pack}, each {id, name, price, pack}, the price whole gp for the pack (want ${JSON.stringify(want.slice(1, 5))}, got ${JSON.stringify(w.slice(1, 5))})`);
must(throws(() => S.wares({wares: [{id: 'club', pack: 10}]}, items), /no packs of weapons: "club"/), 'wares: a weapon in a pack throws \'no packs of weapons: "club"\'');
must(throws(() => S.wares({wares: [{id: 'torch', pack: 0}]}, items), /bad pack/), 'wares: a bad pack throws');
must(throws(() => S.wares({wares: [{id: 'nope', pack: 2}]}, items), /unknown item: "nope"/) && throws(() => S.wares({wares: ['fathers-note']}, items), /not for sale: "fathers-note"/), 'wares: unknown and unpriced still throw as before');
// buy
const st = (gold) => ({gold, bag: {}, hero: {worn: {}}});
let s = st(15.37); let r = S.buy(s, 'torch', items, 10);
must(eq(r, {ok: true, why: null}) && s.bag.torch === 10 && s.gold === 14.37, `buying a pack of 10 torches: 10 in the bag, 1 gp less, the gold kept to the hundredth (got ${JSON.stringify(r)}, bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
r = S.buy(s, 'rations-1-day', items, 2); must(r.ok && s.bag['rations-1-day'] === 2 && s.gold === 13.37, `rations (x2) for 1 gp (bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
r = S.buy(s, 'club', items); must(r.ok && s.bag.club === 1 && s.gold === 12.37, `a club alone costs 1 gp, not 0.1 (bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
s = st(0.99); r = S.buy(s, 'torch', items, 10);
must(eq(r, {ok: false, why: 'gold'}) && !s.bag.torch && s.gold === 0.99, `0.99 gp cannot pay for a 1 gp pack: {ok: false, why: 'gold'}, nothing changes (got ${JSON.stringify(r)}, gold ${s.gold})`);
s = st(0.5); r = S.buy(s, 'club', items); must(r.why === 'gold' && !s.bag.club && s.gold === 0.5, 'a club is 1 gp: 0.5 gp is not enough');
s = st(1); r = S.buy(s, 'torch', items, 10); must(r.ok && s.gold === 0 && s.bag.torch === 10, 'buying with exactly the price leaves 0 gold');
s = st(10); must(S.buy(s, 'shield', items).ok && s.gold === 0 && s.bag.shield === 1, 'buy without a pack still buys one at its price');
must(throws(() => S.buy(st(99), 'club', items, 10), /no packs of weapons: "club"/) && throws(() => S.buy(st(99), 'torch', items, -1), /bad pack/), 'buy: a weapon pack or a bad pack throws');
must(throws(() => S.buy(st(99), 'nope', items), /unknown item: "nope"/) && throws(() => S.buy(st(99), 'fathers-note', items), /not for sale/), 'buy: unknown and unpriced still throw');
// selling is unchanged
s = st(0); s.bag = {dagger: 1, club: 3}; must(eq(S.sell(s, 'dagger', items), {ok: true, gold: 1}) && s.gold === 1, 'sell is unchanged: a dagger sells for 1');
must(S.sellPrice(items.rapier) === 12, 'sellPrice is unchanged: half, rounded down (rapier 12)');
} catch (e) { failed++; console.log(`FAIL step-761: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'core/shop-rules.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'core/shop-rules.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-761: core/shop-rules.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-761' : 'PASS step-761'); process.exit(failed ? 1 : 0);
