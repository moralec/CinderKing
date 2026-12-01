// r41: talking across a counter (author, 27 Nov, on the painted rooms: "we need to make sure that the bars themselves is something
// you can activate to talk to the characters"). The map file marks the bar's cells as `counter` objects (APPENDIX-A A2, amendment of
// 27 Nov); core/tiled.js reads them (map.counters, counterAt) and they stay solid; A facing a counter cell talks to the person on its
// far side (one or two counter cells deep), as if Rowan faced them; a thing on the counter still takes A first (systems/walk.js).
// Anywhere along the counter (27 Nov, "Anywhere standing next to the bar"): the connected run of counter cells, its keeper on the far side.
// Node: the real exported room files + the real walk with a small stand-in engine. Run from game-v2/: node test/review/r41-counter-talk.mjs
import fs from 'node:fs';
import {harness, load, fresh} from './_lib.mjs';
const T = harness('review-r41-counter-talk');
const tiled = await load('core/tiled.js');
const W = await load('systems/walk.js');
const tmj = (id) => JSON.parse(fs.readFileSync(`data/maps/${id}.tmj`, 'utf8'));

// 1. the exported rooms carry their counters, and the counter cells are solid
const at = (m, x, y) => typeof tiled.counterAt === 'function' && tiled.counterAt(m, x, y);
for (const [id, cells, keeper] of [['brass-kettle', [[5, 3], [5, 4], [9, 4], [12, 4], [12, 3]], [9, 3]], ['fenn-store', [[5, 3], [8, 4], [11, 4], [11, 3]], [8, 3]]]) {
  let m = null;
  try { m = tiled.parseMap(tmj(id)); } catch (x) { T.must(false, `${id}.tmj does not parse: ${x.message}`); continue; }
  T.must(Array.isArray(m.counters), `${id}: the parsed map has a counters list (got ${JSON.stringify(m.counters)})`);
  for (const [x, y] of cells) {
    T.must(at(m, x, y), `${id}: ${x},${y} is a counter cell (counterAt)`);
    T.must(tiled.kindAt(m, x, y) === 'solid', `${id}: the counter cell ${x},${y} stays solid (kind ${tiled.kindAt(m, x, y)})`);
  }
  T.must(!at(m, keeper[0], keeper[1]) && !at(m, keeper[0], keeper[1] + 2), `${id}: the keeper's cell and Rowan's cell are not counter cells`);
}
// a counter object in a hand-made map file: several share the name "counters" (no "two counters" error), cells by rectangle
try {
  const base = tmj('fenn-store');
  const map = tiled.parseMap({...base, layers: base.layers.map((l) => l.type !== 'objectgroup' ? l : {...l, objects: [...l.objects.filter((o) => o.type !== 'counter'),
    {name: 'counters', type: 'counter', x: 32, y: 96, width: 48, height: 16}, {name: 'counters', type: 'counter', x: 32, y: 112, width: 16, height: 16}]})});
  T.must(at(map, 2, 6) && at(map, 3, 6) && at(map, 4, 6) && at(map, 2, 7) && !at(map, 5, 6) && !at(map, 3, 7), `counter rectangles give their cells (got ${JSON.stringify(map.counters)})`);
} catch (x) { T.must(false, `a map file with counter objects does not parse: ${x.message}`); }

