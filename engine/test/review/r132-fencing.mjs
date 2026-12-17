// Review 132 (fight step 2, fencing; the author, 15 Dec: "I prefer to remove the free strike. We can keep it simple", advantage and
// disadvantage "should relate to your distance or what your enemy is doing", "big rolls should push the enemy further away so it's a
// game of not get pinned against the wall", "Let's do five and keep this. Let's implement"; mock-up RuDnfD1SBCSLb3wAFMy8Yo):
// on core/arena.js with CinderKing's data (core/arena-input.js arenaInput):
//  - Rowan striking a foe that recovers or winds up (its "!") rolls with advantage (two d20s, the higher kept); a bait foe on guard, with disadvantage;
//  - the foe striking Rowan while he recovers from his swing, advantage; while he hops back, disadvantage;
//  - with his back to the wall, the one struck gives advantage;
//  - a hit's push grows with how far the roll beat the AC, and the Gate Warden (weight 1.6) is pushed less than a wolf;
//  - Y hops him back straight away from the foe, from his recovery too, and his next strike waits a round;
//  - walking out of a foe's reach gives it no strike (no free strikes);
//  - the room is five screens (room.view 160, w 800) and the two never end up more than a screen apart;
//  - the wolf baits (hovers on guard, darts in, sometimes only feints); the Gate Warden presses;
//  - the simulator's careful player (fence) beats the masher against the Gate Warden at level 3.
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } else console.log('ok   ' + what); };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const A = await imp('core/arena.js'), { loadContent } = await imp('core/content.js'), { makeRng } = await imp('core/rng.js');
const { newState } = await imp('core/state.js'), { derive } = await imp('core/hero.js'), { arenaInput } = await imp('core/arena-input.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8')));
const mon = (id) => content.srd.monsters.monsters.find((m) => m.id === id);
const hero = newState(content.game, content.srd.rules).hero, d = derive(hero, content.items, content.srd.rules);
const arena = (foeId, seed = 7, dice) => A.newArena(arenaInput(content, { foeId, foe: mon(foeId), boss: foeId === 'gate-warden', hero: { hp: d.maxHp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage }, dice: dice || makeRng(seed) }, hero).input);
// dice whose d20s are fixed (int(20) gives n - 1), the rest from a seeded rng
const fixed = (d20s) => { const r = makeRng(3), q = [...d20s]; return { int: (n) => (n === 20 && q.length ? q.shift() - 1 : r.int(n)), roll: (s) => r.roll(s), next: () => r.next() }; };
const rollOf = (ev, by) => ev.find((e) => e.kind === 'roll' && e.by === by);
const stepUntil = (a, keys, test, n = 600) => { const all = []; for (let i = 0; i < n; i++) { const ev = A.step(a, typeof keys === 'function' ? keys(a) : keys); all.push(...ev); if (test(a, all)) return all; } return all; };

// the room
{ const a = arena('wolf');
  must(a.room.w === 800 && a.room.view === 160, `the room is five screens: w ${a.room.w}, view ${a.room.view}`); }

// by distance (the author, 16 Dec: "standing closer is a more likely chance of hitting (advantage) than away"): Rowan close in
// (within arena.close) strikes with advantage, two d20s, the higher kept; from the middle of his reach, one d20, recovering or not
{ const a = arena('thornreach-dead', 7, fixed([4, 17])), h = a.hero, f = a.foe;
  f.x = h.x + a.close - 3; f.y = h.y; f.state = 'recover'; f.left = 999;
  const ev = stepUntil(a, (x) => (x.steps === 0 ? { a: true } : {}), (x, all) => !!rollOf(all, 'hero'));
  const r = rollOf(ev, 'hero');
  must(a.close > 0 && r && r.edge === 'adv' && r.why === 'close' && r.d20 === 17 && r.d20s.join() === '4,17', `a swing close in: advantage, d20s 4 and 17, 17 kept (${JSON.stringify(r && { edge: r.edge, why: r.why, d20s: r.d20s, d20: r.d20 })})`); }
{ const a = arena('thornreach-dead', 7, fixed([4, 17])), h = a.hero, f = a.foe;
  f.x = h.x + h.moves.reach - 2; f.y = h.y; f.state = 'recover'; f.left = 999;
  const ev = stepUntil(a, (x) => (x.steps === 0 ? { a: true } : {}), (x, all) => !!rollOf(all, 'hero'));
  const r = rollOf(ev, 'hero');
  must(r && !r.edge && r.d20 === 4, `a swing at a recovering foe from his reach: one d20 (${JSON.stringify(r && { edge: r.edge, d20: r.d20 })})`); }

