// step 924 (core/content.js: save_key is required): node plans/v2-save-key/tests/step-924.mjs (build folder)
// Engine rework, "The save's name" (docs/designs/engine-rework/design.md; approved 30 Nov): loadContent stops with one line naming
// data/game.json and save_key when the field is missing or empty. In Node, on the sample game's data with game.json changed in memory.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-924: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
  const { loadContent, ContentError } = await import(pathToFileURL(path.resolve('core/content.js')).href);
  const read = (p) => JSON.parse(fs.readFileSync(path.join('test/sample-game', p), 'utf8'));
  const withGame = (fn) => async (p) => { const o = read(p); if (p === 'data/game.json') fn(o); return o; };
  const tryLoad = async (fn) => { try { await loadContent(withGame(fn)); return null; } catch (e) { return e; } };
  // 1. as it is: it loads, and keeps the name
  const ok = await tryLoad(() => {});
  must(ok === null, `the sample game loads (got ${ok && ok.message})`);
  // 2. no save_key, an empty one, a number: a ContentError naming data/game.json and save_key, in one line
  for (const [what, fn] of [['without save_key', (o) => { delete o.save_key; }], ['with save_key ""', (o) => { o.save_key = ''; }], ['with save_key 5', (o) => { o.save_key = 5; }]]) {
    const e = await tryLoad(fn);
    must(e, `loadContent on a game.json ${what} throws`);
    if (e) {
      must(e instanceof ContentError && e.name === 'ContentError', `${what}: the error is a ContentError (got ${e.name}: ${e.message})`);
      must(e.field === 'save_key' && e.file === 'data/game.json', `${what}: its field is save_key and its file data/game.json (got ${J([e.field, e.file])})`);
      must(/data\/game\.json/.test(e.message) && /save_key/.test(e.message) && !/\n/.test(e.message), `${what}: one line naming data/game.json and save_key (got ${J(e.message)})`);
    }
  }
} catch (x) { failed++; console.log(`FAIL step-924: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-924' : 'PASS step-924'); process.exit(failed ? 1 : 0);
