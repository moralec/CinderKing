// step 846 (systems/animals.js): node plans/v2-animals/tests/step-846.mjs   (in the build folder; exit 0 = pass)
// The animals on the map: createAnimals(engine, data) -> {load, update}. load() loads each kind's frame sheet; update(), every
// frame, keeps the herds of the map now shown (core/herd.js, step 845) and draws each animal as a sprite on the actors layer.
// Stand-ins for the engine; the real data/animals.json and core/herd.js.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-846: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-846: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const DATA = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/animals.json'), 'utf8'));
const { createAnimals } = await load('systems/animals.js');
const { makeHerd } = await load('core/herd.js');
const { kindAt } = await load('core/tiled.js');
must(typeof createAnimals === 'function', 'systems/animals.js exports createAnimals');
// a small test map: 20 x 12, a pond (water) at x 2..7, y 2..5, a wall (solid) column at x 15
const W = 20, H = 12, walk = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) walk.push(x >= 2 && x <= 7 && y >= 2 && y <= 5 ? 3 : x === 15 ? 2 : 1);
const town = { id: 'town', w: W, h: H, walk }, house = { id: 'house', w: 5, h: 5, walk: new Array(25).fill(1) };
const data = { kinds: DATA.kinds, herds: [
  { map: 'town', kind: 'duck', count: 2, area: [0, 0, 19, 11], seed: 3 },
  { map: 'town', kind: 'hen', count: 3, area: [10, 6, 19, 11], seed: 4 },
  { map: 'elsewhere', kind: 'sheep', count: 2, area: [0, 0, 4, 4], seed: 5 }] };
// stand-ins
const loaded = [], sprites = [];
let now = 1000, cam = { x: 30, y: 10 }, map = town, rowan = { x: 12, y: 8, facing: 'down' };
const engine = {
  config: { TILE: 16 },
  content: { cast: { hero: { id: 'rowan' } } },   // engine rework card V2NR: the animals ask for the hero by the cast's id
  clock: { now: () => now },
  screen: { loadSheet: async (key, url, fw, fh) => { loaded.push([key, url, fw, fh]); } },
  draw: { sprite(layer, key, frame, x, y) {
    const it = { layer, key, frame, x, y, depth: undefined, dead: false };
    sprites.push(it);
    return { move(nx, ny) { it.x = nx; it.y = ny; }, frame(n) { it.frame = n; }, depth(d) { it.depth = d; }, show() {}, destroy() { it.dead = true; } };
  } },
  map: { current: () => map, toScreen: (px, py) => ({ x: px - cam.x, y: py - cam.y }) },
  actors: { where: (who) => (who === 'rowan' && rowan ? { ...rowan } : null) },
};
const an = createAnimals(engine, data);
must(an && typeof an.load === 'function' && typeof an.update === 'function', 'createAnimals gives {load, update}');
await an.load();
const wantLoad = Object.entries(data.kinds).map(([k, K]) => [`animal:${k}`, K.sheet, K.w, K.h]);
must(J([...loaded].sort()) === J([...wantLoad].sort()), `load() loads each kind's sheet as "animal:<kind>" with its frame size (got ${J(loaded)})`);
// the same herds, built by the test, to know where each animal must be
const okFor = (m, K) => (K.on === 'water' ? (x, y) => kindAt(m, x, y) === 'water' : (x, y) => kindAt(m, x, y) === 'walk');
const mine = (m) => data.herds.filter((h) => h.map === m.id).map((h) => ({ h, K: data.kinds[h.kind], herd: makeHerd({ kind: data.kinds[h.kind], count: h.count, area: h.area, ok: okFor(m, data.kinds[h.kind]), seed: h.seed }) }));
const live = () => sprites.filter((s) => !s.dead);
const check = (herds, tag) => {
  const want = [];
  for (const { h, K, herd } of herds) for (const a of herd.animals) {
    const s = engine.map.toScreen(a.x, a.y);
    want.push({ key: `animal:${h.kind}`, layer: 'actors', x: Math.round(s.x - Math.floor(K.w / 2)), y: Math.round(s.y + 4 - K.feet), frame: K.frames[a.facing][a.pose], depth: a.y + 4 });
  }
  const got = live().map((s) => ({ key: s.key, layer: s.layer, x: s.x, y: s.y, frame: s.frame, depth: s.depth }));
  const norm = (l) => l.map((o) => J(o)).sort();
  must(J(norm(got)) === J(norm(want)), `${tag}: one sprite per animal, on the actors layer, at its place (middle x, feet 4 px below its point), frame and depth (got ${J(got.slice(0, 3))}..., want ${J(want.slice(0, 3))}...)`);
};
// 1. the first update on the town: the duck and hen herds (not the sheep of another map)
an.update();
let ref = mine(town);
check(ref, 'first frame');
must(live().length === 5, `2 ducks + 3 hens on the town (got ${live().length})`);
// 2. frames go by: the herds move by the clock (ms since the last frame), Rowan's feet given as the hero (his cell's middle)
let worst = null;
for (let f = 0; f < 300; f++) {
  now += 50; if (f === 150) { cam = { x: 50, y: 20 }; rowan = { x: 14, y: 9, facing: 'left' }; }
  an.update();
  const hero = rowan ? { x: rowan.x * 16 + 8, y: rowan.y * 16 + 8 } : null;
  for (const r of ref) r.herd.update(50, hero);
  if (f % 30 === 29) check(ref, `frame ${f + 2}`);
}
// 3. ducks stay on water, hens on walk cells (the map's kinds)
for (const r of ref) for (const a of r.herd.animals) { const k = kindAt(town, Math.floor(a.x / 16), Math.floor(a.y / 16)); if (k !== (r.K.on === 'water' ? 'water' : 'walk')) worst = worst || { kind: r.h.kind, a, k }; }
must(!worst, `each animal stands on its kind's cells (first not: ${J(worst)})`);
// 4. a long pause (a page was open): the herds take at most 100 ms of it at once
now += 5000; an.update(); for (const r of ref) r.herd.update(100, { x: rowan.x * 16 + 8, y: rowan.y * 16 + 8 }); check(ref, 'after a 5 s pause (100 ms taken)');
// 5. Rowan not on the map: no hero
rowan = null; now += 50; an.update(); for (const r of ref) r.herd.update(50, null); check(ref, 'with no Rowan');
// 6. another map: the town's sprites go; the house has no herds
map = house; now += 50; an.update();
must(live().length === 0, `on a map with no herds, no animal sprites (got ${live().length})`);
// 7. back to the town: its herds again, new from their seeds
map = town; now += 50; an.update(); ref = mine(town); check(ref, 'back on the town');
must(live().length === 5, `back on the town: 5 animals (got ${live().length})`);
// 8. no map yet (before New game): nothing, no throw
map = null; let threw = null; try { now += 50; an.update(); } catch (e) { threw = e; }
must(!threw && live().length === 0, `no map: no animals, no throw (${threw && threw.message})`);
} catch (x) { failed++; console.log(`FAIL step-846: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-846' : 'PASS step-846'); process.exit(failed ? 1 : 0);
