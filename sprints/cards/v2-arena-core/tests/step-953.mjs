// step 953 (core/arena.js): node plans/v2-arena-core/tests/step-953.mjs   (in the build folder; exit 0 = pass)
// Attacks: Rowan's swing (committed when A is pressed in reach, or a short swing with no die), the foe's tell (committed when it
// starts), the roll through strike(), the hold while the die tumbles, the hit, the round clock, and the bold foe.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-953: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-953: ${msg}`); } };
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
try {
const T = await import(pathToFileURL(path.join(here, '_arena.mjs')).href);
const A = await load('core/arena.js'); const {makeRng} = await load('core/rng.js');
const mk = (o = {}) => A.newArena({ room: T.copy(T.ROOM), hero: T.copy(T.ROWAN), foe: T.copy(T.RISEN), dice: makeRng(1), ...o });
const foe = (moves, at) => ({ foe: { ...T.copy(T.RISEN), moves: { ...T.RISEN.moves, ...moves } }, room: { ...T.ROOM, foe: at || T.ROOM.foe } });
// a target that never attacks: it cannot reach Rowan (reach 1 < BODY) and never turns bold
const dummy = (at) => foe({ speed: 0, reach: 1, bold: 99 }, at);
must(typeof A.canPause === 'function', 'core/arena.js exports canPause');
// a short swing: no die, and the round clock holds the next swing back
let a = mk(dummy()), ev = T.run(A, a, 1, () => ({ a: true }));
must(ev.length === 1 && ev[0].kind === 'short' && a.hero.state === 'swing', `A with the foe out of reach: a short swing, event "short" (got ${J(ev)})`);
const x0 = a.hero.x; ev = ev.concat(T.run(A, a, 14, () => ({ dx: 1, a: true })));
must(a.hero.x === x0, 'during the swing (0.25 s) Rowan does not walk');
ev = ev.concat(T.run(A, a, 63, () => ({ a: true })));
must(ev.filter((e) => e.kind === 'short').length === 1 && !ev.some((e) => e.kind === 'roll'), `within his round (1.3 s, 78 steps) A gives no second swing, and a short swing rolls nothing (got ${J(ev)})`);
ev = T.run(A, a, 1, () => ({ a: true }));
must(ev.length === 1 && ev[0].kind === 'short' && a.steps === 79, `at step 79 his round is ready and A swings again (got ${J(ev)} at ${a.steps})`);
// a swing in reach: committed at the press, rolled at the end of the swing through strike(), then the hold, then the hit
let d = T.fake([14], [5]);
a = mk({ ...dummy([84, 96]), dice: d }); T.run(A, a, 2);
ev = T.run(A, a, 40, (i) => ({ a: i === 0 }));
const sw = ev.find((e) => e.kind === 'swing'), rl = ev.find((e) => e.kind === 'roll');
must(sw && rl && rl.at - sw.at === 15, `A in reach: "swing", then the roll 15 steps (0.25 s) later (got ${J(ev)})`);
must(rl && rl.by === 'hero' && rl.d20 === 15 && rl.hit === true && rl.crit === false && rl.dmg === 5, `the roll: by "hero", d20 15 (+5 against AC 8 hits), 5 damage (got ${J(rl)})`);
must(J(d.calls) === J(['int(20)', '1d8+3']), `the arena's dice are asked through strike(): int(20), then the damage (got ${J(d.calls)})`);
const hu = ev.find((e) => e.kind === 'hurt');
must(hu && hu.at - rl.at === A.HOLD && hu.who === 'foe' && hu.dmg === 5 && hu.hp === 17, `the hit lands when the hold ends (19 steps): "hurt", who "foe", 5, hp 17 (got ${J(hu)})`);
d = T.fake([14], [5]); a = mk({ ...dummy([84, 96]), dice: d }); T.run(A, a, 2);
T.run(A, a, 16, (i) => ({ a: i === 0 }));
must(a.hold === A.HOLD, `right after the roll the arena holds (a.hold ${a.hold})`);
const before = T.bare(a); T.run(A, a, A.HOLD - 1, () => ({ dx: -1, dy: 1, a: true }));
must(J({ ...JSON.parse(T.bare(a)), steps: 0, hold: 0 }) === J({ ...JSON.parse(before), steps: 0, hold: 0 }), 'during the hold nothing moves and no timer runs, whatever the keys');
T.run(A, a, 1);
must(a.foe.hp === 17 && a.foe.blink === 30 && a.foe.push && a.foe.push.dx > 0, `then the foe has 17 HP, blinks (30 steps) and is pushed away from Rowan (got ${J({ hp: a.foe.hp, blink: a.foe.blink, push: a.foe.push })})`);
const fx = a.foe.x; T.run(A, a, 9);
must(Math.abs(a.foe.x - fx - 8) < 1e-6 && a.foe.push === null, `the push is 8 px over 9 steps (moved ${a.foe.x - fx})`);
T.run(A, a, 21); must(a.foe.blink === 0, 'and the blink is over after 30 steps');
d = T.fake([0]); a = mk({ ...dummy([84, 96]), dice: d }); T.run(A, a, 2);
ev = T.run(A, a, 40, (i) => ({ a: i === 0 }));
must(ev.some((e) => e.kind === 'roll' && e.hit === false && e.dmg === 0) && !ev.some((e) => e.kind === 'hurt') && a.foe.hp === 22, `a miss: the roll says so, no "hurt", HP unchanged (got ${J(ev)})`);
d = T.fake([19], [5, 4]); a = mk({ ...dummy([84, 96]), dice: d }); T.run(A, a, 2);
ev = T.run(A, a, 40, (i) => ({ a: i === 0 }));
must(ev.some((e) => e.kind === 'roll' && e.crit) && ev.some((e) => e.kind === 'hurt' && e.crit && e.dmg === 9), `a natural 20: crit in the roll and the hurt (got ${J(ev)})`);
// the foe's tell: committed when it starts; walking away does not stop the roll
a = mk(foe({}, [100, 96]));
ev = T.run(A, a, 400, (i, x) => (x.foe.state === 'tell' ? { dx: -1 } : {}));
const tl = ev.find((e) => e.kind === 'tell'), fr = ev.find((e) => e.kind === 'roll' && e.by === 'foe');
must(tl && fr && fr.at - tl.at === 45, `the foe's tell (0.75 s, 45 steps), then its roll (got ${J(ev.slice(0, 4))})`);
must(tl && tl.bold === false, 'a plain tell says bold false');
const b = mk(foe({}, [100, 96])); let gapBefore = null, gapAt = null;
for (let i = 0; i < 400 && gapAt === null; i++) { const g = T.gap(b); const e = A.step(b, b.foe.state === 'tell' ? { dx: -1 } : {}); if (e.some((x) => x.kind === 'roll' && x.by === 'foe')) { gapBefore = g; gapAt = T.gap(b); } }
must(gapBefore > 26 && Math.abs(gapAt - A.BODY) < 1e-6, `Rowan had walked out of reach (gap ${gapBefore}) and the strike still rolled: the foe lunged to BODY from him (gap ${gapAt})`);
must(b.foe.state === 'recover', `after the strike the foe recovers (got ${b.foe.state})`);
T.run(A, b, A.HOLD + 50); must(b.foe.state === 'recover', 'it recovers for 0.85 s (51 steps), the hold not counted');
T.run(A, b, 1); must(b.foe.state === 'approach', `then approaches again (got ${b.foe.state})`);
a = mk(foe({ speed: 0, bold: 99 })); ev = T.run(A, a, 600);
must(!ev.some((e) => e.kind === 'tell' || e.kind === 'roll'), 'a foe that never has Rowan in reach never tells and never rolls');
must(a.foe.bold === false, 'nor turns bold with bold at 99 s');
// bold: 2 s without a blow, then the next tell starts from twice the reach
a = mk(foe({ speed: 0, bold: 2 }, [104, 96]));
ev = T.run(A, a, 200);
const bo = ev.find((e) => e.kind === 'bold'), bt = ev.find((e) => e.kind === 'tell');
must(bo && bo.at === 120, `40 px away (more than its reach 26, within twice it) nothing happens until 2 s pass: "bold" at step 120 (got ${J(bo)})`);
must(bt && bt.bold === true && bt.at === 121, `then a tell, bold true, from 40 px (got ${J(bt)})`);
must(ev.filter((e) => e.kind === 'bold').length === 1, 'bold is said once');
const br = ev.find((e) => e.kind === 'roll');
must(br && br.by === 'foe' && a.foe.bold === false, `after its strike the foe is not bold any more (bold ${a.foe.bold})`);
must(br && a.quiet < 200 - br.at, `the quiet count starts again at the roll (quiet ${a.quiet})`);
// the round clock: at most one settled attack per side per round (1.3 s, 78 steps), however often A is pressed
a = mk({ ...foe({}, [84, 96], undefined), hero: { ...T.copy(T.ROWAN), hp: 500, maxHp: 500 } }); a.foe.hp = 500; ev = T.run(A, a, 3000, () => ({ a: true }));   // 500 HP each: no end in 50 s
for (const side of ['hero', 'foe']) {
  const at = ev.filter((e) => e.kind === 'roll' && e.by === side).map((e) => e.at);
  must(at.length >= 5, `set-up: ${side} rolled at least 5 times in 50 s (got ${at.length})`);
  const tight = at.slice(1).map((x, i) => x - at[i]).filter((g) => g < 78);
  must(tight.length === 0, `${side}: never two rolls within 78 steps (got gaps ${J(tight)})`);
}
must(ev.some((e) => e.kind === 'hurt' && e.who === 'hero') && ev.some((e) => e.kind === 'hurt' && e.who === 'foe'), 'set-up: both were hit');
must(a.hero.hp >= 0 && a.foe.hp >= 0, 'HP never goes below 0');
// canPause: not during a tell, a hold or a swing
a = mk(foe({}, [100, 96])); must(A.canPause(a) === true, 'canPause: true at the start');
let sawTell = false, sawHold = false, sawSwing = false;
for (let i = 0; i < 400; i++) { A.step(a, { a: i === 40 }); if (a.foe.state === 'tell') { sawTell = true; must(A.canPause(a) === false, 'canPause false during the tell'); }
  if (a.hold > 0) { sawHold = true; must(A.canPause(a) === false, 'canPause false during the hold'); }
  if (a.hero.state === 'swing') { sawSwing = true; must(A.canPause(a) === false, 'canPause false during the swing'); } }
must(sawTell && sawHold && sawSwing, 'set-up: a tell, a hold and a swing were seen');
// the same seed and keys give the same events
// hit and step back does not keep the foe off: Rowan (reach 34) swings when his round is ready and walks away the rest of the time;
// against a Risen (reach 26) the foe still strikes back, at least one roll for every two of his (20 fights of 1500 steps)
const away = (x) => ({ dx: Math.sign(Math.round(x.hero.x - x.foe.x)) || 1, dy: Math.sign(Math.round(x.hero.y - x.foe.y)) });
const near = (x) => ({ dx: Math.sign(Math.round(x.foe.x - x.hero.x)), dy: Math.sign(Math.round(x.foe.y - x.hero.y)) });
const poke = (i, x) => (x.hero.round > 0 ? away(x) : T.gap(x) <= x.hero.moves.reach ? { a: true } : near(x));
let mine = 0, theirs = 0;
for (let s = 1; s <= 20; s++) {
  const x = mk({ hero: { ...T.copy(T.ROWAN), hp: 999, maxHp: 999, moves: { ...T.ROWAN.moves, reach: 34 } }, foe: { ...T.copy(T.RISEN), hp: 999 }, dice: makeRng(s) });
  for (const e of T.run(A, x, 1500, poke)) if (e.kind === 'roll') { if (e.by === 'hero') mine++; else theirs++; }
}
must(mine > 0 && theirs * 2 >= mine, `hit and step back: the Risen rolls at least once for every two of Rowan's rolls (got Rowan ${mine}, Risen ${theirs})`);
const keys = (i) => ({ dx: [0, 1, -1][i % 3], a: i % 7 === 0 });
const p = mk({ dice: makeRng(9) }), q = mk({ dice: makeRng(9) });
must(J(T.run(A, p, 2000, keys)) === J(T.run(A, q, 2000, keys)), 'the same seed and keys give the same events');
} catch (e) { failed++; console.log(`FAIL step-953: ${e && e.stack || e}`); }
console.log(failed ? 'FAIL step-953' : 'PASS step-953'); process.exit(failed ? 1 : 0);
