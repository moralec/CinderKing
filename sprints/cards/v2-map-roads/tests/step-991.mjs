// step 991 (pages/worldmap.js: the road names can be turned off): node plans/v2-map-roads/tests/step-991.mjs (build folder)
// Play notes 8 Dec, the author on the device: "On the map, i suggest we remove the names of the adjacent areas as they take too much
// space". layouts.worldmap.area.roads === false: the area page writes no neighbour names at its roads (and draws no box behind them);
// the area's own name on top, the ground and Rowan's mark stay. No `roads` key (or true): the names stay, as step 986 checks.
// The runner's build is the engine alone: the game is CinderKing's folder and V2M1's helper is read from the card folder.
import nodeFs from 'node:fs'; import { pathToFileURL as toUrl } from 'node:url';
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const MAP = nodeFs.existsSync('plans/v2-map-m1/tests/_map.mjs') ? 'plans/v2-map-m1/tests/_map.mjs' : CARDS + '/v2-map-m1/tests/_map.mjs';
const { openGame } = await import(toUrl(nodeFs.realpathSync(MAP)).href);
const GAME = process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-991: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-991: no answer in 150 s'); process.exit(1); }, 150000);
const J = (x) => JSON.stringify(x);
const ROADS = ["Wrecker's Coast", 'Larkspur Fields', 'Thornwood', 'Willowfen'];
const look = (roads) => ({ veil: '#0c1420', title: [160, 10], title_ink: '#f8f8e8',
  area: Object.assign({ box: [8, 26, 304, 192], mark_ink: '#f8d048', mark: 4, blink: 0.5, edge_ink: '#f8f8e8', edge_back: '#0c1420' }, roads === undefined ? {} : { roads }),
  world: { at: [10, 22], frame_ink: '#f8d048', cursor_ink: '#f8f8e8', name: [160, 228], name_ink: '#f8f8e8' } });
let g = null;
try {
  g = await openGame(GAME);
  await g.ev(`const e = __main.engine; e.content.world = await (await fetch('data/world.json')).json(); window.__wm = await import('/pages/worldmap.js'); return 1`);
  const page = () => g.ev(`const e = __main.engine; return {d: e.draw.drawn().filter((x) => x.layer === 'page'), t: e.text.drawn().filter((x) => x.layer === 'page').map((x) => x.text)}`);
  const show = async (roads) => {
    await g.ev(`__main.engine.content.layouts.worldmap = ${J(look(roads))}; window.__closed = false;
      window.__wm.openWorldMap(__main.engine).then(() => { window.__closed = true; }); return 1`);
    await g.waitFor('window.__game.worldmap && window.__game.worldmap.view', 8000); await g.wait(150);
    const p = await page();
    await g.press('X'); await g.waitFor('window.__closed === true', 5000);
    return p;
  };
  const at = await g.ev('return __main.engine.state.at.map');
  must(at === 'brindlemere', `set-up: walking in Brindlemere (got ${at})`);
  const backs = (p) => p.d.filter((x) => x.kind === 'rect' && x.h === 10).length;
  // 1. roads: false: no names, no boxes behind them; the rest of the page stays
  let p = await show(false);
  must(!p.t.some((t) => ROADS.includes(t)), `roads false: no road names (got ${J(p.t)})`);
  must(backs(p) === 0, `roads false: no box behind a name (got ${backs(p)} rects 10 px high)`);
  must(p.t.includes('Brindlemere'), `roads false: the area's name stays on top (got ${J(p.t)})`);
  must(p.d.some((x) => x.id === 'worldmap:brindlemere'), 'roads false: the ground is drawn');
  // 2. no roads key: the four names, as before
  p = await show(undefined);
  for (const n of ROADS) must(p.t.includes(n), `no roads key: ${n} is written (got ${J(p.t)})`);
  // 3. roads: true: the same
  p = await show(true);
  must(ROADS.every((n) => p.t.includes(n)), `roads true: the four names (got ${J(p.t)})`);
  must(await g.ev('return __main.engine.input.top().name') === 'walk' && g.errors.length === 0, `closed, walking, no errors (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-991: ${x && x.stack}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-991' : 'PASS step-991'); process.exit(failed ? 1 : 0);
