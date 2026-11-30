// step 770 (data): node plans/v2-items-card/tests/step-770.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {execFileSync} from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-770: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rd = (rel) => { try { return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8')); } catch (e) { must(false, `${rel} is not valid JSON: ${e.message}`); return null; } };
try {
const want = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-items-card/assets/data-770.json'), 'utf8'));
const texts = rd('data/texts.json'), lay = rd('data/layouts.json'), items = rd('data/items.json'), srd = rd('data/srd/items.json');
if (texts) {
  must(same(texts.card, want['texts.card']), `data/texts.json "card" is the asset's "texts.card" exactly (differs at ${Object.keys(want['texts.card']).filter((k) => !same((texts.card || {})[k], want['texts.card'][k])).slice(0, 5).join(', ')})`);
  for (const [k, v] of Object.entries(want['texts.items+'])) must(texts.items && texts.items[k] === v, `texts.items.${k} is ${JSON.stringify(v)} (got ${JSON.stringify(texts.items && texts.items[k])})`);
  must(texts.items && texts.items.drank === 'You drink it. HP {hp}/{max}.' && texts.menu && texts.menu.items === 'Items' && texts.sheet, 'the other words of texts.json are kept');
}
if (lay) {
  must(same(lay.card, want['layouts.card']), 'data/layouts.json "card" is the asset\'s "layouts.card" exactly');
  for (const [k, v] of Object.entries(want['layouts.items+'])) must(lay.items && same(lay.items[k], v), `layouts.items.${k} is ${JSON.stringify(v)} (got ${JSON.stringify(lay.items && lay.items[k])})`);
  must(lay.items && same(lay.items.list, [20, 32, 280, 144]) && same(lay.items.box, [4, 190, 312, 46]) && lay.cover && lay.journal, 'the other numbers of layouts.json are kept');
}
if (items) {
  const by = Object.fromEntries(items.list.map((i) => [i.id, i]));
  for (const [id, notes] of Object.entries(want['items.json use notes'])) for (const [k, v] of Object.entries(notes)) must(by[id] && by[id][k] === v, `items.json ${id}.${k} is ${JSON.stringify(v)} (got ${JSON.stringify(by[id] && by[id][k])})`);
  must(by['brass-key'] && by['brass-key'].icon === 'ui:key' && by['brass-key'].quest === true && by['fathers-note'] && by['fathers-note'].read && by['healing-draught'].use_note === "Elder Maren's draught. I'll drink it when I'm hurt.", 'the rest of items.json is kept');
  must(items.list.filter((i) => i.kind !== 'keepsake').length === 4, `items.json still has its 4 items besides the keepsakes (CK-165, 28 Nov) (got ${items.list.length})`);
}
if (srd) {
  const by = Object.fromEntries(srd.items.map((i) => [i.id, i]));
  for (const [id, r] of Object.entries(want['srd ranges'])) must(by[id] && same(by[id].range, r), `srd ${id}.range is ${JSON.stringify(r)} (got ${JSON.stringify(by[id] && by[id].range)})`);
  must(srd.items.length === 87 && same(by.shortbow.range, [80, 320]) && by.dagger.damage === '1d4' && same(by.dagger.properties, ['finesse', 'light', 'thrown', 'monk']), 'the rest of srd/items.json is kept (87 items, the bows keep their ranges)');
}
try { execFileSync('node', ['test/data-check.mjs'], {cwd: process.cwd(), stdio: 'pipe'}); } catch (e) { must(false, `test/data-check.mjs fails: ${String(e.stdout || '').split('\n').filter((l) => /FAIL|fail|Error/.test(l)).slice(0, 3).join(' | ')}`); }
} catch (e) { failed++; console.log(`FAIL step-770: ${e && e.message}`); }
console.log(failed ? 'FAIL step-770' : 'PASS step-770'); process.exit(failed ? 1 : 0);
