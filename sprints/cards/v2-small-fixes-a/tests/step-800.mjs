// step 800 (data): node plans/v2-small-fixes-a/tests/step-800.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {execFileSync} from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-800: ${msg}`); } };
const rd = (rel) => { try { return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8')); } catch (e) { must(false, `${rel} is not valid JSON: ${e.message}`); return null; } };
try {
const lay = rd('data/layouts.json');
if (lay) {
  must(lay.parts && lay.parts.title_ink === '#8a4a1c', `layouts.parts gets "title_ink": "#8a4a1c" (got ${JSON.stringify(lay.parts && lay.parts.title_ink)})`);
  must(lay.talk && lay.talk.name_ink === '#8a4a1c', `layouts.talk gets "name_ink": "#8a4a1c" (got ${JSON.stringify(lay.talk && lay.talk.name_ink)})`);
  must(lay.parts && lay.parts.ink === '#203020' && lay.parts.soft === '#587058' && lay.parts.card && lay.parts.panel, 'the other keys of layouts.parts are kept');
  must(lay.talk && lay.talk.ink === '#203020' && lay.talk.indent === 8 && lay.talk.measure && lay.talk.measure.cols_wide === 37 && lay.talk.box, 'the other keys of layouts.talk are kept');
  must(lay.items && lay.sheet && lay.shop && lay.menu && lay.journal && lay.book && lay.cover, 'the other layouts are kept');
}
try { execFileSync('node', ['test/data-check.mjs'], {cwd: process.cwd(), stdio: 'pipe'}); } catch (e) { must(false, `test/data-check.mjs fails: ${String(e.stdout || '').split('\n').filter((l) => /FAIL|fail|Error/.test(l)).slice(0, 3).join(' | ')}`); }
} catch (e) { failed++; console.log(`FAIL step-800: ${e && e.message}`); }
console.log(failed ? 'FAIL step-800' : 'PASS step-800'); process.exit(failed ? 1 : 0);
