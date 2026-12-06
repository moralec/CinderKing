// step 952 (core/arena.js): node plans/v2-arena-core/tests/step-952.mjs   (in the build folder; exit 0 = pass)
// newArena and step: the room, Rowan walking, the foe entering and walking to him. No attacks yet.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-952: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-952: ${msg}`); } };
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
const here = path.dirname(new URL(import.meta.url).pathname);
try {
const T = await import(pathToFileURL(path.join(here, '_arena.mjs')).href);
const A = await load('core/arena.js'); const {makeRng} = await load('core/rng.js');
must(typeof A.newArena === 'function' && typeof A.step === 'function', 'core/arena.js exports newArena and step');
must(A.STEP === 1 / 60 && A.HOLD === 19 && A.BODY === 12, `STEP is 1/60, HOLD 19, BODY 12 (got ${A.STEP}, ${A.HOLD}, ${A.BODY})`);
const mk = (o = {}) => A.newArena({ room: T.copy(T.ROOM), hero: T.copy(T.ROWAN), foe: T.copy(T.RISEN), dice: makeRng(1), ...o });
// bad set-ups say what is wrong
must(throws(() => A.newArena({ hero: T.ROWAN, foe: T.RISEN, dice: makeRng(1) }), /room/), 'no room throws naming the room');
must(throws(() => mk({ room: { ...T.ROOM, wall: 0 } }), /room wall/), 'a wall of 0 throws naming "room wall"');
must(throws(() => mk({ room: { ...T.ROOM, hero: [2, 96] } }), /room hero/), 'Rowan placed inside the wall throws naming "room hero"');
must(throws(() => mk({ room: { ...T.ROOM, foe: [192] } }), /room foe/), 'a foe spot that is not [x, y] throws naming "room foe"');
must(throws(() => mk({ hero: { ...T.ROWAN, moves: { ...T.ROWAN.moves, speed: 0 } } }), /hero moves speed/), 'a hero speed of 0 throws naming "hero moves speed"');
must(throws(() => mk({ hero: { ...T.ROWAN, damage: 8 } }), /hero damage/), 'a hero damage that is not dice text throws');
const noTell = T.copy(T.RISEN); delete noTell.moves.tell;
must(throws(() => mk({ foe: noTell }), /foe moves tell/), 'a foe without moves.tell throws naming it');
must(throws(() => mk({ foe: { ...T.RISEN, attacks: [] } }), /foe attack/), 'a foe without an attack throws');
must(throws(() => mk({ dice: null }), /dice/), 'no dice throws naming them');
must(throws(() => mk({ flee: 2 }), /flee/), 'a flee chance above 1 throws');
// the start
const a0 = mk();
must(a0.hero.x === 64 && a0.hero.y === 96 && a0.foe.x === 192 && a0.foe.y === 96, 'Rowan and the foe start on the room\'s spots');
must(a0.hero.state === 'free' && a0.foe.state === 'enter' && a0.over === null && a0.steps === 0 && a0.hold === 0, 'Rowan starts free, the foe entering; not over; no steps; no hold');
must(a0.hero.face === 'right', `Rowan starts facing the foe (east: "right") (got ${a0.hero.face})`);
must(a0.hero.hp === 20 && a0.hero.maxHp === 20 && a0.foe.hp === 22 && a0.foe.maxHp === 22, 'HP from the hero and the foe');
must(a0.boss === false && a0.flee === 0.6, 'boss false and flee 0.6 by default');
// shared reach: both sides use the longer of the two reaches (Rowan 34 against a Risen of 26: both 34; against a wolf of 40: both 40)
const r1 = mk({ hero: { ...T.copy(T.ROWAN), moves: { ...T.ROWAN.moves, reach: 34 } } }), r2 = mk({ foe: T.copy(T.WOLF) });
must(r1.hero.moves.reach === 34 && r1.foe.moves.reach === 34, `Rowan reach 34, Risen 26: both reach 34 (got ${r1.hero.moves.reach}, ${r1.foe.moves.reach})`);
must(r2.hero.moves.reach === 40 && r2.foe.moves.reach === 40, `Rowan reach 26, wolf 40: both reach 40 (got ${r2.hero.moves.reach}, ${r2.foe.moves.reach})`);
const hero0 = JSON.stringify(T.ROWAN), foe0 = JSON.stringify(T.RISEN);
const a00 = A.newArena({ room: T.ROOM, hero: T.ROWAN, foe: T.RISEN, dice: makeRng(1) }); T.run(A, a00, 200, () => ({ dx: 1 }));
must(JSON.stringify(T.ROWAN) === hero0 && JSON.stringify(T.RISEN) === foe0, 'newArena and step change neither the hero nor the foe given');
// walking: speed px a second, the same along a diagonal, stopped by the walls
const still = { ...T.copy(T.RISEN), moves: { ...T.RISEN.moves, speed: 0 } };
let a = mk({ foe: still }); T.run(A, a, 60, () => ({ dx: 1 }));
must(Math.abs(a.hero.x - 126) < 1e-6 && a.hero.y === 96, `60 steps east move Rowan 62 px (his speed) (got ${a.hero.x}, ${a.hero.y})`);
a = mk({ foe: still }); T.run(A, a, 60, () => ({ dx: -1, dy: -1 }));
must(Math.abs(Math.hypot(a.hero.x - 64, a.hero.y - 96) - 62) < 1e-6, `along a diagonal he covers the same 62 px a second (got ${Math.hypot(a.hero.x - 64, a.hero.y - 96)})`);
must(a.hero.face === 'left', `walking up-left he faces left (got ${a.hero.face})`);
a = mk({ foe: still }); T.run(A, a, 300, () => ({ dx: -1 })); T.run(A, a, 300, () => ({ dy: 1 }));
must(a.hero.x === 16 && a.hero.y === 176, `the walls stop him at the room's edge less the wall (16, 176) (got ${a.hero.x}, ${a.hero.y})`);
must(a.hero.face === 'down', 'walking down he faces down');
T.run(A, a, 1, () => ({ dy: -1 })); must(a.hero.face === 'up', 'walking up he faces up');
a = mk({ foe: still }); T.run(A, a, 10, () => ({})); must(a.hero.x === 64 && a.hero.y === 96, 'with no keys he stands');
must(throws(() => A.step(mk(), { dx: 2 }), /keys dx/), 'dx of 2 throws naming "keys dx"');
must(throws(() => A.step(mk(), { dy: 0.5 }), /keys dy/), 'dy of 0.5 throws naming "keys dy"');
// the foe: enters for moves.enter (30 steps), then walks to Rowan at its speed, and stops in reach, never closer than BODY
a = mk(); T.run(A, a, 29);
must(a.foe.state === 'enter' && a.foe.x === 192, `the foe stays entering for 0.5 s (got ${a.foe.state} at ${a.foe.x} after 29 steps)`);
T.run(A, a, 1); must(a.foe.state === 'approach', `after 30 steps it approaches (got ${a.foe.state})`);
T.run(A, a, 60);
must(Math.abs(a.foe.x - (192 - 20)) < 1e-6 && a.foe.y === 96, `in a second it walks 20 px (its speed) towards Rowan (got ${a.foe.x}, ${a.foe.y})`);
const wolfy = { ...T.copy(T.WOLF), moves: { ...T.WOLF.moves, reach: 30 } };
a = mk({ foe: wolfy }); let near = Infinity, closest = Infinity;
for (let i = 0; i < 600 && near > 30; i++) { A.step(a, {}); if (a.foe.state === 'approach') { closest = Math.min(closest, T.gap(a)); near = Math.min(near, T.gap(a)); } }
must(near <= 30, `the foe walks until Rowan is within its reach (closest ${near})`);
must(closest >= A.BODY, `walking, the foe never comes closer than BODY (closest ${closest})`);
const parked = mk({ foe: { ...wolfy, moves: { ...wolfy.moves, reach: 30 } } }); for (let i = 0; i < 600; i++) A.step(parked, {});
if (parked.foe.state === 'approach') must(T.gap(parked) >= A.BODY, 'it never walks into Rowan');
// Rowan cannot walk through the foe
a = mk({ foe: still, room: { ...T.ROOM, foe: [100, 96] } }); T.run(A, a, 120, () => ({ dx: 1 }));
must(T.gap(a) >= A.BODY - 1e-9, `walking into the foe he stops BODY away (gap ${T.gap(a)})`);
T.run(A, a, 60, () => ({ dx: -1 })); must(a.hero.x < 64, 'and can walk away again');
// steps are counted; the same keys give the same arena
a = mk(); T.run(A, a, 77); must(a.steps === 77, `a.steps counts the steps (got ${a.steps})`);
const keys = (i) => ({ dx: [0, 1, -1][i % 3], dy: [1, 0, -1, 0][i % 4] });
const p = mk(), q = mk(); T.run(A, p, 500, keys); T.run(A, q, 500, keys);
must(T.bare(p) === T.bare(q), 'the same arena and keys give the same arena, step for step');
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/arena.js'), 'utf8');
must(!/\bPhaser\b|\bwindow\b|\bdocument\b|performance\.now|Date\.now|Math\.random|Math\.hypot|export default/.test(src), 'core/arena.js is pure: no Phaser, window, document, clock, Math.random, Math.hypot (not exactly rounded; use Math.sqrt) or default export');
} catch (e) { failed++; console.log(`FAIL step-952: ${e && e.stack || e}`); }
console.log(failed ? 'FAIL step-952' : 'PASS step-952'); process.exit(failed ? 1 : 0);
