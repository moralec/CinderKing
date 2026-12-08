// step 958 (systems/battle.js: the draught list, shared): node plans/v2-battle-split/tests/step-958.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, piece 6 and card C4: the arena's B menu offers the same draughts as the menu battle's Item list, so the
// list and the rule for a draught are exported from systems/battle.js: drinkable(item) and potionList(state, items). The menu
// battle uses them and plays its 240 recorded fights exactly as before.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-958: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-958: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
const here = path.dirname(new URL(import.meta.url).pathname);
try {
  const B = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/battle.js')).href);
  must(typeof B.drinkable === 'function', 'systems/battle.js exports drinkable(item)');
  must(typeof B.potionList === 'function', 'systems/battle.js exports potionList(state, items)');
  if (typeof B.drinkable === 'function' && typeof B.potionList === 'function') {
    const items = {
      'potion-of-healing': { id: 'potion-of-healing', name: 'Potion of Healing', kind: 'potion', effect: { heal: '2d4+2' } },
      'healing-draught': { id: 'healing-draught', name: 'Healing Draught', kind: 'potion', effect: { heal: '1d4+1' } },
      'moonpetal': { id: 'moonpetal', name: 'Moonpetal Draught', kind: 'potion' },
      'odd': { id: 'odd', name: 'Odd Tonic', kind: 'potion', effect: { cure: 'poison' } },
      'rapier': { id: 'rapier', name: 'Rapier', kind: 'weapon' } };
    must(B.drinkable(items['potion-of-healing']) === true, 'a potion with a dice heal is drinkable');
    must(B.drinkable(items.moonpetal) === false, 'a potion with no effect (the Moonpetal Draught) is not drinkable');
    must(B.drinkable(items.odd) === false, 'a potion whose effect has no heal is not drinkable');
    must(B.drinkable(items.rapier) === false && B.drinkable(undefined) === false, 'a weapon, and no item, are not drinkable');
    const state = { bag: { 'potion-of-healing': 2, 'healing-draught': 1, moonpetal: 1, odd: 3, rapier: 1, gone: 0 } };
    items.gone = { id: 'gone', name: 'Aardvark Ale', kind: 'potion', effect: { heal: '1d4' } };
    const list = B.potionList(state, items);
    must(JSON.stringify(list) === JSON.stringify(['healing-draught', 'potion-of-healing']), `potionList: the held, drinkable draughts sorted by name (got ${JSON.stringify(list)})`);
    must(JSON.stringify(state.bag) === JSON.stringify({ 'potion-of-healing': 2, 'healing-draught': 1, moonpetal: 1, odd: 3, rapier: 1, gone: 0 }), 'potionList leaves the bag as it was');
    must(JSON.stringify(B.potionList({ bag: {} }, items)) === '[]', 'potionList of an empty bag is []');
  }
  const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/battle.js'), 'utf8');
  must(/potions\s*=\s*potionList\(\s*engine\.state\s*,\s*content\.items\s*\)/.test(src), 'the menu battle\'s Item list is potionList(engine.state, content.items)');
  const { sameFights } = await import(pathToFileURL(path.join(here, '_golden.mjs')).href);
  await sameFights(must);
} catch (x) { failed++; console.log(`FAIL step-958: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-958' : 'PASS step-958'); process.exit(failed ? 1 : 0);
