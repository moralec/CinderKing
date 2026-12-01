// step 855 (systems/walk.js: the road lines in Rowan's voice): node plans/v2-road-voice/tests/step-855.mjs   (build folder; exit 0 = pass)
// A closed gate's line is said with the gate's `who` and `mood` when the gate has them (the author, 28 Nov: his self-reflections show
// his face); without them, as before ({say: [line]}). Node: the real walk on the real Brindlemere map, a small stand-in engine.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-855: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-855: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const tiled = await load('core/tiled.js');
const W = await load('systems/walk.js');
const map = tiled.parseMap(JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/maps/brindlemere.tmj'), 'utf8')));
const quests = {one: {name: 'One', kind: 'main', chapter: 1}};
const gates = [
  {map: 'brindlemere', exit: 'west', until: 'chapter-1', line: 'West line', who: 'rowan', mood: 'worried'},
  {map: 'brindlemere', exit: 'north', until: 'chapter-1', line: 'North line'},
  {map: 'brindlemere', exit: 'east', block: 'east-gate', until: 'chapter-1', line: 'East line', who: 'rowan', mood: 'calm'}];
function engineFor(x, y, facing) {
  const rowan = {x, y, facing};
  const e = {ran: [],
    config: {WALK_MS: 180, TILE: 16},
    map: {current: () => map, setBlocks() {}, solid: (cx, cy) => { const k = tiled.kindAt(map, cx, cy); if (k !== 'walk' && k !== 'door') return true; return (map.blocks['east-gate'] || {cells: []}).cells.some((c) => c.x === cx && c.y === cy); }, async load() {}},
    actors: {where: (id) => (id === 'rowan' ? {...rowan} : null), at: () => null,
      face(id, dir) { if (id === 'rowan') rowan.facing = dir; }, async setPlaces() {}, async setThings() {}, async put() {},
      async step(who, dir) { rowan.x += {left: -1, right: 1}[dir] || 0; rowan.y += {up: -1, down: 1}[dir] || 0; }},
    fx: {overlay() {}, isBlack: () => false, async fade() {}},
    content: {cast: {hero: {id: 'rowan'}}, maps: {brindlemere: map}, overlays: {}, pack: {places: [], things: [], talks: {}, quests, gates, encounters: [], locks: []}},
    state: {flags: [], quests: {}, notes: {}, used: [], bag: {}, gold: 0, at: {map: 'brindlemere', x, y, facing}, seen: {lines: {}}},
    runner: {running: () => false, async run(s) { e.ran.push(s); }},
    pages: {async openMenu() {}}, input: {down: () => false}, rowan};
  e.walk = W.createWalk(e);
  return e;
}
// the exits' cells on the real map
const exits = {};
for (const [name, ex] of Object.entries(map.exits || {})) exits[name] = ex.cells;
const nextTo = (name, dir) => { const d = {left: [1, 0], right: [-1, 0], up: [0, 1], down: [0, -1]}[dir]; for (const c of exits[name] || []) { const x = c.x + d[0], y = c.y + d[1]; if (tiled.kindAt(map, x, y) === 'walk') return {x, y}; } return null; };
// 1. the west road: its gate has who and mood -> said as Rowan
let at = nextTo('west', 'left');
must(!!at, `set-up: a walk cell east of the west exit (exits: ${J(Object.keys(exits))})`);
if (at) {
  const e = engineFor(at.x, at.y, 'left'); await e.walk.mode.press('left');
  must(J(e.ran) === J([[{say: ['West line'], who: 'rowan', mood: 'worried'}]]), `the west road's line is said as Rowan, with the gate's mood (ran ${J(e.ran)})`);
}
// 2. the north road: no who -> as before
at = nextTo('north', 'up');
if (at) {
  const e = engineFor(at.x, at.y, 'up'); await e.walk.mode.press('up');
  must(J(e.ran) === J([[{say: ['North line']}]]), `a gate with no who: {say: [line]} as before (ran ${J(e.ran)})`);
}
// 3. the drawn gate (a closed block) also speaks as its gate says
const cells = (map.blocks['east-gate'] || {cells: []}).cells;
must(cells.length > 0, 'set-up: the map has the block east-gate');
const below = cells.map((c) => ({x: c.x, y: c.y + 1})).find((c) => tiled.kindAt(map, c.x, c.y) === 'walk' && !cells.some((d) => d.x === c.x && d.y === c.y));
if (below) {
  const e = engineFor(below.x, below.y, 'up'); await e.walk.mode.press('up');
  must(J(e.ran) === J([[{say: ['East line'], who: 'rowan', mood: 'calm'}]]), `walking into the shut gate: its line as Rowan (ran ${J(e.ran)})`);
}
} catch (x) { failed++; console.log(`FAIL step-855: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-855' : 'PASS step-855'); process.exit(failed ? 1 : 0);
