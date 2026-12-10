// step 987 (main.js; the sample game's world.json, layouts.json worldmap, game.json files.world): node plans/v2-map-m2/tests/step-987.mjs
// (build folder). Design map-screen (approved 8 Dec 2026): main.js lists openWorldMap in engine.pages, so X opens the map in any game
// with a world file. The sample game gets one: 2 x 2 cells of 112 x 88 over its shore's own picture; the shore (sample-yard) with the
// keeper's room by its door and the lamp room as itself, three empty cells. On the sample game, in the browser: X in the keeper's room
// opens the shore with the mark at the hall's door, X the world, X closes; data-check passes the sample game.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import nodeFs from 'node:fs'; import { pathToFileURL as toUrl } from 'node:url';
// V2M1's helper: in the build's plans/ when it is there, else in the game's card folder (the runner copies only this card's folder)
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const MAP = nodeFs.existsSync('plans/v2-map-m1/tests/_map.mjs') ? 'plans/v2-map-m1/tests/_map.mjs' : CARDS + '/v2-map-m1/tests/_map.mjs';
const { openGame } = await import(toUrl(nodeFs.realpathSync(MAP)).href);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-987: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-987: no answer in 150 s'); process.exit(1); }, 150000);
const J = (x) => JSON.stringify(x);
const json = (rel) => JSON.parse(fs.readFileSync(rel, 'utf8'));
let g = null;
try {
  // 1. the sample game's files
  const G = json('test/sample-game/data/game.json');
  must(G.files && G.files.world === 'data/world.json', `the sample game.json names files.world data/world.json (got ${J(G.files && G.files.world)})`);
  const W = fs.existsSync('test/sample-game/data/world.json') ? json('test/sample-game/data/world.json') : null;
  must(W && W.world === 1 && W.name === 'The Sample Coast' && J(W.grid) === '[2,2]' && J(W.cell) === '[112,88]', `the sample world: The Sample Coast, 2 x 2 cells of 112 x 88 (got ${J(W && [W.name, W.grid, W.cell])})`);
  must(W && W.picture === 'assets/maps/sample-yard.png' && W.grey === 'assets/maps/sample-yard.png', 'its pictures: the shore\'s own ground picture, for both');
  const shore = W && W.areas && W.areas['the-shore'];
  must(shore && J(shore.at) === '[0,0]' && shore.map === 'sample-yard' && J(shore.rooms) === J({ 'sample-hall': 'door', 'sample-lamp': 'self' }), `the shore at [0,0]: sample-yard, the hall by its door, the lamp room as itself (got ${J(shore)})`);
  must(W && Object.keys(W.areas).length === 4, 'four areas, one a cell');
  const L = json('test/sample-game/data/layouts.json').worldmap;
  must(L && L.veil === '#0c1420' && J(L.area && L.area.box) === '[8,26,304,192]' && J(L.world && L.world.at) === '[48,26]', `layouts.json worldmap, the design's look, the world at 48,26 (got ${J(L)})`);
  let dc = ''; try { dc = execFileSync('node', ['test/data-check.mjs', '--content', 'test/sample-game'], { encoding: 'utf8', stdio: 'pipe' }); } catch (e) { dc = 'EXIT ' + (e.stdout || '') + (e.stderr || ''); }
  must(/data-check: all good/.test(dc) && !/^EXIT/.test(dc), `data-check passes the sample game (got ${J(dc.slice(-300))})`);
  // 2. in the browser, through main.js
  g = await openGame('test/sample-game');
  must(await g.ev('return typeof __main.engine.pages.openWorldMap') === 'function', 'main.js lists openWorldMap in engine.pages');
  must(await g.ev('return __main.engine.state.at.map') === 'sample-hall', 'set-up: walking in the keeper\'s room');
  await g.press('C'); await g.waitFor('window.__game.worldmap && window.__game.worldmap.view === "area"', 8000); await g.wait(200);
  const p = await g.ev(`const e = __main.engine; return {d: e.draw.drawn().filter((x) => x.layer === 'page'), t: e.text.drawn().filter((x) => x.layer === 'page').map((x) => x.text)}`);
  must(p.d.some((x) => x.id === 'worldmap:sample-yard') && p.t.includes('The Shore'), `C in the hall: the shore's map, titled The Shore (got ${J(p.t)})`);
  // 14 x 11 tiles (224 x 176) fits the box at 1: centred at 48,34; the hall's door is the yard's door at 4,3
  const yard = p.d.find((x) => x.id === 'worldmap:sample-yard');
  must(yard && yard.x === 48 && yard.y === 34, `the shore at full size, centred at 48,34 (got ${J(yard)})`);
  const d = await g.ev('const m = __main.engine.content.maps["sample-yard"]; return m ? [m.doors.door.x, m.doors.door.y] : null');
  let mk = p.d.find((x) => x.kind === 'rect' && x.w === 4 && x.h === 4);
  if (!mk) { await g.wait(520); mk = (await g.ev(`return __main.engine.draw.drawn().filter((x) => x.layer === 'page')`)).find((x) => x.kind === 'rect' && x.w === 4 && x.h === 4); }
  must(d && mk && mk.x === 48 + d[0] * 16 + 8 - 2 && mk.y === 34 + d[1] * 16 + 8 - 2, `the mark at the yard's door ${J(d)} (got ${J(mk)})`);
  await g.press('C'); await g.waitFor('window.__game.worldmap && window.__game.worldmap.view === "world"', 5000);
  must(J(await g.ev('return window.__game.worldmap.cursor')) === '[0,0]', 'C: the world, the cursor on the shore');
  await g.press('ArrowDown'); await g.press('ArrowRight'); await g.wait(200);
  const t2 = await g.ev(`return __main.engine.text.drawn().filter((x) => x.layer === 'page').map((x) => x.text)`);
  must(J(await g.ev('return window.__game.worldmap.cursor')) === '[1,1]' && t2.includes('The Reef'), `the cursor to The Reef (got ${J(t2)})`);
  await g.press('C'); await g.waitFor('window.__game.mode === "walk" && window.__game.idle', 5000);
  must(await g.ev('return __main.engine.input.top().name') === 'walk' && g.errors.length === 0, `C again closes; no errors (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-987: ${x && x.stack}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-987' : 'PASS step-987'); process.exit(failed ? 1 : 0);
