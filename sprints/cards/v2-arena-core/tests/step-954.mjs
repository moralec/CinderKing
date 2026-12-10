// step 954 (core/arena.js): node plans/v2-arena-core/tests/step-954.mjs   (in the build folder; exit 0 = pass)
// A draught costs Rowan a round, Run is a roll (none against a boss), neither during a tell, and the fight ends won, lost or fled.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-954: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-954: ${msg}`); } };
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
try {
const T = await import(pathToFileURL(path.join(here, '_arena.mjs')).href);
const A = await load('core/arena.js'); const {makeRng} = await load('core/rng.js');
const mk = (o = {}) => A.newArena({ room: T.copy(T.ROOM), hero: T.copy(T.ROWAN), foe: T.copy(T.RISEN), dice: makeRng(1), ...o });
const foe = (moves, at, more) => ({ foe: { ...T.copy(T.RISEN), ...(more || {}), moves: { ...T.RISEN.moves, ...moves } }, room: { ...T.ROOM, foe: at || T.ROOM.foe } });
const dummy = (at, more) => foe({ speed: 0, reach: 1, bold: 99 }, at, more);
// a draught: heals, then Rowan stands for one round (78 steps), not walking or swinging
let a = mk(dummy()); a.hero.hp = 5;
let ev = T.run(A, a, 1, () => ({ drink: 7 }));
must(ev.length === 1 && ev[0].kind === 'drink' && ev[0].heal === 7 && ev[0].hp === 12 && a.hero.hp === 12, `a draught of 7 at 5/20: "drink", heal 7, hp 12 (got ${J(ev)})`);
must(a.hero.state === 'still', `then he stands still (got ${a.hero.state})`);
const x0 = a.hero.x; ev = T.run(A, a, 77, () => ({ dx: 1, a: true }));
must(a.hero.x === x0 && !ev.some((e) => e.kind === 'short' || e.kind === 'swing'), 'for the rest of the round he neither walks nor swings');
T.run(A, a, 1); must(a.hero.state === 'free', `after 78 steps he is free (got ${a.hero.state})`);
T.run(A, a, 10, () => ({ dx: 1 })); must(a.hero.x > x0, 'and walks again');
a = mk(dummy()); a.hero.hp = 18; ev = T.run(A, a, 1, () => ({ drink: 7 }));
must(ev[0] && ev[0].heal === 2 && a.hero.hp === 20, `a draught never heals above max HP (got ${J(ev)})`);
must(throws(() => A.step(mk(dummy()), { drink: -1 }), /drink/), 'a draught of -1 throws naming "drink"');
must(throws(() => A.step(mk(dummy()), { drink: 2.5 }), /drink/), 'a draught that is not a whole number throws');
// a strike committed while he drinks still rolls
a = mk(foe({}, [84, 96]));
ev = T.run(A, a, 400, (i, x) => (x.foe.state === 'tell' && x.hero.state === 'free' && !x._drank ? (x._drank = true, { drink: 3 }) : {}));
must(!ev.some((e) => e.kind === 'drink'), 'B is not open during a tell: a draught asked during the tell is not drunk');
a = mk(foe({}, [84, 96])); a.hero.hp = 10;
ev = T.run(A, a, 31, (i) => (i === 29 ? { drink: 3 } : {}));
must(ev.some((e) => e.kind === 'drink'), 'set-up: he drinks just before the foe starts its tell');
ev = T.run(A, a, 200);
const t = ev.find((e) => e.kind === 'tell'), r = ev.find((e) => e.kind === 'roll' && e.by === 'foe');
must(t && r && a.hero.state !== 'swing', `while he stands drinking the foe's tell and strike go ahead (got ${J(ev.slice(0, 3))})`);
// Run: a roll on the arena's dice against flee; none against a boss; not during a tell
a = mk({ ...dummy(), dice: T.fake([], [], [0.59]) }); ev = T.run(A, a, 1, () => ({ run: true }));
must(J(ev) === J([{ kind: 'over', result: 'fled', at: 1 }]) && a.over === 'fled', `Run with next() 0.59 < 0.6 gets away: "over" fled (got ${J(ev)})`);
must(A.step(a, { dx: 1 }).length === 0 && a.steps === 1, 'after the end step() does nothing and returns no events');
a = mk({ ...dummy(), dice: T.fake([], [], [0.6]) }); ev = T.run(A, a, 1, () => ({ run: true }));
must(J(ev) === J([{ kind: 'run_fail', at: 1 }]) && a.over === null && a.hero.state === 'still', `Run with next() 0.6 fails: "run_fail", he stands a round (got ${J(ev)})`);
a = mk({ ...dummy(), dice: T.fake([], [], [0.1]), flee: 0.05 }); ev = T.run(A, a, 1, () => ({ run: true }));
must(ev[0] && ev[0].kind === 'run_fail', 'the flee chance comes from newArena\'s flee');
a = mk({ ...dummy(), dice: T.fake(), boss: true }); ev = T.run(A, a, 1, () => ({ run: true }));
must(J(ev) === J([{ kind: 'no_run', at: 1 }]) && a.over === null && a.hero.state === 'free', `against a boss Run is "no_run": no roll, no lost round (got ${J(ev)})`);
// the end: the foe at 0 is won, Rowan at 0 is lost
a = mk({ ...dummy([84, 96], { hp: 4 }), dice: T.fake([14], [5]) }); T.run(A, a, 2);
ev = T.run(A, a, 60, (i) => ({ a: i === 0 }));
const ov = ev.find((e) => e.kind === 'over');
must(ov && ov.result === 'won' && a.over === 'won' && a.foe.state === 'dead' && a.foe.hp === 0, `a 5-damage hit on a 4 HP foe: "over" won, the foe dead at 0 HP (got ${J(ev)})`);
must(ov && ev.indexOf(ov) === ev.findIndex((e) => e.kind === 'hurt') + 1, 'the end comes right after the hurt');
must(A.canPause(a) === false, 'canPause is false after the end');
const hard = foe({}, [84, 96], { attacks: [{ bonus: 20, damage: '30' }] });
a = mk(hard); ev = T.run(A, a, 400);
must(a.over === 'lost' && a.hero.hp === 0 && ev[ev.length - 1].kind === 'over' && ev[ev.length - 1].result === 'lost', `a foe that hits for 30: "over" lost at 0 HP (got ${a.over}, ${a.hero.hp})`);
// whole fights: a simple policy (walk to the foe, A in reach, drink 3 draughts below 8 HP) always ends, the same way for the same seed
const policy = (i, x) => { const g = T.gap(x); if (x.hero.hp < 8 && x._pots > 0 && A.canPause(x)) { x._pots--; return { drink: 7 }; }
  if (g <= x.hero.moves.reach) return { a: true }; const dx = Math.sign(Math.round(x.foe.x - x.hero.x)), dy = Math.sign(Math.round(x.foe.y - x.hero.y)); return { dx, dy }; };
const tally = { won: 0, lost: 0 };
for (const [name, F] of [['Risen', T.RISEN], ['Wolf', T.WOLF]]) for (let s = 1; s <= 100; s++) {
  const x = A.newArena({ room: T.copy(T.ROOM), hero: T.copy(T.ROWAN), foe: T.copy(F), dice: makeRng(s) }); x._pots = 3;
  T.run(A, x, 6000, policy);
  if (!x.over) { must(false, `${name} seed ${s}: the fight did not end in 100 s`); continue; }
  tally[x.over]++;
  if (s <= 10) { const y = A.newArena({ room: T.copy(T.ROOM), hero: T.copy(T.ROWAN), foe: T.copy(F), dice: makeRng(s) }); y._pots = 3; T.run(A, y, 6000, policy);
    must(y.over === x.over && y.steps === x.steps && y.hero.hp === x.hero.hp, `${name} seed ${s}: the same seed ends the same way at the same step`); }
}
must(tally.won > 150, `with the policy Rowan wins most of 200 fights against a Risen and a wolf (got ${J(tally)})`);
} catch (e) { failed++; console.log(`FAIL step-954: ${e && e.stack || e}`); }
console.log(failed ? 'FAIL step-954' : 'PASS step-954'); process.exit(failed ? 1 : 0);
