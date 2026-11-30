// step 781 (data): node plans/v2-chronicle/tests/step-781.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {execFileSync} from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-781: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rd = (rel) => { try { return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8')); } catch (e) { must(false, `${rel} is not valid JSON: ${e.message}`); return null; } };
try {
const want = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-chronicle/assets/data-781.json'), 'utf8'));
const covers = rd('data/covers.json'), texts = rd('data/texts.json'), lay = rd('data/layouts.json');
if (covers) {
  for (const [id, h] of Object.entries(want['covers headings'])) { const c = covers.covers.find((c) => c.id === id); must(c && c.heading === h, `cover "${id}" has "heading": ${JSON.stringify(h)} (got ${JSON.stringify(c && c.heading)})`); }
  const p = covers.covers.find((c) => c.id === 'prologue');
  must(p && p.label === 'PROLOGUE' && p.title === 'A Small Place' && p.chronicle.length === 6 && covers.covers.length === 2, 'the rest of covers.json is kept');
}
if (texts) must(texts.cover && texts.cover.continue === 'Continue...' && texts.cover.more === 'A' && texts.menu && texts.journal, `texts.cover.continue is "Continue..." and the rest is kept (got ${JSON.stringify(texts.cover)})`);
if (lay) {
  must(lay.cover && same(lay.cover.chronicle, want['layouts.cover.chronicle']), 'layouts.cover.chronicle is the asset\'s exactly');
  must(lay.cover && same(lay.cover.image, [32, 24]) && same(lay.cover.text, [20, 40]) && lay.cover.cols === 35 && lay.items && lay.journal, 'the cover\'s other numbers and the other layouts are kept');
}
try { execFileSync('node', ['test/data-check.mjs'], {cwd: process.cwd(), stdio: 'pipe'}); } catch (e) { must(false, `test/data-check.mjs fails: ${String(e.stdout || '').split('\n').filter((l) => /FAIL|fail|Error/.test(l)).slice(0, 3).join(' | ')}`); }
} catch (e) { failed++; console.log(`FAIL step-781: ${e && e.message}`); }
console.log(failed ? 'FAIL step-781' : 'PASS step-781'); process.exit(failed ? 1 : 0);