// 2. the walk: A facing a counter cell
function engineFor(map, actors) {
  const said = [];
  const e = {
    said,
    map: {current: () => map, setBlocks() {}, solid: (x, y) => tiled.kindAt(map, x, y) !== 'walk' && tiled.kindAt(map, x, y) !== 'door'},
    actors: {
      where: (id) => actors.find((a) => a.id === id) || null,
      at: (x, y) => actors.find((a) => a.id !== 'rowan' && a.x === x && a.y === y) || null,
      face(id, dir) { const a = actors.find((q) => q.id === id); if (a) a.facing = dir; },
      async setPlaces() {}, async setThings() {}, async put() {}, async step() {},
    },
    fx: {overlay() {}, isBlack: () => false, async fade() {}},
    content: {cast: {hero: {id: 'rowan'}}, maps: {[map.id]: map}, overlays: {}, pack: {places: [], things: [{id: 'tankard', at: 'elsewhere#x', says: [{pages: ['A tankard, still wet.']}]}],
      talks: {pella: [{greet: ['Evening, love.']}], mabel: [{greet: ['Fenn\'s, what can I get you?']}], dorrin: [{greet: ['Not me, friend.']}]}, quests: {}}},
    state: {...fresh(), seen: {lines: {}}},
    runner: {running: () => false, async run(script) { for (const c of script) if (c.say) said.push({who: c.who || null, pages: c.say}); }},
    talk: {async say() {}, async choose() { return 0; }},
  };
  e.walk = W.createWalk(e);
  return e;
}
const kettle = (() => { try { return tiled.parseMap(tmj('brass-kettle')); } catch { return null; } })();
if (kettle) {
  const run = async (actors, label) => { const e = engineFor(kettle, actors); await e.walk.mode.press('a'); return e; };
  const rowan = () => ({id: 'rowan', kind: 'person', x: 9, y: 5, facing: 'up'});
  const pella = () => ({id: 'pella', kind: 'person', x: 9, y: 3, solid: true, facing: 'down'});
  let e = await run([rowan(), pella()]);
  T.must(e.said.length === 1 && e.said[0].who === 'pella' && /Evening/.test(e.said[0].pages[0]), `A at the bar (Rowan 9,5 facing up, the counter 9,4, Pella 9,3) talks to Pella (said ${JSON.stringify(e.said)})`);
  T.must(e.actors.where('pella').facing === 'down', 'Pella turns to face Rowan across the bar');
  e = await run([rowan(), pella(), {id: 'tankard', kind: 'thing', x: 9, y: 4, solid: true}]);
  T.must(e.said.length === 1 && /tankard/.test(e.said[0].pages[0]), `a thing on the counter takes A first (said ${JSON.stringify(e.said)})`);
  e = await run([{...rowan(), facing: 'left'}, pella()]);
  T.must(e.said.length === 0, `facing away from the bar, A says nothing (said ${JSON.stringify(e.said)})`);
  e = await run([rowan()]);
  T.must(e.said.length === 0, 'A at the bar with nobody behind it says nothing and does not throw');
  // two deep: a counter of two rows (9,4 and 9,3), the person at 9,2
  const deep = {...kettle, counters: [...(kettle.counters || []), {x: 9, y: 3}]};
  const e2 = engineFor(deep, [rowan(), {...pella(), y: 2}]); await e2.walk.mode.press('a');
  T.must(e2.said.length === 1 && e2.said[0].who === 'pella', `a counter two cells deep: A reaches the person on its far side (said ${JSON.stringify(e2.said)})`);
  // a solid cell that is not a counter (a wall post 1,5): nobody is talked to across it
  const e3 = engineFor(kettle, [{id: 'rowan', kind: 'person', x: 2, y: 5, facing: 'left'}, {...pella(), x: 0, y: 5}]); await e3.walk.mode.press('a');
  T.must(e3.said.length === 0, `across a solid cell that is no counter, A talks to nobody (said ${JSON.stringify(e3.said)})`);
  // anywhere along the bar (author, 27 Nov: "Anywhere standing next to the bar"): from each cell in front of the Kettle's bar
  // (5..12, row 5, facing up), A talks to Pella behind it at 9,3 (the counter is the connected run of counter cells; the keeper
  // stands next to it on the far side)
  for (let x = 5; x <= 12; x++) {
    const e4 = engineFor(kettle, [{id: 'rowan', kind: 'person', x, y: 5, facing: 'up'}, pella()]); await e4.walk.mode.press('a');
    T.must(e4.said.length === 1 && e4.said[0].who === 'pella', `the Kettle: from ${x},5 facing the bar (${x},4), A talks to Pella at 9,3 (said ${JSON.stringify(e4.said)})`);
  }
  // of two people behind the bar, the one nearest the faced cell is talked to
  const e5 = engineFor(kettle, [{id: 'rowan', kind: 'person', x: 7, y: 5, facing: 'up'}, pella(), {id: 'dorrin', kind: 'person', x: 6, y: 3}]); await e5.walk.mode.press('a');
  T.must(e5.said.length === 1 && e5.said[0].who === 'dorrin', `two behind the bar: from 7,5 the nearer (6,3) is talked to, not Pella at 9,3 (said ${JSON.stringify(e5.said)})`);
  // a person on Rowan's own side of the bar is not its keeper
  const e6 = engineFor(kettle, [{id: 'rowan', kind: 'person', x: 12, y: 5, facing: 'up'}, {id: 'dorrin', kind: 'person', x: 10, y: 5}]); await e6.walk.mode.press('a');
  T.must(e6.said.length === 0, `a person on Rowan's side of the bar is not talked to across it (said ${JSON.stringify(e6.said)})`);
} else T.must(false, 'brass-kettle.tmj does not parse');
const fenn = (() => { try { return tiled.parseMap(tmj('fenn-store')); } catch { return null; } })();
if (fenn) {
  // from each cell in front of Fenn's counter (5..11, row 5, facing up), A talks to Mabel behind it at 8,3
  for (let x = 5; x <= 11; x++) {
    const e = engineFor(fenn, [{id: 'rowan', kind: 'person', x, y: 5, facing: 'up'}, {id: 'mabel', kind: 'person', x: 8, y: 3, facing: 'down'}]); await e.walk.mode.press('a');
    T.must(e.said.length === 1 && e.said[0].who === 'mabel', `Fenn's Store: from ${x},5 facing the counter (${x},4), A talks to Mabel at 8,3 (said ${JSON.stringify(e.said)})`);
  }
} else T.must(false, 'fenn-store.tmj does not parse');
T.end();
