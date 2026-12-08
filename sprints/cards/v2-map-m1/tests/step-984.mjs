// step 984 (core/state.js, core/store.js, systems/walk.js, the two game.json, test/review/r26-store.mjs: visited, save version 3):
// node plans/v2-map-m1/tests/step-984.mjs (build folder)
// Design map-screen (approved 8 Dec 2026), "What is remembered": state.visited, the maps Rowan has stood on in the order first
// entered; a new game starts with the start map; each map entered is added once. The save goes to version 3: a version 2 save gets
// visited = its own map; a visited that is not a list of words is a broken save; a visited map the game does not have is dropped and
// listed as `visited:<id>`. Both game.json (CinderKing's, the sample game's) say save 3.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { openGame } from './_map.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-984: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-984: no answer in 150 s'); process.exit(1); }, 150000);
const J = (x) => JSON.stringify(x);
const load = (rel) => import(pathToFileURL(path.resolve(rel)).href);
const json = (rel) => JSON.parse(fs.readFileSync(rel, 'utf8'));
let g = null;
try {
  const S = await load('core/store.js'), St = await load('core/state.js');
  const F = await import(pathToFileURL(path.resolve('plans/v2-pages-a/tests/fakes.mjs')).href);
  // 1. the version and both games
  must(S.SAVE_VERSION === 3, `store.js SAVE_VERSION is 3 (got ${S.SAVE_VERSION})`);
  for (const f of ['data/game.json', 'test/sample-game/data/game.json']) must(json(f).save === 3, `${f} says save 3 (got ${json(f).save})`);
  // 2. a new state: visited is the start map
  const content = F.loadGame(path.resolve('plans/v2-pages-a/assets/game'));
  content.game.save = S.SAVE_VERSION;
  const start = content.game.start.at.split('#')[0];
  const fresh = St.newState(content.game, {});
  must(fresh.save === 3 && J(fresh.visited) === J([start]), `newState: save 3, visited [${start}] (got ${fresh.save}, ${J(fresh.visited)})`);
  // 3. written and read back; a version 2 save upgraded; broken and unknown visited
  const st = F.fakeStorage();
  const s = { ...fresh, saved: '2026-12-08T10:00:00Z', visited: [start, 'rowan-house'] };
  must(S.writeSave(s, st, s.saved, content) === true, 'writeSave says it saved');
  const rec = JSON.parse(st.getItem(content.game.save_key || 'cinderking.save'));
  must(J(rec.visited) === J([start, 'rowan-house']), `the save holds visited (got ${J(rec.visited)})`);
  let r = S.readSave(st, content);
  must(r && J(r.state.visited) === J([start, 'rowan-house']) && r.dropped.length === 0, `read back whole (got ${J(r && [r.state.visited, r.dropped])})`);
  const store = (o) => F.fakeStorage({ [content.game.save_key || 'cinderking.save']: JSON.stringify(o) });
  const v2 = { ...rec, save: 2, at: { ...rec.at, map: 'rowan-house' } }; delete v2.visited;
  r = S.readSave(store(v2), content);
  must(r && r.state.save === 3 && J(r.state.visited) === '["rowan-house"]', `a version 2 save: visited = its own map (got ${J(r && r.state.visited)})`);
  r = S.readSave(store({ ...rec, visited: 'brindlemere' }), content);
  must(r === null && S.hasSave(store({ ...rec, visited: 'brindlemere' }), content) === false, 'visited not a list: a broken save (null, no Continue)');
  r = S.readSave(store({ ...rec, visited: [1] }), content);
  must(r === null, 'visited holding a number: a broken save');
  r = S.readSave(store({ ...rec, visited: [start, 'nowhere-at-all', start] }), content);
  must(r && J(r.state.visited) === J([start]) && J(r.dropped) === '["visited:nowhere-at-all"]', `an unknown visited map dropped and listed, a repeat kept once (got ${J(r && [r.state.visited, r.dropped])})`);
  // 4. in the browser: New game starts with the start map visited; entering a map adds it, once
  g = await openGame(null);
  const v0 = await g.ev('return window.__main.engine.state.visited');
  const here = await g.ev('return window.__main.engine.map.current().id');
  const startMap = await g.ev('return window.__main.engine.content.game.start.at.split("#")[0]');
  must(Array.isArray(v0) && v0[0] === startMap && v0.includes(here) && new Set(v0).size === v0.length,
    `after New game visited starts with the start map ${startMap} and holds ${here}, each once (got ${J(v0)})`);
  // there and back twice: each map once, in the order first entered
  for (const ref of ['rowan-house#door', 'brindlemere#rowan', 'rowan-house#door', 'brindlemere#rowan']) {
    await g.ev(`await window.__game.actions.travel('${ref}'); return 1`); await g.idle(8000);
  }
  const v1 = await g.ev('return window.__main.engine.state.visited');
  const want = [...new Set([...v0, 'rowan-house', 'brindlemere'])];
  must(J(v1) === J(want), `entering maps adds each once, in order (want ${J(want)}, got ${J(v1)})`);
  must(J(await g.ev('return window.__game.visited')) === J(want), 'the hook reads the same');
  must(g.errors.length === 0, `no errors on the page (got ${J(g.errors.slice(0, 2))})`);
} catch (x) { failed++; console.log(`FAIL step-984: ${x && x.stack}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-984' : 'PASS step-984'); process.exit(failed ? 1 : 0);
