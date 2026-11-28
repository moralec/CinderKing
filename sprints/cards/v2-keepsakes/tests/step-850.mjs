// step 850 (core/bag.js rows): node plans/v2-keepsakes/tests/step-850.mjs   (in the build folder; exit 0 = pass)
// Keepsakes (CK-165; items of kind "keepsake") come after the bag's other things, each part by name; worn things first as before.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-850: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-850: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const B = await load('core/bag.js');
for (const n of ['rows', 'wear', 'takeOff', 'remove']) must(typeof B[n] === 'function', `core/bag.js still exports ${n}`);
const items = {
  rapier: { name: 'Rapier', kind: 'weapon' }, dagger: { name: 'Dagger', kind: 'weapon' }, potion: { name: 'Potion of Healing', kind: 'potion' },
  key: { name: 'Brass Key', kind: 'key' }, stone: { name: 'Smooth Stone', kind: 'keepsake' }, feather: { name: "Jay's Feather", kind: 'keepsake' },
  penny: { name: 'Thornreach Penny', kind: 'keepsake' }, apple: { name: 'Apple', kind: 'food' } };
const st = (worn, bag) => ({ hero: { worn }, bag });
const ids = (rows) => rows.map((r) => r.id);
let r = B.rows(st({ weapon: 'rapier' }, { stone: 1, potion: 2, penny: 1, key: 1, feather: 1, dagger: 1, apple: 3 }), items);
must(J(ids(r)) === J(['rapier', 'apple', 'key', 'dagger', 'potion', 'feather', 'stone', 'penny']), `worn, then the bag's other things by name, then the keepsakes by name (got ${J(ids(r))})`);
must(J(r.find((x) => x.id === 'stone')) === J({ id: 'stone', name: 'Smooth Stone', count: 1, worn: false, kind: 'keepsake' }), `a keepsake row has the usual shape (got ${J(r.find((x) => x.id === 'stone'))})`);
must(r.find((x) => x.id === 'apple').count === 3 && r[0].worn === true, 'counts and worn as before');
r = B.rows(st({}, { stone: 1, feather: 1 }), items);
must(J(ids(r)) === J(['feather', 'stone']), `only keepsakes: by name (got ${J(ids(r))})`);
r = B.rows(st({ weapon: 'rapier' }, { potion: 1, key: 1 }), items);
must(J(ids(r)) === J(['rapier', 'key', 'potion']), `no keepsakes: as before (got ${J(ids(r))})`);
let threw = null; try { B.rows(st({}, { nope: 1 }), items); } catch (e) { threw = e; }
must(threw && /unknown item: "nope"/.test(threw.message), 'an unknown id still throws');
} catch (x) { failed++; console.log(`FAIL step-850: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-850' : 'PASS step-850'); process.exit(failed ? 1 : 0);