// a pressing foe, its recovery over, stands on guard (moves.guard s) before it comes again; Rowan's strike then has disadvantage
// (the author, 15 Dec: "make the positions of the enemies the best indicators")
{ const a = arena('gate-warden', 7, fixed([15, 3])), h = a.hero, f = a.foe;
  f.x = h.x + h.moves.reach - 4; f.y = h.y; f.state = 'recover'; f.left = 1; f.round = 999;
  A.step(a, {});
  must(f.state === 'guard' && f.left === Math.round(f.moves.guard * 60), `after its recovery the Warden is on guard for its guard time (${f.state} ${f.left})`);
  const ev = stepUntil(a, (x) => (x.steps === 1 ? { a: true } : {}), (x, all) => !!rollOf(all, 'hero'));
  const r = rollOf(ev, 'hero');
  must(r && r.edge === 'dis' && r.why === 'guard' && r.d20 === 3, `a swing at a foe on guard: disadvantage, the lower die (${JSON.stringify(r && { edge: r.edge, why: r.why, d20: r.d20 })})`); }

// Rowan strikes a foe winding up (its "!") from his reach: one d20 (16 Dec: the wind-up no longer gives advantage)
{ const a = arena('thornreach-dead', 7, fixed([3, 12])), h = a.hero, f = a.foe;
  f.x = h.x + h.moves.reach - 2; f.y = h.y; f.state = 'tell'; f.left = 999; f.round = 999;
  const ev = stepUntil(a, (x) => (x.steps === 0 ? { a: true } : {}), (x, all) => !!rollOf(all, 'hero'));
  const r = rollOf(ev, 'hero');
  must(r && !r.edge && r.d20 === 3, `a swing at a foe winding up, from his reach: one d20 (${JSON.stringify(r && { edge: r.edge, why: r.why, d20: r.d20 })})`); }

// Rowan strikes a bait foe on guard: disadvantage
{ const a = arena('wolf', 7, fixed([15, 6])), h = a.hero, f = a.foe;
  f.x = h.x + h.moves.reach - 4; f.y = h.y; f.state = 'hover'; f.wait = 999; f.round = 999;
  const ev = stepUntil(a, (x) => (x.steps === 0 ? { a: true } : {}), (x, all) => !!rollOf(all, 'hero'));
  const r = rollOf(ev, 'hero');
  must(r && r.edge === 'dis' && r.why === 'guard' && r.d20 === 6, `a swing at a wolf on guard: disadvantage, the lower kept (${JSON.stringify(r && { edge: r.edge, d20s: r.d20s, d20: r.d20 })})`); }

// the foe strikes Rowan close in: advantage (as his own); while he hops back: disadvantage
{ const a = arena('thornreach-dead'), h = a.hero, f = a.foe;
  f.x = h.x + a.close - 3; f.y = h.y; h.state = 'recover'; h.left = 999; f.state = 'tell'; f.left = 1; f.round = 99;
  const r = rollOf(A.step(a, {}), 'foe');
  must(r && r.edge === 'adv' && r.why === 'close', `its strike close in: advantage (${JSON.stringify(r && [r.edge, r.why])})`); }
{ const a = arena('thornreach-dead'), h = a.hero, f = a.foe;
  f.x = h.x + f.moves.reach - 2; f.y = h.y; h.state = 'roll'; h.left = 999; h.roll = { dx: 0, dy: 0 }; f.state = 'tell'; f.left = 1; f.round = 99;
  const r = rollOf(A.step(a, {}), 'foe');
  must(r && r.edge === 'dis' && r.why === 'hopping', `its strike while he hops back: disadvantage (${JSON.stringify(r && r.edge)})`); }

// back to the wall: the one struck gives advantage
{ const a = arena('thornreach-dead'), h = a.hero, f = a.foe;
  h.x = a.room.wall + 6; f.x = h.x + f.moves.reach - 2; f.y = h.y; f.state = 'tell'; f.left = 1; f.round = 99;
  const r = rollOf(A.step(a, {}), 'foe');
  must(A.cornered(a, h) && r && r.edge === 'adv' && r.why === 'cornered', `Rowan with his back to the wall: the foe's advantage (${JSON.stringify(r && r.edge)})`); }

