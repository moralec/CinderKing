// step 995 (core/arena.js, core/content.js, systems/arena.js: addendum F, the dodge roll): node plans/v2-arena-reach/tests/step-995.mjs
// Y rolls Rowan arena.dodge.px pixels over arena.dodge.time seconds: the way held, else straight away from the foe; walls stop him;
// it leaves his round alone (he may swing straight after) and the next roll waits arena.dodge.wait seconds; no shelter: only where he is when a strike lands counts (step 994). Without
// arena.dodge, Y does nothing. The data check: arena.dodge {px, time} more than 0; arena.hero.frames may have `roll`.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const pick = (rel) => fs.existsSync('plans/' + rel) ? path.resolve('plans/' + rel) : path.join(CARDS, rel);
const T = await import(pathToFileURL(pick('v2-arena-core/tests/_arena.mjs')).href);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-995: ${msg}`); } };
const J = JSON.stringify;
const dog = setTimeout(() => { console.log('FAIL step-995: no answer in 170 s'); process.exit(1); }, 170000);
let g = null;
try {
  const A = await import(pathToFileURL(path.resolve('core/arena.js')).href);
  const DODGE = { px: 40, time: 0.3, wait: 0.6 };
  const mk = (foeMoves, at, dice, extra) => A.newArena({ room: T.copy(T.ROOM), hero: T.copy(T.ROWAN),
    foe: { ...T.copy(T.RISEN), moves: { ...T.RISEN.moves, ...foeMoves } }, dice, dodge: DODGE, ...(extra || {}),
    ...{ room: { ...T.ROOM, foe: at || T.ROOM.foe } } });
  // 1. Y with nothing held: away from the foe, 40 px over 18 steps, an event `dodge`; his round untouched; the next roll waits 0.6 s
  let a = mk({ speed: 0, bold: 99 }, [120, 96], T.fake()); T.run(A, a, 31);
  const x0 = a.hero.x;
  let ev = T.run(A, a, 1, () => ({ y: true }));
  must(ev.some((e) => e.kind === 'dodge') && a.hero.state === 'roll', `Y: a dodge event and the roll state (got ${J(ev)}, ${a.hero.state})`);
  T.run(A, a, 18);
  must(a.hero.state === 'free' && Math.abs((x0 - a.hero.x) - 40) < 0.01, `the step after Y and 0.3 s more: he has rolled 40 px away from the foe (moved ${x0 - a.hero.x}, ${a.hero.state})`);
  must(a.hero.round === 0, `the roll has left his round alone (round ${a.hero.round})`);
  ev = T.run(A, a, 1, () => ({ y: true }));
  must(!ev.some((e) => e.kind === 'dodge'), `within the wait (0.6 s) no second roll (got ${J(ev)})`);
  ev = T.run(A, a, 1, () => ({ a: true }));
  must(ev.some((e) => e.kind === 'short' || e.kind === 'swing'), `straight after a roll he may swing (got ${J(ev)})`);
  T.run(A, a, 40);
  ev = T.run(A, a, 1, () => ({ y: true }));
  must(ev.some((e) => e.kind === 'dodge'), `after the wait he may roll again (got ${J(ev)}, rollWait ${a.hero.rollWait})`);
  // 2. the way held wins; walls stop him
  a = mk({ speed: 0, bold: 99 }, [120, 96], T.fake()); T.run(A, a, 31);
  const y0 = a.hero.y;
  T.run(A, a, 1, () => ({ y: true, dy: -1 })); T.run(A, a, 18);
  must(Math.abs((y0 - a.hero.y) - 40) < 0.01 && a.hero.x === 64, `Y with up held: 40 px up (moved ${y0 - a.hero.y} up, x ${a.hero.x})`);
  a = mk({ speed: 0, bold: 99 }, [120, 96], T.fake()); a.hero.x = 20; T.run(A, a, 31);
  T.run(A, a, 1, () => ({ y: true })); T.run(A, a, 18);
  must(a.hero.x === T.ROOM.wall, `a roll into the wall stops at it (x ${a.hero.x}, wall ${T.ROOM.wall})`);
  // 3. the roll out of a tell: the strike lands out of reach and misses, no die
  let d = T.fake();
  a = mk({ speed: 0, bold: 99 }, [84, 96], d); T.run(A, a, 40);
  must(a.foe.state === 'tell', `set-up: the foe's tell (state ${a.foe.state})`);
  T.run(A, a, 1, () => ({ y: true }));
  ev = T.run(A, a, 60);
  must(ev.some((e) => e.kind === 'miss' && e.by === 'foe') && !ev.some((e) => e.kind === 'roll') && d.calls.length === 0,
    `rolling away during the tell: the strike misses, no die (got ${J(ev.map((e) => e.kind))}, dice ${J(d.calls)})`);
  // 4. no shelter: a roll that ends still in reach is hit as usual
  d = T.fake([18], [4]);
  a = mk({ speed: 0, bold: 99 }, [84, 96], d, { dodge: { px: 2, time: 0.3 } }); T.run(A, a, 40);
  T.run(A, a, 1, () => ({ y: true }));
  ev = T.run(A, a, 60);
  must(ev.some((e) => e.kind === 'roll' && e.by === 'foe'), `a short roll that stays in reach: the strike rolls (got ${J(ev.map((e) => e.kind))})`);
  // 5. without dodge, Y does nothing; a bad dodge throws
  a = A.newArena({ room: T.copy(T.ROOM), hero: T.copy(T.ROWAN), foe: T.copy(T.RISEN), dice: T.fake() }); T.run(A, a, 31);
  ev = T.run(A, a, 1, () => ({ y: true }));
  must(!ev.length && a.hero.state === 'free', `no dodge in the input: Y does nothing (got ${J(ev)})`);
  for (const bad of [{ px: 0, time: 0.3 }, { px: 40, time: -1 }, { px: 40, time: 0.3, wait: -1 }, 5]) {
    let threw = false; try { mk({}, null, T.fake(), { dodge: bad }); } catch (e) { threw = true; }
    must(threw, `newArena refuses dodge ${J(bad)}`);
  }
  // 6. the data check (the engine's sample game, with an arena): arena.dodge {px, time}; arena.hero.frames may have roll
  const Ct = await import(pathToFileURL(path.resolve('core/content.js')).href);
  const ROOT = path.resolve('test/sample-game'), rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const Fl = rd('data/game.json').files;
  const ARENA = { round: 1.3, flee: 0.6, room: { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] }, hero: { speed: 90, reach: 34, swing: 0.25,
    frames: { sheet: 'assets/x.png', size: [56, 46], walk: [0, 1, 2, 3], stand: [4], wind: [5], strike: [6], hurt: [7], drink: [8] } } };
  const MOVES = { default: { speed: 40, reach: 26, enter: 0.6, tell: 0.5, recover: 0.6, bold: 4 } };
  const load = (edit) => { const bb = rd(Fl.battle); bb.arena = JSON.parse(J(ARENA)); bb.moves = JSON.parse(J(MOVES)); edit(bb.arena);
    return Ct.loadContent(async (p) => (p === Fl.battle ? JSON.parse(J(bb)) : rd(p))); };
  const err = async (edit) => { try { await load(edit); return null; } catch (x) { return x; } };
  for (const [label, edit] of [['dodge and roll frames', (A2) => { A2.dodge = { px: 40, time: 0.3, wait: 0.6 }; A2.hero.frames.roll = [9, 10, 11]; }], ['no dodge', () => {}]]) {
    const x = await err(edit); must(!x || !/dodge|roll/.test(x.message), `${label}: the dodge check passes (got ${x && x.message})`);
  }
  for (const [label, edit, field] of [['dodge px 0', (A2) => { A2.dodge = { px: 0, time: 0.3 }; }, 'arena.dodge.px'],
    ['dodge time missing', (A2) => { A2.dodge = { px: 40 }; }, 'arena.dodge.time'], ['dodge wait -1', (A2) => { A2.dodge = { px: 40, time: 0.3, wait: -1 }; }, 'arena.dodge.wait'], ['dodge a number', (A2) => { A2.dodge = 40; }, 'arena.dodge']]) {
    const x = await err(edit); must(x && x.name === 'ContentError' && x.message.includes(field), `${label}: a ContentError naming ${field} (got ${x ? x.name + ': ' + x.message : 'no error'})`);
  }
  const GAME = process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking';
  // part 2: on the screen (CinderKing, the dodge set in the live data): Y rolls, the log tells it, the view moves him
  const MAP = fs.existsSync('plans/v2-map-m1/tests/_map.mjs') ? 'plans/v2-map-m1/tests/_map.mjs' : CARDS + '/v2-map-m1/tests/_map.mjs';
  const { openGame } = await import(pathToFileURL(fs.realpathSync(MAP)).href);
  g = await openGame(GAME);
  await g.ev(`const s = __main.engine.state.seen; s.ids = s.ids || []; s.ids.push('help:arena'); __main.engine.walk.encounters(false);
    const A = __main.engine.content.battle.arena; A.dodge = { px: 40, time: 0.3, wait: 0.6 };
    if (A.hero.frames) A.hero.frames.roll = A.hero.frames.roll || [4, 5, 7];
    window.__game.actions.forceBattle('giant-rat'); return 1`);
  must(await g.waitFor('!!(window.__game.battle && window.__game.battle.arena)', 8000), 'set-up: an arena fight opens');
  await g.wait(1500);
  // he starts by the left wall: he walks out first (0.25 s, about 22 px), then rolls away from the rat, to the left
  await g.ev('window.__game.actions.arenaStep(15, { dx: 1 }); return 1');
  const out = await g.ev(`const G = window.__game, x0 = G.battle.arena.hero.x; const r = G.actions.arenaStep(20, { y: true });
    return { ok: r.ok, why: r.why, ev: (r.events || []).map((e) => e.kind), moved: x0 - r.arena.hero.x, log: r.arena.log }`);
  must(out.ok && out.ev.includes('dodge'), `on the screen: Y rolls (got ${J(out)})`);
  must(out.moved > 20 && out.moved <= 40.5, `he has rolled away from the rat, back to the wall at most 40 px (moved ${out.moved})`);
  must((out.log || []).includes('hero dodge'), `the log tells the roll (got ${J(out.log)})`);
  must(!g.errors.length, `no page errors (${J(g.errors.slice(0, 2))})`);
} catch (e) { failed++; console.log('FAIL step-995: ' + (e && e.stack || e)); }
finally { clearTimeout(dog); if (g) await g.close().catch(() => {}); }
if (failed) process.exit(1);
console.log('PASS step-995');
