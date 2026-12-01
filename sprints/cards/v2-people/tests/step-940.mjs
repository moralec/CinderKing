// step 940 (core/wander.js: where a wandering person may step next): node plans/v2-people/tests/step-940.mjs (build folder; exit 0 = pass)
// Design docs/designs/behaviour-pieces/DESIGN.md D6, D8 (approved 1 Dec). seedFor(mapId, who) is the 32-bit FNV-1a hash of
// `<map id>#<who>`; zoneCells(map, name) gives a zone's cells once each; nextStep(me, zoneCells, isFree, heroCell, facedCell, rng)
// draws one free way inside the zone, never onto the hero's cell or the cell he faces, never out of the cell he faces, and gives null
// when boxed in. 10,000 steps on a map made here (tests/_people.mjs "yard", with a hero walking at random beside the wanderer).
// Node only, no engine object, no drawing.
import fs from 'node:fs'; import path from 'node:path';
import { yardTmj, use } from './_people.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-940: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
  const W = await use('core/wander.js');
  const { makeRng } = await use('core/rng.js');
  const { parseMap, kindAt, doorAt, exitAt } = await use('core/tiled.js');
  for (const n of ['seedFor', 'zoneCells', 'nextStep']) must(typeof W[n] === 'function', `core/wander.js exports ${n}`);

  // ---- seedFor: FNV-1a of "<map id>#<who>", fixed numbers
  must(W.seedFor('sample-hall', 'keeper-wren') === 3816464693, `seedFor("sample-hall", "keeper-wren") is 3816464693 (got ${W.seedFor('sample-hall', 'keeper-wren')})`);
  must(W.seedFor('yard', 'walker') === W.seedFor('yard', 'walker') && W.seedFor('ways', 'walker') === 3569762360, `seedFor("ways", "walker") is 3569762360 (got ${W.seedFor('ways', 'walker')})`);
  must(W.seedFor('yard', 'walker') !== W.seedFor('yard', 'other'), 'two wanderers of one map have two seeds');
  must(Number.isInteger(W.seedFor('a', 'b')) && W.seedFor('a', 'b') >= 0, 'a seed is a whole number, not negative (core/rng.js makeRng takes it)');

  // ---- zoneCells: the zone's rectangles, each cell once
  const m = parseMap(yardTmj());
  const cells = W.zoneCells(m, 'pen');
  const keys = cells.map((c) => c.x + ',' + c.y);
  must(new Set(keys).size === keys.length, 'zoneCells gives each cell once (the two rectangles of "pen" overlap)');
  must(keys.length === 22, `zone "pen" (5 x 4 at 1,0..5,3 and 3 x 1 at 5,3..7,3, sharing one cell) has 22 cells (got ${keys.length}: ${keys.join(' ')})`);
  let r = ''; try { W.zoneCells(m, 'nowhere'); r = 'no error'; } catch (e) { r = /yard.*nowhere/.test(e.message) ? '' : e.message; }
  must(!r, `zoneCells of a missing zone throws naming the map and the zone (${r})`);

  // ---- 10,000 steps: never out of the zone, never onto a solid, door, exit, hero or faced cell, never out of the faced cell
  const run = (seed) => {
    const rng = makeRng(seed), heroRng = makeRng(7);
    const me = { x: 3, y: 2 }, hero = { x: 6, y: 2, facing: 'left' }, steps = [];
    const V = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const solidAt = (x, y) => kindAt(m, x, y) !== 'walk';
    const isFree = (x, y) => !solidAt(x, y) && !doorAt(m, x, y) && !exitAt(m, x, y) && !(x === me.x && y === me.y);
    let bad = 0, stayedOnFaced = 0, onFaced = 0;
    for (let i = 0; i < 10000; i++) {
      // the hero takes a random step or turn (never onto the wanderer), so his cell and the cell he faces move about the zone
      const hw = ['up', 'down', 'left', 'right'][heroRng.int(4)], [hx, hy] = V[hw];
      hero.facing = hw;
      if (!solidAt(hero.x + hx, hero.y + hy) && !(hero.x + hx === me.x && hero.y + hy === me.y) && heroRng.int(2)) { hero.x += hx; hero.y += hy; }
      const faced = { x: hero.x + V[hero.facing][0], y: hero.y + V[hero.facing][1] };
      const was = { ...me };
      const w = W.nextStep(me, cells, isFree, { x: hero.x, y: hero.y }, faced, rng);
      steps.push(w);
      if (was.x === faced.x && was.y === faced.y) { onFaced++; if (w !== null) bad++; else stayedOnFaced++; continue; }
      if (w === null) continue;
      if (!V[w]) { bad++; continue; }
      const to = { x: was.x + V[w][0], y: was.y + V[w][1] };
      const why = !keys.includes(to.x + ',' + to.y) ? 'out of the zone' : solidAt(to.x, to.y) ? 'onto a solid cell' : doorAt(m, to.x, to.y) ? 'onto a door'
        : exitAt(m, to.x, to.y) ? 'onto an exit' : (to.x === hero.x && to.y === hero.y) ? "onto the hero's cell" : (to.x === faced.x && to.y === faced.y) ? 'onto the faced cell' : '';
      if (why) { if (bad < 5) console.log(`  step ${i}: ${J(was)} ${w} goes ${why}`); bad++; continue; }
      me.x = to.x; me.y = to.y;
    }
    return { steps, bad, onFaced, stayedOnFaced };
  };
  const a = run(W.seedFor('yard', 'walker'));
  must(a.bad === 0, `10,000 steps: none leaves the zone or lands on a solid, door, exit, hero or faced cell, none leaves the faced cell (${a.bad} bad)`);
  must(a.steps.filter((s) => s !== null).length > 3000, `the wanderer does move (${a.steps.filter((s) => s !== null).length} of 10,000 draws are steps)`);
  must(a.onFaced > 0 && a.stayedOnFaced === a.onFaced, `the faced-cell case was met (${a.onFaced} times) and each time the wanderer stayed`);
  const b = run(W.seedFor('yard', 'walker'));
  must(J(a.steps) === J(b.steps), 'the same seed gives the same 10,000 steps');
  const c = run(W.seedFor('yard', 'other'));
  must(J(a.steps) !== J(c.steps), 'another seed gives other steps');

  // ---- boxed in: no step
  const one = [{ x: 3, y: 2 }];
  must(W.nextStep({ x: 3, y: 2 }, one, () => true, null, null, makeRng(1)) === null, 'a zone of one cell: no step');
  must(W.nextStep({ x: 3, y: 2 }, cells, () => false, null, null, makeRng(1)) === null, 'no free cell around: no step');
  const around = [{ x: 3, y: 1 }, { x: 3, y: 3 }, { x: 2, y: 2 }, { x: 4, y: 2 }, { x: 3, y: 2 }];
  must(W.nextStep({ x: 3, y: 2 }, around, (x, y) => !(x === 3 && y === 1) && !(x === 2 && y === 2), { x: 3, y: 3 }, { x: 4, y: 2 }, makeRng(1)) === null,
    'the free cells around are the hero\'s and the faced one: no step');
  must(W.nextStep({ x: 3, y: 2 }, around, () => true, { x: 3, y: 3 }, { x: 4, y: 2 }, makeRng(1)) !== null, 'with a free cell left it steps (the null above is the rule, not a broken draw)');

  // ---- a pure core file
  const src = fs.readFileSync(path.resolve('core/wander.js'), 'utf8');
  must(!/\b(window|document|Phaser)\b/.test(src.replace(/\/\/.*$/gm, '')) && !/export\s+default/.test(src) && !/from\s+'\.\.\//.test(src), 'core/wander.js: named exports only, no window, document or Phaser, nothing imported from outside core/');
} catch (e) { failed++; console.log(`FAIL step-940: threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); }
console.log(failed ? `step-940: ${failed} check(s) failed` : 'step-940: all checks pass');
process.exit(failed ? 1 : 0);
