// step 985 (core/content.js, main.js, systems/walk.js, test/data-check.mjs: the world file, its check, X opens the map page):
// node plans/v2-map-m1/tests/step-985.mjs (build folder)
// Design map-screen (approved 8 Dec 2026), "The world file": game.json files.world names it (optional); main.js reads and checks it
// with core/content.js checkWorld, which throws naming the field; layouts.worldmap is needed with it. test/data-check.mjs checks the
// same, the two pictures, and that each room's door or spot is on its area's map. The walk, given `map` with a world and
// engine.pages.openWorldMap, opens it and is busy until it closes; without either, nothing.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
import { openGame, worldGame, SAMPLE_WORLD, WORLDMAP_LOOK } from './_map.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-985: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-985: no answer in 240 s'); process.exit(1); }, 240000);
const J = (x) => JSON.stringify(x);
const copy = (o) => JSON.parse(JSON.stringify(o));
const dirs = [];
let g = null;
try {
  // 1. checkWorld: a good world passes; each fault throws naming its field
  const C = await import(pathToFileURL(path.resolve('core/content.js')).href);
  must(typeof C.checkWorld === 'function', 'core/content.js exports checkWorld');
  const game = { maps: ['sample-hall', 'sample-yard', 'sample-lamp'] }, layouts = { worldmap: WORLDMAP_LOOK };
  const run = (w, L = layouts) => { try { C.checkWorld(w, game, L, 'data/world.json'); return ''; } catch (e) { return e.message || String(e); } };
  if (typeof C.checkWorld === 'function') {
    must(run(SAMPLE_WORLD) === '', `the sample world passes (got ${J(run(SAMPLE_WORLD))})`);
    const bad = (why, f, re) => { const w = copy(SAMPLE_WORLD); f(w); const m = run(w); must(re.test(m), `${why}: throws naming it (got ${J(m)})`); };
    bad('world not 1', (w) => { w.world = 2; }, /world/);
    bad('no name', (w) => { delete w.name; }, /name/);
    bad('a grid of 0', (w) => { w.grid = [0, 1]; }, /grid/);
    bad('no grey picture', (w) => { delete w.grey; }, /grey/);
    bad('a cell of 0 px', (w) => { w.cell = [50, 0]; }, /cell/);
    bad('a cell missing', (w) => { delete w.areas['the-headland']; }, /areas/);
    bad('two areas on a cell', (w) => { w.areas['the-headland'].at = [0, 0]; }, /areas\.the-headland\.at/);
    bad('an area outside the grid', (w) => { w.areas['the-headland'].at = [2, 0]; }, /areas\.the-headland\.at/);
    bad('an id in capitals', (w) => { w.areas['The-Cape'] = w.areas['the-headland']; delete w.areas['the-headland']; }, /The-Cape/);
    bad('an area with no name', (w) => { delete w.areas['the-headland'].name; }, /areas\.the-headland\.name/);
    bad('a map not in the game', (w) => { w.areas['the-headland'].map = 'no-such-map'; }, /areas\.the-headland\.map/);
    bad('a map in two areas', (w) => { w.areas['the-headland'].map = 'sample-yard'; }, /sample-yard/);
    bad('a room in two areas', (w) => { w.areas['the-headland'].rooms = { 'sample-lamp': 'self' }; }, /sample-lamp/);
    bad('a room by a door with no area map', (w) => { w.areas['the-headland'].rooms = { 'sample-lamp': 'stairs' }; delete w.areas['the-shore'].rooms['sample-lamp']; }, /rooms\.sample-lamp/);
    const noLook = run(SAMPLE_WORLD, {});
    must(/worldmap/.test(noLook), `a world with no layouts.worldmap throws naming worldmap (got ${J(noLook)})`);
  }
  // 2. test/data-check.mjs on a game with the world: good; a room at a door that is not there is named
  const node = (dir) => { try { return execFileSync('node', ['test/data-check.mjs', '--content', dir], { encoding: 'utf8', stdio: 'pipe' }); } catch (e) { return 'EXIT ' + (e.stdout || '') + (e.stderr || ''); } };
  const good = worldGame(); dirs.push(good);
  const out = node(good);
  must(/data-check: all good/.test(out) && !/^EXIT/.test(out), `data-check passes the sample game with its world (got ${J(out.slice(-300))})`);
  const w2 = copy(SAMPLE_WORLD); w2.areas['the-shore'].rooms['sample-hall'] = 'gate';
  const badDoor = worldGame({ world: w2 }); dirs.push(badDoor);
  const out2 = node(badDoor);
  must(/^EXIT/.test(out2) && /rooms\.sample-hall/.test(out2) && /gate/.test(out2), `data-check names a room's door that is not on the map (got ${J(out2.slice(-300))})`);
  fs.rmSync(path.join(good, 'assets/world/coast-grey.png'));
  const out3 = node(good);
  must(/^EXIT/.test(out3) && /coast-grey\.png/.test(out3), `data-check names a missing world picture (got ${J(out3.slice(-300))})`);
  // 3. main.js: the world read and checked at the start; a broken one stops the start naming the field
  const ok = worldGame(); dirs.push(ok);
  g = await openGame(ok);
  const w = await g.ev('return __main.engine.content.world');
  must(w && w.name === SAMPLE_WORLD.name && J(w.grid) === '[2,1]', `main.js reads files.world into engine.content.world (got ${J(w && w.name)})`);
  // 4. the walk: `map` with a world and openWorldMap opens it, busy until it closes; once, not twice
  const r = await g.ev(`const e = __main.engine; window.__open = 0; let done;
    e.pages.openWorldMap = (en) => { window.__open++; window.__eng = en === e; return new Promise((q) => { done = q; }); };
    window.__done = () => done(); return 1`);
  await g.press('C'); await g.wait(400);
  must(await g.ev('return [window.__open, window.__eng]').then(J) === '[1,true]', `C opens engine.pages.openWorldMap(engine) once (got ${J(await g.ev('return [window.__open, window.__eng]'))})`);
  must(await g.ev('return window.__main.engine.walk.busy()') === true, 'the walk is busy while the map is open');
  await g.press('C'); await g.press('ArrowUp'); await g.wait(400);
  must(await g.ev('return window.__open') === 1, 'while it is open the walk starts nothing else (one open)');
  await g.ev('window.__done(); return 1'); await g.wait(300);
  must(await g.ev('return window.__main.engine.walk.busy()') === false, 'when it closes the walk is free again');
  await g.ev('window.__game.actions.pressMap(); return 1'); await g.wait(300);
  must(await g.ev('return window.__open') === 2, 'the hook\'s pressMap opens it too');
  await g.ev('window.__done(); return 1'); await g.wait(200);
  // with no openWorldMap (a game whose engine has no map page yet): nothing, no error
  await g.ev('delete __main.engine.pages.openWorldMap; return 1');
  await g.press('C'); await g.wait(300);
  must(await g.ev('return window.__main.engine.walk.busy()') === false && g.errors.length === 0, `no map page: C does nothing, no error (got ${J(g.errors.slice(0, 2))})`);
  await g.close(); g = null;
  // the build's own game (no world in its game.json): C does nothing even with a map page
  g = await openGame(null);
  await g.ev('window.__open = 0; __main.engine.pages.openWorldMap = async () => { window.__open++; }; return 1');
  await g.press('C'); await g.wait(300);
  must(await g.ev('return [window.__open, !!__main.engine.content.world]').then(J) === '[0,false]', 'a game with no world: C does nothing');
  await g.close(); g = null;
  // a broken world stops the start, naming the field
  const w3 = copy(SAMPLE_WORLD); w3.areas['the-headland'].at = [0, 0];
  const broken = worldGame({ world: w3 }); dirs.push(broken);
  const e1 = (await openGame(broken, { startError: true })).error;
  must(/areas\.the-headland\.at/.test(e1), `a broken world stops the start naming areas.the-headland.at (got ${J(e1)})`);
  const noLook = worldGame({ look: false }); dirs.push(noLook);
  const e2 = (await openGame(noLook, { startError: true })).error;
  must(/worldmap/.test(e2), `a world with no layouts.worldmap stops the start naming worldmap (got ${J(e2)})`);
} catch (x) { failed++; console.log(`FAIL step-985: ${x && x.stack}`); }
if (g) await g.close(); clearTimeout(dog);
for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
console.log(failed ? 'FAIL step-985' : 'PASS step-985'); process.exit(failed ? 1 : 0);
