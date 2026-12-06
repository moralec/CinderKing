// step 951 (systems/battle.js): node plans/v2-fight-dice/tests/step-951.mjs   (in the build folder; exit 0 = pass)
// A fight rolls only its own dice: the world's dice (engine.rng) move by exactly one draw per fight, however long it lasts and
// however it ends, so the encounters and the defeat after a fight repeat.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-951: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-951: ${msg}`); } };
const here = path.dirname(new URL(import.meta.url).pathname);
const dog = setTimeout(() => { console.log('FAIL step-951: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
try {
const F = await import(pathToFileURL(path.join(here, 'fakes.mjs')).href);
const M = await import(pathToFileURL(path.join(here, 'mk.mjs')).href);
const B = await load('systems/battle.js'); const parts = await load('pages/parts.js'); const {makeRng} = await load('core/rng.js');
// the world's dice, counted: every call on engine.rng, whatever it is
const counted = (seed) => { const r = makeRng(seed), c = {n: 0, rng: {}}; for (const k of Object.keys(r)) c.rng[k] = (...a) => { if (k !== 'seed') c.n++; return r[k](...a); }; return c; };
const start = async (foe, seed, set) => { const e = await M.mkEngine({seed, parts}); e.state.hero.worn = {weapon: 'rapier'}; if (set) set(e);
  const w = counted(seed); e.rng = w.rng;
  const b = B.createBattle(e); const out = {e, b, w, settled: false};
  out.p = b.fight(foe, {}); out.p.then((v) => { out.settled = true; out.value = v; }, (x) => { out.settled = true; out.error = x; });
  for (let i = 0; i < 10; i++) await F.flush(); return out; };
// `pick`: 0 Attack, 1 Item (then A on the first potion), 2 Run; A until the fight is over, then A to close
const play = async (f, pick) => { for (let i = 0; i < pick; i++) await F.keys(f.e.input, 'down');
  for (let i = 0; i < 80 && !f.b.view().result; i++) await F.keys(f.e.input, 'a');
  for (let i = 0; i < 3 && !f.settled; i++) { await F.keys(f.e.input, 'a'); for (let j = 0; j < 5; j++) { await F.flush(); if (f.e.defeat.release) { f.e.defeat.release(); f.e.defeat.release = null; } } } };
const seen = new Set();
const check = (f, label, seed) => {
  must(f.settled && !f.error, `${label}: set-up: the fight closed (${f.error ? f.error.message : 'still open'})`);
  seen.add(f.value);
  must(f.w.n === 1, `${label} (${f.value}): the world's dice were used ${f.w.n} times during the fight; a fight draws from engine.rng exactly once`);
  const after = makeRng(seed); after.int(2147483647);
  must(f.e.rng.next() === after.next(), `${label}: after the fight the world's dice are where one int(2147483647) leaves them`);
};
let f = await start('bat', 21); const log1 = (await play(f, 0), f.b.view().log.slice()); check(f, 'Attack until the bat falls', 21);
const g = await start('bat', 21); await play(g, 0);
must(JSON.stringify(g.b.view().log) === JSON.stringify(log1), 'the same seed gives the same fight, line for line');
for (let s = 1; s < 40 && !seen.has('fled'); s++) { f = await start('bat', s); await play(f, 2); if (f.value === 'fled') check(f, `Run (seed ${s})`, s); }
must(seen.has('fled'), 'set-up: no seed in 1-39 got away from the bat');
for (let s = 1; s < 40 && !seen.has('lost'); s++) { f = await start('giant-rat', s, (e) => { e.state.hero.hp = 1; }); await play(f, 0); if (f.value === 'lost') check(f, `lost at 1 HP (seed ${s})`, s); }
must(seen.has('lost'), 'set-up: no seed in 1-39 lost at 1 HP to the giant rat');
f = await start('giant-rat', 5, (e) => { e.state.hero.hp = 3; e.state.bag = {'potion-of-healing': 2}; });
await F.keys(f.e.input, 'down', 'a', 'a'); for (let i = 0; i < 5; i++) await F.flush();
must(f.e.state.bag['potion-of-healing'] === 1, 'set-up: Item drank one potion (its heal is a roll)');
await F.keys(f.e.input, 'up'); await play(f, 0); check(f, 'a potion, then Attack', 5);
must(seen.has('won'), 'set-up: no fight was won');
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/battle.js'), 'utf8');
must(/import\s*\{[^}]*\bfightDice\b[^}]*\}\s*from\s*'\.\.\/core\/battle-rules\.js'/.test(src), 'systems/battle.js imports fightDice from ../core/battle-rules.js');
must((src.match(/engine\.rng/g) || []).length === 1, `systems/battle.js names engine.rng once, to seed the fight's dice (got ${(src.match(/engine\.rng/g) || []).length})`);
} catch (x) { failed++; console.log(`FAIL step-951: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-951' : 'PASS step-951'); process.exit(failed ? 1 : 0);
