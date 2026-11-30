// step 655 (pages/items.js): node plans/v2-pages-b/tests/step-655.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-655: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-655: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const I = await load('pages/items.js');
must(typeof I.openItems === 'function', 'pages/items.js must export openItems');
const e = await mkEngine(); e.state.hero.worn = {weapon: 'rapier'}; e.state.bag = {dagger: 1, 'leather-armor': 1, shield: 1, 'chain-shirt': 1};
const p = I.openItems(e); for (let i = 0; i < 10; i++) await F.flush();
const listed = () => texts(e).filter((x) => x.x === 20 && x.y >= 32 && x.y < 176).map((x) => x.str);
const line = (i) => { const l = texts(e).find((x) => x.x === 14 && x.y === [197, 209, 221][i]); return l ? l.str : ''; };
const press = async (k) => { e.input.press(k); for (let i = 0; i < 5; i++) await F.flush(); };
const go = async (row) => { for (let i = 0; i < 12 && !listed().includes('>' + row); i++) await press('down'); must(listed().includes('>' + row), `set-up: the cursor reaches "${row}" (list ${JSON.stringify(listed())})`); };
// what a piece of gear would change: the second line
must(listed().includes('>Rapier') && line(1) === '', `worn gear shows no comparison (second line ${JSON.stringify(line(1))})`);
await go('Chain Shirt');
must(line(1) === 'AC 12 -> 15', `armour: "AC <now> -> <with it>" from derive and hero.whatIf (texts.items.compare, texts.items.ac) (got ${JSON.stringify(line(1))})`);
await go('Dagger');
must(line(1) === 'No change.', `a weapon that changes nothing (attack +5 either way) says texts.items.same (got ${JSON.stringify(line(1))})`);
await go('Shield');
must(line(1) === 'AC 12 -> 14', `a shield: "AC 12 -> 14" (got ${JSON.stringify(line(1))})`);
// wearing
await go('Leather Armor'); await press('a');
must(e.state.hero.worn.armor === 'leather-armor' && !e.state.bag['leather-armor'], `A on armour in the bag wears it (worn ${JSON.stringify(e.state.hero.worn)}, bag ${JSON.stringify(e.state.bag)})`);
must(same(e.triggers.fired, [{kind: 'wear', detail: {item: 'leather-armor'}}]), `wearing fires engine.triggers.fire('wear', {item}) (got ${JSON.stringify(e.triggers.fired)})`);
must(e.actors.outfits[e.actors.outfits.length - 1] === 'rowan-1', `and sets Rowan's outfit: engine.actors.setOutfit(hero.outfit(...)) = "rowan-1" for light armour (got ${JSON.stringify(e.actors.outfits)})`);
const worn = listed().slice(0, listed().indexOf(' Bag'));
must(same(worn.map((s) => s.slice(1)), ['Worn', 'Leather Armor', 'Rapier']), `the list is written again with the armour under "Worn" (got ${JSON.stringify(listed())})`);
await go('Shield'); await press('a');
must(e.state.hero.worn.shield === 'shield' && e.actors.outfits[e.actors.outfits.length - 1] === 'rowan-5', `the shield: outfit "rowan-5" (got ${JSON.stringify(e.actors.outfits)})`);
await go('Chain Shirt'); await press('a');
must(e.state.hero.worn.armor === 'chain-shirt' && e.state.bag['leather-armor'] === 1, `wearing a second armour puts the first back in the bag (bag ${JSON.stringify(e.state.bag)})`);
// taking off
const n = e.triggers.fired.length;
await go('Rapier'); must(line(0) === 'A: take off', 'on worn gear the line says "A: take off"'); await press('a');
must(!e.state.hero.worn.weapon && e.state.bag.rapier === 1, `A on worn gear takes it off into the bag (worn ${JSON.stringify(e.state.hero.worn)}, bag ${JSON.stringify(e.state.bag)})`);
must(e.triggers.fired.length === n, 'taking off fires no trigger');
must(e.actors.outfits.length >= 4, 'taking off sets the outfit again');
must(listed().some((s) => s.slice(1) === 'Rapier') && listed().indexOf(listed().find((s) => s.slice(1) === 'Rapier')) > listed().indexOf(' Bag'), `the rapier is listed in the bag now (got ${JSON.stringify(listed())})`);
e.input.press('b'); await p;
} catch (e) { failed++; console.log(`FAIL step-655: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/items.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/items.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-655: pages/items.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-655' : 'PASS step-655'); process.exit(failed ? 1 : 0);
