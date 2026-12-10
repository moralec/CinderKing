// step 983 (config.js, input.js, hook.js: the `map` action, C on the keyboard; the hook's pressMap, visited and worldmap):
// node plans/v2-map-m1/tests/step-983.mjs (build folder)
// Design map-screen (approved 8 Dec 2026), "The button": X opens the map; on the keyboard C (X is already B). A new action `map`,
// never repeated when held; the hook can press it and read what Rowan has visited and what the map page shows.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { openGame } from './_map.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-983: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-983: no answer in 120 s'); process.exit(1); }, 120000);
const J = (x) => JSON.stringify(x);
const load = (rel) => import(pathToFileURL(path.resolve(rel)).href);
let g = null;
try {
  // 1. config.js: KeyC is the map; X and Escape stay B; the pad is not changed here (its X button is read on the device)
  const cfg = await load('config.js');
  const K = cfg.KEYS || (cfg.default && cfg.default.KEYS);
  must(K && K.KeyC === 'map', `config.js KEYS.KeyC is 'map' (got ${J(K && K.KeyC)})`);
  must(K && K.KeyX === 'b' && K.Escape === 'b' && K.KeyZ === 'a', 'X and Escape stay B, Z stays A');
  // 2. input.js: `map` is an action; pressed, it reaches the top mode once; held, it is not repeated
  const { createInput } = await load('input.js');
  const input = createInput(cfg.default || cfg);
  const got = [];
  input.push({ name: 'test-983', press(a) { got.push(a); } });
  let threw = null;
  try { input.press('map'); } catch (e) { threw = e.message; }
  must(threw === null && J(got) === '["map"]', `input.press('map') reaches the top mode (threw ${J(threw)}, got ${J(got)})`);
  let bad = null; try { input.press('nope'); } catch (e) { bad = e.message; }
  must(bad !== null, 'an unknown action still throws');
  // 3. in the browser: C reaches the walk as `map`, harmless there for now; the hook's pressMap, visited and worldmap
  g = await openGame(null);
  await g.ev(`const e = __main.engine; window.__seen = []; const top = e.input.top(); const p = top.press; top.press = function (a) { window.__seen.push(a); return p.apply(this, arguments); }; return 1`);
  await g.press('C'); await g.wait(300);
  must(J(await g.ev('return window.__seen')) === '["map"]', `C on the keyboard gives the walk 'map' (got ${J(await g.ev('return window.__seen'))})`);
  const r = await g.ev('return [typeof window.__game.actions.pressMap === "function" ? window.__game.actions.pressMap() : "none", window.__seen.slice()]');
  must(r[0] === true && J(r[1]) === '["map","map"]', `the hook's pressMap() presses map and returns true (got ${J(r)})`);
  const v = await g.ev('return window.__game.visited');
  must(Array.isArray(v), `__game.visited is a list (got ${J(v)})`);
  const v2 = await g.ev('const a = window.__game.visited; if (!Array.isArray(a)) return null; a.push("x"); return window.__game.visited.includes("x")');
  must(v2 === false, '__game.visited is a copy: changing it changes nothing');
  must(await g.ev('return window.__game.worldmap') === null, `__game.worldmap is null while the walk is on top (got ${J(await g.ev('return window.__game.worldmap'))})`);
  const wm = await g.ev(`const e = __main.engine; const m = {name: 'page:worldmap', press() {}, view: () => ({view: 'world', cursor: [2, 3]})}; e.input.push(m);
    const w = window.__game.worldmap; e.input.pop(m); return w`);
  must(J(wm) === J({ view: 'world', cursor: [2, 3] }), `__game.worldmap is the map page's view() while it is on top (got ${J(wm)})`);
  must(await g.ev('return window.__game.mode') === 'walk' && g.errors.length === 0, `still walking, no errors (got ${J(g.errors.slice(0, 2))})`);
} catch (x) { failed++; console.log(`FAIL step-983: ${x && x.stack}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-983' : 'PASS step-983'); process.exit(failed ? 1 : 0);
