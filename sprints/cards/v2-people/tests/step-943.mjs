// step 943 (systems/people.js: a place is a spawn point, and the wanderers' steps): node plans/v2-people/tests/step-943.mjs (build folder;
// exit 0 = pass). Design docs/designs/behaviour-pieces/DESIGN.md D6, D7 (approved 1 Dec). createPeople(engine) gives apply(list,
// entering), settle(who), moving() and wanderers(). With a clock the test moves and stand-in actors (tests/_people.mjs peopleEngine, map
// "yard", zone "pen"): standing people are put again on each apply; a wanderer is not, unless new, changed, or the map is entered; it
// steps only inside its zone, onto free cells (never the door, the solid cell, the exit cell, the hero's or the faced cell), never while
// the walk is busy, a script runs or another mode is on top; the pause is drawn from cast.json wander.pause_ms; settle resolves at
// the end of the step; leaving the map stops it; the same seed walks the same steps. Node only.
import fs from 'node:fs'; import path from 'node:path';
import { use, peopleEngine } from './_people.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-943: ${msg}`); } };
const J = (x) => JSON.stringify(x);
const dog = setTimeout(() => { console.log('FAIL step-943: no answer in 120 s'); process.exit(1); }, 120000);
try {
  const P = await use('systems/people.js');
  const { zoneCells } = await use('core/wander.js');
  const { doorAt, exitAt, kindAt } = await use('core/tiled.js');
  must(typeof P.createPeople === 'function', 'systems/people.js exports createPeople');
  const LO = 400, HI = 900, MS = 180;
  const W = (over = {}) => ({ who: 'walker', x: 3, y: 3, facing: 'down', pose: null, walk: { wander: 'pen' }, ...over });
  const stand = (over = {}) => ({ who: 'stander', x: 6, y: 4, facing: 'left', pose: null, ...over });
  const stepsOf = (e) => e.log.filter((l) => l.startsWith('step walker'));

  // ---- standing people: put again on every apply, as setPlaces did
  let e = await peopleEngine({ lo: LO, hi: HI, walkMs: MS });
  let pp = P.createPeople(e); e.people = pp;
  await pp.apply([stand()]);
  e.actors.face('stander', 'up'); e.pos.stander.x = 5;
  await pp.apply([stand()]);
  must(J(e.pos.stander) === J({ x: 6, y: 4, facing: 'left' }), `a standing person is put on their place again on each apply (at ${J(e.pos.stander)})`);
  must(pp.wanderers().length === 0, 'a standing person has no wander loop');

  // ---- a wanderer: put when new, then keeps its live cell; walks inside its zone
  e = await peopleEngine({ lo: LO, hi: HI, walkMs: MS }); pp = P.createPeople(e); e.people = pp;
  await pp.apply([W(), stand()]);
  must(J(e.pos.walker) === J({ x: 3, y: 3, facing: 'down' }) && J(pp.wanderers()) === '["walker"]', `a new wanderer is put on its spot and walks (at ${J(e.pos.walker)}, wanderers ${J(pp.wanderers())})`);
  await e.advance(HI + MS + 5);
  const moved = stepsOf(e).length;
  must(moved === 1, `one step after the first pause (steps: ${J(stepsOf(e))})`);
  const live = { ...e.pos.walker };
  await pp.apply([W(), stand()]);
  must(J(e.pos.walker) === J(live), `an apply with the same entry leaves the wanderer on its live cell ${J(live)} (at ${J(e.pos.walker)})`);
  must(e.log.some((l) => l.startsWith('setPlaces') && l.includes(`walker@${live.x},${live.y},${live.facing}`)), 'and the people are still put through actors.setPlaces (the wanderer at its live cell)');
  // a changed entry puts it on the new spot
  await pp.apply([W({ x: 1, y: 3 }), stand()]);
  must(e.pos.walker.x === 1 && e.pos.walker.y === 3, `a changed place entry puts the wanderer on the new spot (at ${J(e.pos.walker)})`);
  // entering puts it back
  await e.advance(3 * (HI + MS));
  await pp.apply([W({ x: 1, y: 3 }), stand()], true);
  must(e.pos.walker.x === 1 && e.pos.walker.y === 3, `entering the map puts the wanderer on its spot (at ${J(e.pos.walker)})`);
  // no longer listed: gone, its loop stopped
  await pp.apply([stand()]);
  must(!e.pos.walker && pp.wanderers().length === 0, `a wanderer with no place leaves, and stops walking (at ${J(e.pos.walker)}, wanderers ${J(pp.wanderers())})`);
  const after = stepsOf(e).length; await e.advance(3 * HI);
  must(stepsOf(e).length === after, 'no step after it left');

  // ---- 300 steps: inside the zone, on free cells, never the hero's or the faced cell; pauses in the range; settle; moving
  e = await peopleEngine({ lo: LO, hi: HI, walkMs: MS }); pp = P.createPeople(e); e.people = pp;
  const map = e.map.current(), pen = new Set(zoneCells(map, 'pen').map((c) => c.x + ',' + c.y));
  await pp.apply([W()]);   // the hero is off the map here: nothing boxes the wanderer in, so every pause ends in a step
  let bad = [], settled = [], movingSeen = 0, notMovingSeen = 0;
  for (let k = 0; k < 300; k++) {
    const n = stepsOf(e).length;
    let guard = 0;
    while (stepsOf(e).length === n && guard++ < 3 * HI) { await e.advance(1); if (pp.moving()) movingSeen++; else notMovingSeen++; }
    const p = e.pos.walker, start = e.now();
    if (!pen.has(p.x + ',' + p.y)) bad.push(`out of the zone at ${p.x},${p.y}`);
    if (kindAt(map, p.x, p.y) !== 'walk') bad.push(`on a ${kindAt(map, p.x, p.y)} cell at ${p.x},${p.y}`);
    if (doorAt(map, p.x, p.y) || exitAt(map, p.x, p.y)) bad.push(`on a door or exit at ${p.x},${p.y}`);
    if (k % 25 === 0) { let t = null; pp.settle('walker').then(() => { t = e.now(); }); await e.advance(MS + 2); settled.push(t === null ? 'never' : t - start); }
  }
  must(bad.length === 0, `300 steps: never out of the zone, never on a solid, door or exit cell (${bad.slice(0, 4).join('; ')})`);
  must(settled.every((t) => t === MS), `settle resolves when the step ends, ${MS} ms after it began (got ${J(settled)})`);
  must(movingSeen > 0 && notMovingSeen > 0, `moving() is true mid-step and false between steps (${movingSeen} / ${notMovingSeen} ms)`);
  const st = e.log.filter((l) => l.startsWith('step walker')).length;
  must(st >= 300, `the wanderer stepped 300 times (${st})`);
  // pauses: between the end of a step and the next, or from apply to the first, in [LO, HI]
  const t = e.log.filter((l) => /^(step|stepped) walker/.test(l)).map((l) => [l.startsWith('step ') ? 's' : 'e', +l.match(/at (\d+)/)[1]]);
  const gaps = []; for (let i = 1; i < t.length; i++) if (t[i][0] === 's' && t[i - 1][0] === 'e') gaps.push(t[i][1] - t[i - 1][1]);
  must(gaps.length > 100 && gaps.every((g) => g >= LO && g <= HI + 1), `every pause lies in cast.json wander.pause_ms [${LO}, ${HI}] (${gaps.length} pauses, ${Math.min(...gaps)}..${Math.max(...gaps)} ms)`);
  must(new Set(gaps).size > 10, 'the pauses are drawn, not one number');

  // ---- the faced cell: a wanderer in front of the hero stays; never steps onto the hero or the cell he faces
  e = await peopleEngine({ lo: LO, hi: HI, walkMs: MS }); pp = P.createPeople(e); e.people = pp;
  e.pos[e.hero] = { x: 3, y: 2, facing: 'down' };   // he faces 3,3
  await pp.apply([W()]);
  await e.advance(10 * (HI + MS));
  must(stepsOf(e).length === 0 && e.pos.walker.x === 3 && e.pos.walker.y === 3, `a wanderer on the cell the hero faces does not step out of it (steps ${J(stepsOf(e))})`);
  e.pos[e.hero] = { x: 4, y: 1, facing: 'down' };   // he faces 4,2
  let onto = [];
  for (let k = 0; k < 60; k++) {
    // now and then the hero turns, and stands on another cell of the zone, so his cell and the one he faces move about
    if (k % 6 === 5) { const h = e.pos[e.hero], p = e.pos.walker, c = [[4, 1], [3, 2], [5, 3], [1, 2]].find(([x, y]) => !(x === p.x && y === p.y) && !(x === h.x && y === h.y));
      h.x = c[0]; h.y = c[1]; h.facing = ['down', 'right', 'left', 'up'][(k / 6 | 0) % 4]; }
    const n = stepsOf(e).length; let guard = 0;
    while (stepsOf(e).length === n && guard++ < 3 * HI) await e.advance(1);
    const p = e.pos.walker, h = e.pos[e.hero], f = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[h.facing];
    if ((p.x === h.x && p.y === h.y) || (p.x === h.x + f[0] && p.y === h.y + f[1] && stepsOf(e).length > n)) onto.push(`${p.x},${p.y} (hero ${h.x},${h.y} ${h.facing})`);
    await e.advance(MS);
  }
  must(onto.length === 0, `60 tries: never onto the hero's cell or the cell he faces (${onto.join(' ')})`);

  // ---- no step while the walk is busy, a script runs, or another mode is on top
  for (const [what, set, unset] of [['the walk is busy', (x) => { x.walkBusy = true; }, (x) => { x.walkBusy = false; }],
    ['a script runs', (x) => { x.running = true; }, (x) => { x.running = false; }],
    ['a page is on top', (x) => { x.top = 'page:menu'; }, (x) => { x.top = 'walk'; }],
    ['no mode is pushed (New game)', (x) => { x.top = null; }, (x) => { x.top = 'walk'; }]]) {
    e = await peopleEngine({ lo: LO, hi: HI, walkMs: MS }); pp = P.createPeople(e); e.people = pp;
    set(e); await pp.apply([W()]);
    await e.advance(6 * HI);
    must(stepsOf(e).length === 0, `no step while ${what} (steps ${J(stepsOf(e))})`);
    unset(e); await e.advance(2 * HI + MS);
    must(stepsOf(e).length > 0, `it steps again once that is over (${what})`);
  }

  // ---- leaving the map stops the wanderers; the same seed walks the same steps
  e = await peopleEngine({ lo: LO, hi: HI, walkMs: MS }); pp = P.createPeople(e); e.people = pp;
  await pp.apply([W()]); await e.advance(4 * HI);
  const hall = await (await use('core/content.js')).loadMap(e.content, 'sample-hall', async (p) => JSON.parse(fs.readFileSync(path.join('test/sample-game', p), 'utf8')));
  e.setMap(hall); await pp.apply([]);
  const k0 = stepsOf(e).length; await e.advance(4 * HI);
  must(stepsOf(e).length === k0 && pp.wanderers().length === 0, 'after the map is left, the wanderer takes no more steps');
  const walkOf = async () => { const x = await peopleEngine({ lo: LO, hi: HI, walkMs: MS }); const q = P.createPeople(x); x.people = q; await q.apply([W()]); await x.advance(20 * HI); return stepsOf(x); };
  const a = await walkOf(), b = await walkOf();
  must(a.length > 10 && J(a) === J(b), `the same map and wanderer walk the same steps at the same times (${a.length} steps)`);

  // ---- no wander pause in the cast: the apply stops, naming it
  e = await peopleEngine({ wander: false }); pp = P.createPeople(e); e.people = pp;
  let r = ''; try { await pp.apply([W()]); r = 'no error'; } catch (x) { r = /pause_ms/.test(x.message) ? '' : x.message; }
  must(!r, `a wanderer with no cast.json wander.pause_ms: apply throws naming it (${r})`);
  r = ''; try { await pp.apply([stand()]); } catch (x) { r = x.message; }
  must(!r, `with no wanderer, the cast needs no wander (${r})`);

  // ---- the file
  const src = fs.readFileSync(path.resolve('systems/people.js'), 'utf8'), code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  must(!/\b(Phaser|window|document)\b/.test(code) && !/export\s+default/.test(code), 'systems/people.js: named exports only, no Phaser, window or document');
  must(/from\s+'\.\.\/core\/wander\.js'/.test(src) && /from\s+'\.\.\/core\/rng\.js'/.test(src) && !/engine\.rng\b/.test(code), "systems/people.js uses core/wander.js and its own core/rng.js, never engine.rng (battle rolls do not change)");
  must(!/\b\d{3,}\b/.test(code), 'no time is written in systems/people.js (the pause is cast.json\'s, the step config.js\'s)');
} catch (e) { failed++; console.log(`FAIL step-943: threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); }
clearTimeout(dog);
console.log(failed ? `step-943: ${failed} check(s) failed` : 'step-943: all checks pass');
process.exit(failed ? 1 : 0);
