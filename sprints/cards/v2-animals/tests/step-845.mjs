// step 845 (core/herd.js): node plans/v2-animals/tests/step-845.mjs   (in the build folder; exit 0 = pass)
// A herd of animals that wander inside their area (CK-90, approved 25 Nov): makeHerd({kind, count, area, ok, seed}) -> {animals,
// update(ms, hero)}. Pure: no engine. The kinds are the real data/animals.json's.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-845: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-845: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const A = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/animals.json'), 'utf8'));
const { makeHerd } = await load('core/herd.js');
must(typeof makeHerd === 'function', 'core/herd.js exports makeHerd');
const T = 16, cell = (a) => [Math.floor(a.x / T), Math.floor(a.y / T)];
const inside = (a, [x0, y0, x1, y1]) => { const [cx, cy] = cell(a); return cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1; };
const snap = (h) => h.animals.map((a) => ({ x: a.x, y: a.y, facing: a.facing, pose: a.pose }));
// 1. the start: count animals on distinct ok cells of the area, at a cell's middle, facing left or right, standing still
const area = [2, 2, 12, 9];
const okAll = () => true;
let h = makeHerd({ kind: A.kinds.hen, count: 3, area, ok: okAll, seed: 5 });
must(Array.isArray(h.animals) && h.animals.length === 3, `three hens (got ${h.animals && h.animals.length})`);
const cells = h.animals.map((a) => cell(a).join(','));
must(new Set(cells).size === 3, `on three different cells (got ${J(cells)})`);
must(h.animals.every((a) => inside(a, area) && a.x % T === T / 2 && a.y % T === T / 2), `inside the area, at a cell's middle (got ${J(snap(h))})`);
must(h.animals.every((a) => ['left', 'right'].includes(a.facing) && ['idle', 'eat'].includes(a.pose)), `facing left or right, idle or eating (got ${J(snap(h))})`);
// 2. a minute of frames (50 ms): always inside and on ok cells; every hen moves; poses step, idle and eat all happen; never faster
//    than speed; facing follows the way it goes
const holes = new Set(['5,5', '6,5', '7,5', '5,6', '6,6', '7,6']);   // cells it may not stand on (a pond, say)
const ok = (cx, cy) => !holes.has(`${cx},${cy}`);
h = makeHerd({ kind: A.kinds.hen, count: 3, area, ok, seed: 9 });
const start = snap(h); const poses = new Set(); let outside = null, tooFast = null, wrongFace = null; const moved = [false, false, false];
for (let f = 0; f < 1200; f++) {
  const before = snap(h);
  h.update(50, null);
  h.animals.forEach((a, i) => {
    const b = before[i]; poses.add(a.pose);
    const [cx, cy] = cell(a);
    if (!inside(a, area) || !ok(cx, cy)) outside = outside || { f, i, a: { ...a } };
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > A.kinds.hen.speed * 0.05 + 1e-6) tooFast = tooFast || { f, i, d };
    if (d > 0) moved[i] = true;
    if (a.x > b.x + 1e-9 && a.facing !== 'right') wrongFace = wrongFace || { f, i, b, a: { ...a } };
    if (a.x < b.x - 1e-9 && a.facing !== 'left') wrongFace = wrongFace || { f, i, b, a: { ...a } };
  });
}
must(!outside, `every frame each hen stands inside the area on an ok cell (first not: ${J(outside)})`);
must(!tooFast, `never faster than kind.speed px a second with no one near (first: ${J(tooFast)})`);
must(moved.every(Boolean), `in a minute every hen moves (moved: ${J(moved)})`);
must(!wrongFace, `going right it faces right, going left it faces left (first not: ${J(wrongFace)})`);
must(['idle', 'step', 'eat'].every((p) => poses.has(p)), `in a minute the poses idle, step and eat all show (got ${J([...poses])})`);
// 3. the same seed gives the same minute; another seed another
const run = (seed) => { const k = makeHerd({ kind: A.kinds.hen, count: 3, area, ok, seed }); for (let f = 0; f < 400; f++) k.update(50, null); return J(snap(k)); };
must(run(3) === run(3), 'the same seed gives the same herd after the same frames');
must(run(3) !== run(4), 'another seed gives another herd');
// 4. when walking, step and idle take turns every kind.step_ms
h = makeHerd({ kind: A.kinds.hen, count: 1, area, ok: okAll, seed: 21 });
let walkPoses = [];
for (let f = 0; f < 2400 && walkPoses.length < 400; f++) {
  const b = snap(h)[0]; h.update(20, null); const a = h.animals[0];
  if (a.x !== b.x || a.y !== b.y) walkPoses.push(a.pose);
}
const steps = walkPoses.filter((p) => p === 'step').length;
must(walkPoses.length > 20 && steps > 0 && steps < walkPoses.length, `while walking the pose is step part of the time and idle part (frames ${walkPoses.length}, step ${steps})`);
must(walkPoses.every((p) => p === 'step' || p === 'idle'), `while walking it never eats (got ${J([...new Set(walkPoses)])})`);
// 5. the hen runs from Rowan: hero within flee cells -> within a second it is further away by more than a cell, faster than its walk
for (const seed of [1, 2, 3, 4, 5]) {
  const big = [0, 0, 30, 30];
  const k = makeHerd({ kind: A.kinds.hen, count: 1, area: big, ok: okAll, seed });
  // let it settle a little, then Rowan steps up beside it
  for (let f = 0; f < 10; f++) k.update(50, null);
  const a0 = { ...k.animals[0] }; const hero = { x: a0.x + 12, y: a0.y };
  let fastest = 0;
  for (let f = 0; f < 20; f++) { const b = { ...k.animals[0] }; k.update(50, hero); fastest = Math.max(fastest, Math.hypot(k.animals[0].x - b.x, k.animals[0].y - b.y)); }
  const d0 = Math.hypot(a0.x - hero.x, a0.y - hero.y), d1 = Math.hypot(k.animals[0].x - hero.x, k.animals[0].y - hero.y);
  must(d1 > d0 + T, `seed ${seed}: a hen with Rowan ${d0.toFixed(0)} px away is ${d1.toFixed(0)} px away a second later (more than a cell further)`);
  must(fastest > A.kinds.hen.speed * 0.05 + 1e-6 && fastest <= A.kinds.hen.flee_speed * 0.05 + 1e-6, `seed ${seed}: it runs faster than it walks, at most flee_speed (fastest frame ${fastest.toFixed(2)} px)`);
}
// 6. a kind with no flee (the sheep) does not run: never faster than its speed with Rowan beside it
{
  const k = makeHerd({ kind: A.kinds.sheep, count: 2, area: [0, 0, 20, 20], ok: okAll, seed: 8 });
  let fast = 0;
  for (let f = 0; f < 200; f++) { const b = snap(k); k.update(50, { x: k.animals[0].x + 8, y: k.animals[0].y }); k.animals.forEach((a, i) => { fast = Math.max(fast, Math.hypot(a.x - b[i].x, a.y - b[i].y)); }); }
  must(fast <= A.kinds.sheep.speed * 0.05 + 1e-6, `a sheep beside Rowan never goes faster than its speed (fastest ${fast.toFixed(2)})`);
}
// 7. water birds: ok says which cells; ducks stay on them
{
  const water = (cx, cy) => cx >= 4 && cx <= 9 && cy >= 3 && cy <= 6;
  const k = makeHerd({ kind: A.kinds.duck, count: 3, area: [0, 0, 15, 10], ok: water, seed: 2 });
  let off = null;
  for (let f = 0; f < 1200; f++) { k.update(50, null); for (const a of k.animals) { const [cx, cy] = cell(a); if (!water(cx, cy)) off = off || { f, a: { ...a } }; } }
  must(!off, `ducks only on the cells ok allows (first off: ${J(off)})`);
}
// 8. more animals than ok cells: as many as fit, no throw
{
  let threw = null, k = null;
  try { k = makeHerd({ kind: A.kinds.hen, count: 5, area: [0, 0, 1, 0], ok: okAll, seed: 1 }); } catch (e) { threw = e; }
  must(!threw && k.animals.length === 2, `five hens in a two-cell area: two (got ${threw ? threw.message : k.animals.length})`);
}
} catch (x) { failed++; console.log(`FAIL step-845: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-845' : 'PASS step-845'); process.exit(failed ? 1 : 0);
