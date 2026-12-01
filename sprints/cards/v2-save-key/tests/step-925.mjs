// step 925 (pages/title.js, pages/menu.js: the save under the game's own name): node plans/v2-save-key/tests/step-925.mjs (build folder)
// Engine rework, "The save's name" (docs/designs/engine-rework/design.md; approved 30 Nov): the title asks hasSave(storage, content) and
// the Save page writes with writeSave(state, storage, when, content). On the sample game (save_key "sample.save"), in the browser: the
// Save page stores under sample.save, never cinderking.save; the title offers Continue for a sample.save, not for a cinderking.save.
import { openSample } from './_sample.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-925: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-925: no answer in 150 s'); process.exit(1); }, 150000);
const J = (x) => JSON.stringify(x);
let g = null;
try {
  g = await openSample();
  // 1. the Save page (the menu's Save): under sample.save, and nothing under cinderking.save
  await g.ev(`localStorage.clear(); window.__SV = 'open'; __main.engine.pages.openSave(__main.engine).then((ok) => { window.__SV = ok; }, (x) => { window.__SV = 'threw ' + x.message; }); return 1`);
  for (let i = 0; i < 10 && (await g.ev('return window.__SV')) === 'open'; i++) { await g.wait(300); await g.press('Space'); }
  const sv = await g.ev('return window.__SV');
  must(sv === true, `the Save page says it saved (got ${J(sv)})`);
  const keys = await g.ev('return Object.keys(localStorage)');
  must(J(keys) === J(['sample.save']), `the Save page stores under sample.save only (keys ${J(keys)})`);
  const text = await g.ev(`return localStorage.getItem('sample.save') || localStorage.getItem('cinderking.save')`);
  must(text, 'set-up: a save was written');
  const word = await g.ev('return __main.engine.content.texts.title.continue');
  const hasContinue = () => g.ev(`const w = ${J(word)}; return __main.engine.text.drawn().some((t) => t.text.includes(w))`);
  // 2. only a cinderking.save in the store: the sample game's title has no Continue
  await g.ev(`localStorage.clear(); localStorage.setItem('cinderking.save', ${J(text)}); return 1`);
  await g.reload();
  must(!(await hasContinue()), `with only cinderking.save in the store the title offers no "${word}"`);
  // 3. a sample.save: Continue is offered
  await g.ev(`localStorage.clear(); localStorage.setItem('sample.save', ${J(text)}); return 1`);
  await g.reload();
  must(await hasContinue(), `with sample.save in the store the title offers "${word}"`);
  must(g.errors.length === 0, `no errors on the page (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-925: ${x && x.message}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-925' : 'PASS step-925'); process.exit(failed ? 1 : 0);
