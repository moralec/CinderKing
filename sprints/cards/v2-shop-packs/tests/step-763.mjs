// step 763 (data/shops.json, test/data-check.mjs): node plans/v2-shop-packs/tests/step-763.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; import {execFileSync} from 'node:child_process';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-763: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-763: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
let data = null;
try { data = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/shops.json'), 'utf8')); } catch (e) { must(false, 'data/shops.json must be valid JSON: ' + e.message); }
const want = {shops: 1, 'fenn-store': {keeper: 'mabel-fenn', wares: ['dagger', 'club', 'quarterstaff', 'shortbow', 'leather-armor', 'shield',
  'rope-hempen-50-feet', {id: 'torch', pack: 10}, {id: 'rations-1-day', pack: 2}, 'potion-of-healing']}};
must(same(data, want), `data/shops.json must be exactly the JSON on the page (got ${JSON.stringify(data)})`);
if (data) {
  const S = await load('core/shop-rules.js');
  const raw = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/srd/items.json'), 'utf8'));
  const items = Object.fromEntries(raw.items.map((x) => [x.id, x]));
  const w = S.wares(data['fenn-store'], items).map((x) => [x.id, x.price, x.pack]);
  must(same(w, [['dagger', 2, 1], ['club', 1, 1], ['quarterstaff', 1, 1], ['shortbow', 25, 1], ['leather-armor', 10, 1], ['shield', 10, 1],
    ['rope-hempen-50-feet', 1, 1], ['torch', 1, 10], ['rations-1-day', 1, 2], ['potion-of-healing', 50, 1]]), `Mabel's wares price as the author said: club and quarterstaff 1 gp each, torch (x10) and rations (x2) 1 gp (got ${JSON.stringify(w)})`);
}
const dc = fs.readFileSync(path.resolve(process.cwd(), 'test/data-check.mjs'), 'utf8');
must(/typeof w === 'string' \? w : w\.id/.test(dc), "test/data-check.mjs must read a ware's id as `typeof w === 'string' ? w : w.id`");
let out = '';
try { out = execFileSync('node', ['test/data-check.mjs'], {cwd: process.cwd(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}); }
catch (e) { out = String(e.stdout || '') + String(e.stderr || ''); }
must(/data-check: all good/.test(out), `node test/data-check.mjs must say "data-check: all good" (got: ${out.split('\n').filter((x) => /FAIL|Error/.test(x)).slice(0, 3).join(' | ')})`);
} catch (e) { failed++; console.log(`FAIL step-763: ${e && e.message}`); }
console.log(failed ? 'FAIL step-763' : 'PASS step-763'); process.exit(failed ? 1 : 0);
