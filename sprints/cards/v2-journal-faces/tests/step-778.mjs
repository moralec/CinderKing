// step 778 (data): node plans/v2-journal-faces/tests/step-778.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {execFileSync} from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-778: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rd = (rel) => { try { return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8')); } catch (e) { must(false, `${rel} is not valid JSON: ${e.message}`); return null; } };
try {
const want = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-journal-faces/assets/data-778.json'), 'utf8'));
const texts = rd('data/texts.json'), lay = rd('data/layouts.json');
if (texts) {
  must(texts.journal && texts.journal.back === 'B: back' && texts.journal.now === 'Where I am', `texts.journal gets "back" and "now" (got ${JSON.stringify(texts.journal)})`);
  must(texts.journal && texts.journal.title === 'Quest' && texts.journal.none === 'Nothing to note yet.' && texts.menu.journal === 'Quest' && texts.items && texts.sheet, 'the other words are kept');
}
if (lay) {
  must(same(lay.journal, want['layouts.journal']), `layouts.journal is the asset's "layouts.journal" exactly (differs at ${Object.keys(want['layouts.journal']).filter((k) => !same((lay.journal || {})[k], want['layouts.journal'][k])).join(', ')})`);
  must(lay.items && lay.cover && lay.menu && lay.sheet && lay.parts && lay.talk, 'the other layouts are kept');
}
try { execFileSync('node', ['test/data-check.mjs'], {cwd: process.cwd(), stdio: 'pipe'}); } catch (e) { must(false, `test/data-check.mjs fails: ${String(e.stdout || '').split('\n').filter((l) => /FAIL|fail|Error/.test(l)).slice(0, 3).join(' | ')}`); }
} catch (e) { failed++; console.log(`FAIL step-778: ${e && e.message}`); }
console.log(failed ? 'FAIL step-778' : 'PASS step-778'); process.exit(failed ? 1 : 0);
