// step 926 (hook.js: the hook's save under the game's own name): node plans/v2-save-key/tests/step-926.mjs (build folder)
// Engine rework, "The save's name" (docs/designs/engine-rework/design.md; approved 30 Nov): the hook's save action writes with
// writeSave(state, storage, when, content); its load reads with readSave(storage, content), as before. On the sample game
// (save_key "sample.save"), in the browser: the hook's save stores under sample.save, never cinderking.save, and its load reads it back.
import { openSample, arrow } from './_sample.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-926: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-926: no answer in 150 s'); process.exit(1); }, 150000);
const J = (x) => JSON.stringify(x);
let g = null;
try {
  g = await openSample();
  await g.ev('localStorage.clear(); return 1');
  const ok = await g.ev('return window.__game.actions.save()');
  must(ok === true, `the hook's save returns true (got ${J(ok)})`);
  const keys = await g.ev('return Object.keys(localStorage)');
  must(J(keys) === J(['sample.save']), `the hook's save stores under sample.save only (keys ${J(keys)})`);
  const at = await g.ev('return window.__game.player');
  // walk away, then load: back where the save was
  await arrow(g, 'up');
  const loaded = await g.ev('return window.__game.actions.load()');
  await g.waitFor('window.__game.idle', 4000);
  const back = await g.ev('return window.__game.player');
  must(loaded === true && back.map === at.map && back.x === at.x && back.y === at.y, `the hook's load reads sample.save back: the hero at ${at.map} ${at.x},${at.y} (load ${J(loaded)}, at ${J(back)})`);
  must(g.errors.length === 0, `no errors on the page (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-926: ${x && x.message}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-926' : 'PASS step-926'); process.exit(failed ? 1 : 0);
