// step 994 (core/arena.js, systems/arena.js: addendum F, a strike decided when it lands): node plans/v2-arena-reach/tests/step-994.mjs
// The author, 9 Dec: "if you are not close enough strike always misses. And this should be for both." So that walking back does not
// beat every foe (the author's pick, 9 Dec): moves.chase, the foe walks on during its tell; moves.overreach, its strike reaches further. Rowan's swing is decided at
// its end, the foe's strike at the end of its tell: within reach then, it rolls as before; out of reach, a `miss` event, no die.
// Part 1 drives core/arena.js with scripted dice (the arena-core card's helpers); part 2 opens CinderKing and checks the screen's log.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const pick = (rel) => fs.existsSync('plans/' + rel) ? path.resolve('plans/' + rel) : path.join(CARDS, rel);
const T = await import(pathToFileURL(pick('v2-arena-core/tests/_arena.mjs')).href);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-994: ${msg}`); } };
const J = JSON.stringify;
const dog = setTimeout(() => { console.log('FAIL step-994: no answer in 170 s'); process.exit(1); }, 170000);
let g = null;
try {
  const A = await import(pathToFileURL(path.resolve('core/arena.js')).href);
  const mk = (foeMoves, at, dice) => A.newArena({ room: T.copy(T.ROOM), hero: T.copy(T.ROWAN),
    foe: { ...T.copy(T.RISEN), moves: { ...T.RISEN.moves, ...foeMoves } }, dice, ...(at ? {} : {}) , ...{ room: { ...T.ROOM, foe: at || T.ROOM.foe } } });
  const kinds = (ev) => ev.map((e) => e.kind + (e.by ? ':' + e.by : ''));
  // 1. Rowan swings in reach, the foe is gone when the swing lands: a miss, no die asked for, his round spent
  let d = T.fake([], []);
  let a = mk({ speed: 0, bold: 99 }, [84, 96], d); T.run(A, a, 31);   // past the foe's enter (0.5 s)
  let ev = T.run(A, a, 1, () => ({ a: true }));
  must(kinds(ev).includes('swing'), `set-up: A in reach starts a swing (got ${J(ev)})`);
  a.foe.x = 200;                                                       // out of reach before the swing ends
  ev = T.run(A, a, 20);
  must(kinds(ev).includes('miss:hero') && !ev.some((e) => e.kind === 'roll'), `a swing that lands out of reach: a miss event, no roll (got ${J(kinds(ev))})`);
  must(d.calls.length === 0, `no die is asked for a miss (asked ${J(d.calls)})`);
  must(a.hero.round > 0 && a.hero.state === 'free', `the miss has cost his round (round ${a.hero.round}, state ${a.hero.state})`);
  // 2. Rowan swings out of reach and the foe has come into reach when it lands: it rolls
  d = T.fake([14], [5]);
  a = mk({ speed: 0, bold: 99 }, [200, 96], d); T.run(A, a, 31);
  ev = T.run(A, a, 1, () => ({ a: true }));
  must(kinds(ev).includes('short'), `set-up: A out of reach starts a short swing (got ${J(ev)})`);
  a.foe.x = 84;
  ev = T.run(A, a, 20);
  must(ev.some((e) => e.kind === 'roll' && e.by === 'hero') && !kinds(ev).includes('miss:hero'), `a swing that lands in reach rolls (got ${J(kinds(ev))})`);
  // 3. the foe's tell starts with Rowan in reach; he is out of reach when it ends: a miss, no die; the foe recovers
  d = T.fake([], []);
  a = mk({ speed: 0, bold: 99 }, [84, 96], d); ev = T.run(A, a, 40);
  must(a.foe.state === 'tell', `set-up: the foe in reach starts its tell (state ${a.foe.state}, ${J(kinds(ev))})`);
  a.hero.x = 20;
  ev = T.run(A, a, 60);
  must(kinds(ev).includes('miss:foe') && !ev.some((e) => e.kind === 'roll'), `a strike that lands out of reach: a miss, no roll (got ${J(kinds(ev))})`);
  must(d.calls.length === 0, `no die for the foe's miss (asked ${J(d.calls)})`);
  must(['recover', 'approach'].includes(a.foe.state), `after its miss the foe recovers (state ${a.foe.state})`);
  // 4. the tell starts and Rowan stays in reach: it rolls as before
  d = T.fake([3], []);
  a = mk({ speed: 0, bold: 99 }, [84, 96], d); T.run(A, a, 40);
  ev = T.run(A, a, 60);
  must(ev.some((e) => e.kind === 'roll' && e.by === 'foe'), `a strike that lands in reach rolls (got ${J(kinds(ev))})`);
  // 5. a bold foe starts its tell from twice the reach; at its end Rowan is still beyond the reach: a miss
  d = T.fake([], []);
  a = mk({ speed: 0, bold: 0.6 }, [64 + 40, 96], d);                   // 40 px apart: beyond 26, within 52
  ev = T.run(A, a, 140);
  must(ev.some((e) => e.kind === 'tell' && e.bold) && kinds(ev).includes('miss:foe') && !ev.some((e) => e.kind === 'roll'),
    `a bold tell from twice the reach lands only in reach: here a miss (got ${J(kinds(ev))})`);
  // 6. chase: during its tell the foe keeps coming at its speed (never inside space); without chase it stands
  a = mk({ speed: 30, bold: 99, chase: true }, [96, 96], d = T.fake([3, 3, 3], [])); let fx = null;
  for (let i = 0; i < 120 && fx === null; i++) { A.step(a, {}); if (a.foe.state === 'tell') fx = a.foe.x; }
  a.hero.x -= 4; A.step(a, {}); A.step(a, {});
  must(fx !== null && a.foe.x < fx, `a foe with chase walks on during its tell (x ${fx} -> ${a.foe.x})`);
  let b = mk({ speed: 30, bold: 99 }, [96, 96], T.fake([3, 3, 3], [])); fx = null;
  for (let i = 0; i < 120 && fx === null; i++) { A.step(b, {}); if (b.foe.state === 'tell') fx = b.foe.x; }
  b.hero.x -= 4; A.step(b, {}); A.step(b, {});
  must(fx !== null && b.foe.x === fx, `without chase it stands during its tell (x ${fx} -> ${b.foe.x})`);
  // 7. overreach: Rowan just beyond the reach when the strike lands, within reach + overreach: it rolls; beyond both: a miss
  for (const [over, want] of [[10, 'roll'], [0, 'miss']]) {
    d = T.fake([3], []);
    a = mk({ speed: 0, bold: 99, overreach: over }, [84, 96], d); T.run(A, a, 40);
    must(a.foe.state === 'tell', `set-up: the tell (state ${a.foe.state})`);
    a.hero.x = a.foe.x - (a.foe.moves.reach + 5);
    ev = T.run(A, a, 60);
    must(ev.some((e) => want === 'roll' ? e.kind === 'roll' && e.by === 'foe' : e.kind === 'miss' && e.by === 'foe'),
      `5 px beyond the reach with overreach ${over}: ${want} (got ${J(kinds(ev))})`);
  }
  let threw = false; try { mk({ chase: 'yes' }, null, T.fake()); } catch (x) { threw = true; }
  must(threw, 'newArena refuses moves.chase "yes"');
  threw = false; try { mk({ overreach: -1 }, null, T.fake()); } catch (x) { threw = true; }
  must(threw, 'newArena refuses moves.overreach -1');
  // the data check: moves.chase true or false, moves.overreach 0 or more (the engine's sample game)
  const Ct = await import(pathToFileURL(path.resolve('core/content.js')).href);
  const ROOT = path.resolve('test/sample-game'), rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const Fl = rd('data/game.json').files;
  const ARENA = { round: 1.3, flee: 0.6, room: { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] }, hero: { speed: 90, reach: 34, swing: 0.25 } };
  const load = (moves) => { const bb = rd(Fl.battle); bb.arena = JSON.parse(J(ARENA)); bb.moves = { default: { speed: 40, reach: 26, enter: 0.6, tell: 0.5, recover: 0.6, bold: 4, ...moves } };
    return Ct.loadContent(async (p) => (p === Fl.battle ? JSON.parse(J(bb)) : rd(p))); };
  const err = async (m) => { try { await load(m); return null; } catch (x) { return x; } };
  let x = await err({ chase: true, overreach: 10 });
  must(!x || !/chase|overreach/.test(x.message), `moves.default chase true, overreach 10: passes (got ${x && x.message})`);
  for (const [m, field] of [[{ chase: 1 }, 'moves.default.chase'], [{ overreach: -2 }, 'moves.default.overreach']]) {
    x = await err(m); must(x && x.name === 'ContentError' && x.message.includes(field), `${J(m)}: a ContentError naming ${field} (got ${x ? x.name + ': ' + x.message : 'no error'})`);
  }
  // part 2: the screen tells a miss (CinderKing, the test hook's steps): the log line, and no page error
  const MAP = fs.existsSync('plans/v2-map-m1/tests/_map.mjs') ? 'plans/v2-map-m1/tests/_map.mjs' : CARDS + '/v2-map-m1/tests/_map.mjs';
  const { openGame } = await import(pathToFileURL(fs.realpathSync(MAP)).href);
  g = await openGame(process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking');
  await g.ev(`const s = __main.engine.state.seen; s.ids = s.ids || []; s.ids.push('help:arena'); __main.engine.walk.encounters(false);
    window.__game.actions.forceBattle('giant-rat'); return 1`);
  must(await g.waitFor('!!(window.__game.battle && window.__game.battle.arena)', 8000), 'set-up: an arena fight opens');
  await g.wait(1500);
  // Rowan swings at once, far from the rat: his swing lands out of reach
  const out = await g.ev(`const r = window.__game.actions.arenaStep(30, { a: true }); return { ok: r.ok, why: r.why, ev: (r.events || []).map((e) => e.kind + (e.by ? ':' + e.by : '')), log: r.arena && r.arena.log }`);
  must(out.ok && out.ev.includes('miss:hero'), `on the screen: a swing far from the foe is a miss event (got ${J(out)})`);
  must((out.log || []).some((l) => /hero miss/.test(l)), `the screen's log tells the miss (got ${J(out.log)})`);
  must(!g.errors.length, `no page errors (${J(g.errors.slice(0, 2))})`);
} catch (e) { failed++; console.log('FAIL step-994: ' + (e && e.stack || e)); }
finally { clearTimeout(dog); if (g) await g.close().catch(() => {}); }
if (failed) process.exit(1);
console.log('PASS step-994');
