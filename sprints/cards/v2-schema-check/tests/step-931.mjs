// step 931 (core/content.js: the schema check at load): node plans/v2-schema-check/tests/step-931.mjs (build folder)
// loadContent(getJson) with no opts is as before (no `warnings` key); with opts.schema a faulty pack still loads and
// content.warnings names its file; with opts.check 'error' it throws a ContentError naming the file and the count. Sample game only.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-931: ${msg}`); } };
const ROOT = path.resolve('test/sample-game');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
// the keys loadContent gives today (card 522 and later)
const KEYS = ['game', 'cast', 'items', 'shops', 'texts', 'layouts', 'audio', 'overlays', 'covers', 'backdrops', 'battle', 'defeat',
  'srd', 'pack', 'chapters', 'maps'];
try {
  const { loadContent, ContentError } = await import(pathToFileURL(path.resolve('core/content.js')).href);
  const SCHEMA = JSON.parse(fs.readFileSync(path.resolve('core/schema.json'), 'utf8'));
  const FILE = read('data/game.json').packs[0].file;
  const clean = async (p) => read(p);
  const faulty = async (p) => { const d = read(p); if (p === FILE) d.start = [{ dance: 'jig' }].concat(d.start || [], [{ say: ['x'], loud: 1 }]); return d; };

  // same: no opts, no `warnings`, today's keys
  const a = await loadContent(clean);
  must(!('warnings' in a), 'without opts the content has a `warnings` key');
  must(KEYS.every((k) => k in a), `without opts the keys are ${Object.keys(a).join(',')}, want at least ${KEYS.join(',')}`);
  const a2 = await loadContent(faulty);
  must(!('warnings' in a2), 'without opts a faulty pack is checked');
  // warn: clean gives [], faulty loads with its warnings
  const b = await loadContent(clean, { schema: SCHEMA, check: 'warn' });
  must(Array.isArray(b.warnings) && b.warnings.length === 0, `with opts the clean sample gives ${JSON.stringify(b.warnings)}`);
  const { warnings: bw, ...bRest } = b;
  must(JSON.stringify(bRest) === JSON.stringify(a), 'with opts the rest of the content is not the same as without');
  const c = await loadContent(faulty, { schema: SCHEMA, check: 'warn' });
  must(Array.isArray(c.warnings) && c.warnings.length === 2, `with opts a pack with two faults gives ${c.warnings && c.warnings.length} warnings`);
  must((c.warnings || []).every((w) => w.file === FILE && typeof w.path === 'string' && typeof w.what === 'string'), `the warnings do not name ${FILE}: ${JSON.stringify(c.warnings)}`);
  must(c.pack && Array.isArray(c.pack.start) && c.pack.start[0].dance === 'jig', 'the faulty pack did not load as it is');
  // error: the first warning is thrown, with the file and the count
  let err = null;
  try { await loadContent(faulty, { schema: SCHEMA, check: 'error' }); } catch (e) { err = e; }
  must(err instanceof ContentError, `with check 'error' a faulty pack gives ${err ? err.name + ': ' + err.message : 'no error'}`);
  if (err) {
    must(err.file === FILE, `the error's file is ${JSON.stringify(err.file)}, want ${FILE}`);
    must(err.message.includes(FILE) && /\b2\b/.test(err.message) && err.message.includes('start[0]'), `the message lacks the file, the path or the count: ${err.message}`);
  }
  const d = await loadContent(clean, { schema: SCHEMA, check: 'error' });
  must(Array.isArray(d.warnings) && d.warnings.length === 0, 'with check \'error\' the clean sample does not load');
} catch (e) { failed++; console.log(`FAIL step-931: threw ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
console.log(failed ? `step-931: ${failed} check(s) failed` : 'step-931: all checks pass');
process.exit(failed ? 1 : 0);
