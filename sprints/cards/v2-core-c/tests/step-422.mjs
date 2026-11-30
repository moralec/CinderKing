// step 422 (core/shop-rules.js): node plans/v2-core-c/tests/step-422.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-422: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-422: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-c/assets/' + name), 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const S = await load('core/shop-rules.js');
const items = {rope: {name: 'Hempen Rope (50 feet)', cost_gp: 1}, rations: {name: 'Rations (1 day)', cost_gp: 0.5}, dagger: {name: 'Dagger', cost_gp: 2},
  'potion-of-healing': {name: 'Potion of Healing', cost_gp: 50}, 'fathers-note': {name: "Father's Note"}, 'ring': {name: 'Ring', cost_gp: null}};
const shop = {keeper: 'mabel-fenn', wares: ['rope', 'rations', 'dagger', 'potion-of-healing']};
const w = S.wares(shop, items);
must(eq(w, [{id: 'rope', name: 'Hempen Rope (50 feet)', price: 1}, {id: 'rations', name: 'Rations (1 day)', price: 0.5}, {id: 'dagger', name: 'Dagger', price: 2}, {id: 'potion-of-healing', name: 'Potion of Healing', price: 50}]), `wares in order with name and price (got ${JSON.stringify(w)})`);
must(throws(() => S.wares({wares: ['nope']}, items), /unknown item/), "an unknown ware throws Error('unknown item: ...')");
must(throws(() => S.wares({wares: ['fathers-note']}, items), /not for sale/), "a ware with no price throws Error('not for sale: ...')");
must(S.sellPrice(items['potion-of-healing']) === 25 && S.sellPrice({cost_gp: 15}) === 7 && S.sellPrice(items.rations) === 0, 'sellPrice is half the price, rounded down');
must(S.sellPrice(items['fathers-note']) === 0 && S.sellPrice(items.ring) === 0, 'sellPrice of a thing with no price is 0');
} catch (e) { failed++; console.log(`FAIL step-422: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/shop-rules.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-422: core/shop-rules.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-422' : 'PASS step-422'); process.exit(failed ? 1 : 0);
