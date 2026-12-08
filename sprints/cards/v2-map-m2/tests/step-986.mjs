// step 986 (pages/worldmap.js: the map page, two zooms): node plans/v2-map-m2/tests/step-986.mjs (build folder)
// Design map-screen (approved 8 Dec 2026). On the build's own game (CinderKing) with its world (data/world.json) and the look of
// the design (layouts.worldmap) put into engine.content by the test, the page is opened straight from its module (main.js lists it
// in step 987). The area page: the outdoor map shrunk to the largest scale that fits, centred in area.box, its name on top, Rowan's
// place blinking, the four neighbours' names at its roads. Indoors: the area's map, the mark at the room's door. A "self" room: the
// room itself, its own name, no road names. X: the world (the grey picture, a visited area's cell in colour, a frame and a blinking
// mark on Rowan's area, a cursor moved by the arrows, stopping at the edges, the area's name below); X again or B closes; A nothing.
import nodeFs from 'node:fs'; import { pathToFileURL as toUrl } from 'node:url';
// V2M1's helper: in the build's plans/ when it is there, else in the game's card folder (the runner copies only this card's folder)
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const MAP = nodeFs.existsSync('plans/v2-map-m1/tests/_map.mjs') ? 'plans/v2-map-m1/tests/_map.mjs' : CARDS + '/v2-map-m1/tests/_map.mjs';
const { openGame } = await import(toUrl(nodeFs.realpathSync(MAP)).href);
// the game: CinderKing's own folder (data/ and assets/), served over this build's engine; the runner's build is the engine alone, with no data/
const GAME = process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-986: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-986: no answer in 200 s'); process.exit(1); }, 200000);
const J = (x) => JSON.stringify(x);
const LOOK = { veil: '#0c1420', title: [160, 10], title_ink: '#f8f8e8',
  area: { box: [8, 26, 304, 192], mark_ink: '#f8d048', mark: 4, blink: 0.5, edge_ink: '#f8f8e8', edge_back: '#0c1420' },
  world: { at: [10, 22], frame_ink: '#f8d048', cursor_ink: '#f8f8e8', name: [160, 228], name_ink: '#f8f8e8' } };
