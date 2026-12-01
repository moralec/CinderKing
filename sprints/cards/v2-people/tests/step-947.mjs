// step 947 (core/schema.json: a place's face and walk, the cast's wander): node plans/v2-people/tests/step-947.mjs (build folder)
// Design docs/designs/behaviour-pieces/DESIGN.md D9 (approved 1 Dec). The file parses; it keeps "schema": 1 and its five parts (none
// changed); `places.face` lists "hero" (first: the default) and "keep" (Solarus's NPC subtypes 1 and 0); `places.walk` lists "wander"
// (Tuxemon's char_wander); `cast.wander` lists "pause_ms"; the note names them. The data checker reads them (step 948).
import fs from 'node:fs'; import path from 'node:path';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-947: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
  let S = null;
  try { S = JSON.parse(fs.readFileSync(path.resolve('core/schema.json'), 'utf8')); } catch (e) { must(false, `core/schema.json does not parse: ${e.message}`); }
  if (S) {
    must(S.schema === 1, '"schema" is still 1');
    for (const k of ['commands', 'conditions', 'triggers', 'objects', 'pages']) must(k in S, `the part ${k} is still there`);
    must(Object.keys(S.commands).length === 24 && J(S.objects) === J(['door', 'exit', 'block', 'zone', 'spot', 'counter']) && J(S.pages) === J(['shop', 'book', 'loot'])
      && J(S.triggers) === J(['enter', 'wear', 'win', 'level', 'hurt']), 'commands, objects, pages and triggers are as before');
    must(S.places && J(S.places.face) === J(['hero', 'keep']), `places.face is ["hero", "keep"], the default first (got ${J(S.places && S.places.face)})`);
    must(S.places && J(S.places.walk) === J(['wander']), `places.walk is ["wander"] (got ${J(S.places && S.places.walk)})`);
    must(J(Object.keys(S.places || {})) === J(['face', 'walk']), 'places lists face and walk, nothing more');
    must(S.cast && J(S.cast.wander) === J(['pause_ms']) && J(Object.keys(S.cast)) === J(['wander']), `cast.wander is ["pause_ms"] (got ${J(S.cast)})`);
    must(/behaviour-pieces/.test(S.note || '') && /schema-check/.test(S.note || ''), 'the note names the behaviour-pieces design, and still the loader (schema-check)');
  }
} catch (e) { failed++; console.log(`FAIL step-947: threw ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
console.log(failed ? `step-947: ${failed} check(s) failed` : 'step-947: all checks pass');
process.exit(failed ? 1 : 0);
