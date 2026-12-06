// step 950 (core/battle-rules.js): node plans/v2-fight-dice/tests/step-950.mjs   (in the build folder; exit 0 = pass)
// fightDice(world): a fight's own dice, seeded by exactly one draw from the world's dice.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-950: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-950: ${msg}`); } };
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const B = await load('core/battle-rules.js'); const {makeRng} = await load('core/rng.js');
must(typeof B.fightDice === 'function', 'core/battle-rules.js exports fightDice');
const calls = []; const world = { int: (n) => { calls.push(n); return 12345; }, roll: () => { throw new Error('roll on the world'); }, next: () => { throw new Error('next on the world'); }, chance: () => { throw new Error('chance on the world'); } };
const d = B.fightDice(world);
must(calls.length === 1 && calls[0] === 2147483647, `the world is asked once, int(2147483647) (got ${JSON.stringify(calls)})`);
const same = makeRng(12345);
must(d && ['next', 'int', 'roll', 'chance'].every((k) => typeof d[k] === 'function'), 'the fight dice have next, int, roll and chance (core/rng.js)');
must([0, 1, 2, 3, 4].every(() => d.next() === same.next()), 'the fight dice are makeRng(the drawn number)');
for (let i = 0; i < 50; i++) d.roll('1d20');
must(calls.length === 1, 'rolling the fight dice does not touch the world');
const w = makeRng(7), w2 = makeRng(7); w2.int(2147483647);
B.fightDice(w);
must(w.next() === w2.next(), 'a real world moves by exactly one draw');
const a = B.fightDice(makeRng(99)), b = B.fightDice(makeRng(99));
must([0, 1, 2].every(() => a.int(20) === b.int(20)), 'the same world seed gives the same fight dice');
must(throws(() => B.fightDice(null), /world/), 'no world dice throws naming them');
} catch (e) { failed++; console.log(`FAIL step-950: ${e && e.message}`); }
console.log(failed ? 'FAIL step-950' : 'PASS step-950'); process.exit(failed ? 1 : 0);