let g = null;
try {
  g = await openGame(GAME);
  await g.ev(`const e = __main.engine; e.content.world = await (await fetch('data/world.json')).json(); e.content.layouts.worldmap = ${J(LOOK)};
    window.__wm = await import('/pages/worldmap.js'); return 1`);
  const open = async () => {
    await g.ev(`window.__closed = false; window.__wm.openWorldMap(__main.engine).then(() => { window.__closed = true; }); return 1`);
    await g.waitFor('window.__game.worldmap && window.__game.worldmap.view', 8000); await g.wait(150);
  };
  const page = () => g.ev(`const e = __main.engine; return {d: e.draw.drawn().filter((x) => x.layer === 'page'), t: e.text.drawn().filter((x) => x.layer === 'page').map((x) => x.text),
    hud: e.draw.drawn().filter((x) => x.layer === 'hud').length + e.text.drawn().filter((x) => x.layer === 'hud').length, top: e.input.top().name}`);
  const at = await g.ev('const a = __main.engine.state.at; return [a.map, a.x, a.y]');
  must(at[0] === 'brindlemere', `set-up: walking in Brindlemere (got ${J(at)})`);
  // 1. the area page in Brindlemere
  await open();
  let p = await page();
  must(p.top === 'page:worldmap' && J(await g.ev('return window.__game.worldmap')) === J({ view: 'area', cursor: null }), `the page is on top, the area view (got ${p.top}, ${J(await g.ev('return window.__game.worldmap'))})`);
  must(p.hud === 0, `the HUD is hidden (got ${p.hud} items)`);
  const img = p.d.find((x) => x.id === 'worldmap:brindlemere');
  must(img && img.x === 32 && img.y === 34, `Brindlemere's ground at 1/4 (64 x 44 tiles: 256 x 176), centred in the box at 32,34 (got ${J(img)})`);
  must(p.d.some((x) => x.id === 'worldmap-over:brindlemere') || !(await g.ev('return !!__main.engine.map.current().over')), 'its over picture drawn too when the map has one');
  must(p.t.includes('Brindlemere'), `the area's name on top (got ${J(p.t)})`);
  for (const n of ["Wrecker's Coast", 'Larkspur Fields', 'Thornwood', 'Willowfen']) must(p.t.includes(n), `the road name ${n} is written (got ${J(p.t)})`);
  const mx = 32 + Math.round((at[1] * 16 + 8) / 4) - 2, my = 34 + Math.round((at[2] * 16 + 8) / 4) - 2;
  const isMark = (x) => x.kind === 'rect' && x.w === 4 && x.h === 4;
  const mark = p.d.find(isMark);
  must(mark && mark.x === mx && mark.y === my, `the mark, 4 px, on Rowan's cell at ${mx},${my} (got ${J(mark)})`);
  const blinks = [];
  for (let i = 0; i < 6; i++) { await g.wait(260); blinks.push((await page()).d.some(isMark)); }
  must(blinks.includes(true) && blinks.includes(false), `the mark blinks (got ${J(blinks)})`);
  await g.press('Space'); await g.wait(200);
  must(J(await g.ev('return window.__game.worldmap')) === J({ view: 'area', cursor: null }), 'A does nothing');
  // 2. X: the world
  await g.press('C'); await g.waitFor('window.__game.worldmap && window.__game.worldmap.view === "world"', 5000); await g.wait(150);
  p = await page();
  must(J(await g.ev('return window.__game.worldmap')) === J({ view: 'world', cursor: [1, 3] }), `X: the world, the cursor on Brindlemere [1,3] (got ${J(await g.ev('return window.__game.worldmap'))})`);
  const grey = p.d.find((x) => x.id === 'worldmap:grey');
  must(grey && grey.x === 10 && grey.y === 22, `the grey world drawn whole at world.at 10,22 (got ${J(grey)})`);
  const colours = p.d.filter((x) => x.id === 'worldmap:colour').map((x) => [x.x, x.y]);
  must(colours.some(([x, y]) => x === 60 && y === 124), `Brindlemere's cell in colour at 60,124 (got ${J(colours)})`);
  const visited = await g.ev('return window.__game.visited');
  must(colours.length === new Set(visited.map((m) => m === 'thornwood' || ['tobin-lodge', 'crypt-f1', 'catacombs', 'crypt-f2'].includes(m) ? 'thornwood' : 'brindlemere')).size,
    `one colour cell per visited area (visited ${J(visited)}, got ${J(colours)})`);
  must(p.t.includes('Aldermoor') && p.t.includes('Brindlemere'), `the world's name on top and the cursor's area below (got ${J(p.t)})`);
  must(p.d.some(isMark), 'Rowan\'s mark on the world');
  await g.press('ArrowLeft'); await g.wait(150);
  p = await page();
  must(J(await g.ev('return window.__game.worldmap.cursor')) === '[0,3]' && p.t.includes("Wrecker's Coast"), `left: the cursor on Wrecker's Coast (got ${J(await g.ev('return window.__game.worldmap.cursor'))}, ${J(p.t)})`);
  await g.press('ArrowLeft'); await g.wait(150);
  must(J(await g.ev('return window.__game.worldmap.cursor')) === '[0,3]', 'left again at the edge: it stays');
  for (let i = 0; i < 4; i++) { await g.press('ArrowUp'); await g.wait(120); }
  p = await page();
  must(J(await g.ev('return window.__game.worldmap.cursor')) === '[0,0]' && p.t.includes('Frostfang Shore'), `up to the top edge: Frostfang Shore, and no further (got ${J(await g.ev('return window.__game.worldmap.cursor'))})`);
  // 3. X again closes: the walk, the HUD back, the pictures freed
  await g.press('C'); await g.waitFor('window.__closed === true', 5000); await g.wait(200);
  p = await page();
  must(p.top === 'walk' && p.d.length === 0 && p.t.length === 0, `X again closes: the walk on top, nothing left on the page layer (got ${p.top}, ${p.d.length}, ${J(p.t)})`);
  must(p.hud > 0, 'the HUD is back');
  must(await g.ev(`const s = __main.engine.screen; return ['worldmap:grey', 'worldmap:colour', 'worldmap:brindlemere'].some((k) => s.has(k))`) === false, 'its pictures are freed');
  // 4. indoors: Brindlemere, the mark at Rowan's house door; B closes at once
  await g.ev(`await window.__game.actions.travel('rowan-house#door'); return 1`); await g.idle(8000);
  await open();
  p = await page();
  const door = await g.ev(`const m = __main.engine.content.maps.brindlemere; return m && m.doors.rowan ? [m.doors.rowan.x, m.doors.rowan.y] : null`) || [43, 32];
  const dm = p.d.find(isMark) || (await g.wait(520), (await page()).d.find(isMark));
  must(p.d.some((x) => x.id === 'worldmap:brindlemere') && p.t.includes('Brindlemere'), `in Rowan's house: the area page shows Brindlemere (got ${J(p.t)})`);
  must(dm && dm.x === 32 + Math.round((door[0] * 16 + 8) / 4) - 2 && dm.y === 34 + Math.round((door[1] * 16 + 8) / 4) - 2, `the mark on the house's door ${J(door)} (got ${J(dm)})`);
  await g.press('X'); await g.waitFor('window.__closed === true', 5000);
  must(await g.ev('return __main.engine.input.top().name') === 'walk', 'B closes from the area page');
  // 5. a "self" room: the catacombs show themselves, titled with their own name, no road names
  await g.ev(`await window.__game.actions.travel('catacombs#up'); return 1`); await g.idle(8000);
  await open();
  p = await page();
  must(p.d.some((x) => x.id === 'worldmap:catacombs') && p.t.includes('The Catacombs'), `the catacombs: their own map and name (got ${J(p.t)})`);
  must(!p.t.some((t) => ["Wrecker's Coast", 'Larkspur Fields', 'Willowfen', 'Brindlemere', 'Rimewater Glacier'].includes(t)), `no road names on a room (got ${J(p.t)})`);
  await g.press('C'); await g.waitFor('window.__game.worldmap && window.__game.worldmap.view === "world"', 5000);
  must(J(await g.ev('return window.__game.worldmap.cursor')) === '[2,3]', `the world from the catacombs: the cursor on Thornwood (got ${J(await g.ev('return window.__game.worldmap.cursor'))})`);
  await g.press('X'); await g.waitFor('window.__closed === true', 5000);
  // 6. a map in no area opens on the world
  await g.ev(`delete __main.engine.content.world.areas.thornwood.rooms.catacombs; return 1`);
  await open();
  must(J(await g.ev('return window.__game.worldmap')) === J({ view: 'world', cursor: [1, 3] }), `a map in no area: straight to the world, the cursor on the start's area (got ${J(await g.ev('return window.__game.worldmap'))})`);
  const nd = (await page()).d;
  must(nd.some((x) => x.kind === 'rect' && x.x === 60 && x.y === 124 && x.w === 50 && x.h === 1), `the frame on the start's area, Brindlemere's cell at 60,124 (got ${J(nd.filter((x) => x.kind === 'rect' && x.h === 1).slice(0, 4))})`);
  let marks = 0; for (let i = 0; i < 4; i++) { await g.wait(200); marks += (await page()).d.filter(isMark).length; }
  must(marks === 0, `no mark: Rowan is in no area (got ${marks})`);
  await g.press('C'); await g.waitFor('window.__closed === true', 5000);
  must(await g.ev('return __main.engine.input.top().name') === 'walk' && g.errors.length === 0, `closed, walking, no errors (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-986: ${x && x.stack}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-986' : 'PASS step-986'); process.exit(failed ? 1 : 0);