// the push grows with the roll; the Gate Warden is pushed less
const pushOf = (foeId, d20) => {
  const a = arena(foeId, 7, fixed([d20])), h = a.hero, f = a.foe;
  f.x = h.x + h.moves.reach - 4; f.y = h.y; f.state = 'approach'; f.round = 999;
  const ev = stepUntil(a, (x) => (x.steps === 0 ? { a: true } : {}), (x, all) => all.some((e) => e.kind === 'hurt' || (e.kind === 'roll' && !e.hit)));
  const hurt = ev.find((e) => e.kind === 'hurt');
  return hurt ? hurt.push : null;
};
{ const small = pushOf('thornreach-dead', 14), big = pushOf('thornreach-dead', 19), crit = pushOf('thornreach-dead', 20);
  must(small !== null && big !== null && crit !== null && small < big && big < crit, `bigger rolls push further: d20 14 ${small} px, 19 ${big} px, a critical ${crit} px`);
  const w = pushOf('wolf', 19), g = pushOf('gate-warden', 19);
  must(w !== null && g !== null && g < w, `the Gate Warden (weight 1.6) is pushed less than a wolf by the same roll: ${g} against ${w} px`); }

// Y hops him back, from his recovery too; his next strike waits a round
{ const a = arena('thornreach-dead'), h = a.hero, f = a.foe;
  f.x = h.x + 40; f.y = h.y; f.state = 'approach'; f.round = 999; h.state = 'recover'; h.left = 30;
  const x0 = h.x, ev = A.step(a, { y: true });
  must(ev.some((e) => e.kind === 'dodge') && h.state === 'roll', 'Y from his recovery hops him');
  stepUntil(a, {}, () => h.state !== 'roll');
  must(h.x < x0 - 20, `the hop takes him back from the foe: ${Math.round(x0 - h.x)} px`);
  must(h.round > 0, `his next strike waits after the hop (round ${h.round} steps left)`);
  const ev2 = A.step(a, { a: true });
  must(!ev2.some((e) => e.kind === 'swing' || e.kind === 'short'), 'A right after the hop does not swing'); }

// walking out of a foe's reach gives it no strike
{ const a = arena('thornreach-dead'), h = a.hero, f = a.foe;
  f.x = h.x + f.moves.reach - 4; f.y = h.y; f.state = 'approach'; f.round = 60;
  const ev = stepUntil(a, { dx: -1 }, () => false, 50);
  must(!rollOf(ev, 'foe') && !ev.some((e) => e.kind === 'tell'), 'walking away from a foe that is not striking gives it no strike'); }

// never more than a screen apart
{ const a = arena('thornreach-dead'), h = a.hero, f = a.foe;
  f.state = 'approach'; f.round = 99999; f.moves.speed = 0;
  stepUntil(a, { dx: -1 }, () => false, 900);
  must(Math.abs(f.x - h.x) <= a.room.view - 28 + 0.01, `walking away, he stays within a screen of the foe: ${Math.round(Math.abs(f.x - h.x))} px apart`); }

// the wolf baits: it hovers on guard and darts in, and sometimes only feints; the Gate Warden presses
{ let hovered = 0, feints = 0, bites = 0;
  for (let s = 1; s <= 10; s++) {
    const a = arena('wolf', s * 31);
    for (let i = 0; i < 1800 && !a.over; i++) { const ev = A.step(a, {}); if (a.foe.state === 'hover') hovered++; for (const e of ev) { if (e.kind === 'feint') feints++; if (e.kind === 'roll' && e.by === 'foe') bites++; } }
  }
  must(hovered > 0 && feints > 0 && bites > 0, `the wolf hovers (${hovered} steps), feints (${feints}) and bites (${bites})`);
  const a = arena('gate-warden'); let hov = 0;
  for (let i = 0; i < 600 && !a.over; i++) { A.step(a, {}); if (a.foe.state === 'hover' || a.foe.state === 'out') hov++; }
  must(hov === 0 && a.foe.moves.style === 'press', 'the Gate Warden never hovers: it presses'); }

// careful beats mashing against the Gate Warden
{ let out = '';
  try { out = execFileSync('node', ['tools/arena/sim.mjs', '--gear', '--level', '3', '--n', '100', '--bots', 'fence,mash', '--foes', 'gate-warden'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { out = ''; }
  const m = out.match(/fence\s+(\d+)%\s+mash\s+(\d+)%/);
  must(m && +m[1] >= 80 && +m[1] > +m[2] + 25, `the simulator, Gate Warden at level 3: careful ${m && m[1]}%, mashing ${m && m[2]}%`); }

console.log(ok ? 'PASS r132-fencing' : 'FAIL r132-fencing');
process.exit(ok ? 0 : 1);
