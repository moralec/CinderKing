// step 923 (core/store.js: the save under the game's own name): node plans/v2-save-key/tests/step-923.mjs (build folder)
// Engine rework, Phase 1.1, row 1.1.5 and "The save's name" (docs/designs/engine-rework/design.md; approved 30 Nov): store.js loses
// SAVE_KEY; hasSave(storage, content), writeSave(state, storage, when, content) and readSave(storage, content) use
// content.game.save_key. In Node, on the sample game's content (save_key "sample.save") and on CinderKing's ("cinderking.save", so no
// save moves): kept save 6 (assets/P-6-morning.json, a copy of tests/saves/P-6-morning.json) still loads.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-923: ${msg}`); } };
const J = (x) => JSON.stringify(x);
const here = path.dirname(new URL(import.meta.url).pathname);
try {
  const store = await import(pathToFileURL(path.resolve('core/store.js')).href);
  const { loadContent } = await import(pathToFileURL(path.resolve('core/content.js')).href);
  const contentOf = (dir) => loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(dir, p), 'utf8')));
  const sample = await contentOf('test/sample-game'), cinder = await contentOf('.');
  must(sample.game.save_key === 'sample.save' && cinder.game.save_key === 'cinderking.save', `set-up: the save names are sample.save and cinderking.save (got ${J([sample.game.save_key, cinder.game.save_key])})`);
  must(!('SAVE_KEY' in store), 'core/store.js no longer exports SAVE_KEY (each game names its own save)');
  const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); } }; };
  // 1. with the sample's content: writeSave stores under sample.save; hasSave is true; readSave returns the state
  const { newState } = await import(pathToFileURL(path.resolve('core/state.js')).href);
  const st = newState(sample.game, sample.srd.rules); st.rng = 7;
  const s1 = mem();
  const ok = store.writeSave(st, s1, '2026-11-30T12:00:00.000Z', sample);
  must(ok === true, `writeSave returns true (got ${J(ok)})`);
  must(J([...s1.m.keys()]) === J(['sample.save']), `writeSave stores under sample.save and nothing else (keys ${J([...s1.m.keys()])})`);
  must(store.hasSave(s1, sample) === true, 'hasSave(storage, content) is true for the sample game');
  const r1 = store.readSave(s1, sample);
  must(r1 && r1.dropped.length === 0 && r1.state.hero.name === 'Tamsin' && r1.state.at.map === st.at.map, `readSave returns the state, nothing dropped (got ${J(r1 && {dropped: r1.dropped, name: r1.state.hero.name, at: r1.state.at})})`);
  // 2. with only a cinderking.save entry in the store, the sample game has no save
  const s2 = mem(); s2.setItem('cinderking.save', [...s1.m.values()][0]);   // the record writeSave made, whatever its name
  must(store.hasSave(s2, sample) === false, 'with only cinderking.save in the store, hasSave for the sample game is false');
  must(store.readSave(s2, sample) === null, 'and readSave gives null');
  must(store.hasSave(s2, cinder) === true, 'while CinderKing (save_key cinderking.save) sees it');
  // 3. CinderKing keeps cinderking.save: kept save 6 loads, nothing dropped, the state the file's (time stamp left out)
  const text = fs.readFileSync(path.join(here, '..', 'assets', 'P-6-morning.json'), 'utf8');
  const s3 = mem(); s3.setItem('cinderking.save', text);
  const r3 = store.readSave(s3, cinder);
  const canon = (x) => (Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canon(x[k])])) : x);
  const bare = (s) => { const o = { ...s }; delete o.saved; return J(canon(o)); };
  must(r3 && r3.dropped.length === 0, `kept save 6 reads with nothing dropped (got ${J(r3 && r3.dropped)})`);
  must(r3 && bare(r3.state) === bare(JSON.parse(text)), 'kept save 6 gives the file\'s state (time stamp left out)');
  const s4 = mem(); store.writeSave(r3.state, s4, '2026-11-30T13:00:00.000Z', cinder);
  must(J([...s4.m.keys()]) === J(['cinderking.save']), `CinderKing writes under cinderking.save (keys ${J([...s4.m.keys()])})`);
} catch (x) { failed++; console.log(`FAIL step-923: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-923' : 'PASS step-923'); process.exit(failed ? 1 : 0);
