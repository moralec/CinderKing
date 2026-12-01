// step 821 (core/store.js: the replies asked are saved and read back): node plans/v2-replies-once/tests/step-821.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-821: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-821: ${msg}`); } };
try {
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/store.js'), 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'core/store.js: pure, named exports only');
const S = await load('core/store.js'); const St = await load('core/state.js');
// the build folder's own data as Content (A1): game.json's files, the first pack, items as one table
const rd = (p) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), p), 'utf8'));
const game = rd('data/game.json'); const content = {game};
for (const [k, p] of Object.entries(game.files)) if (k !== 'srd') content[k] = rd(p);
content.srd = {}; for (const [k, p] of Object.entries(game.files.srd || {})) content.srd[k] = rd(p);
content.pack = rd(game.packs[0].file);
const table = {}; for (const it of (content.srd.items && content.srd.items.items) || []) table[it.id] = it; for (const it of (content.items && content.items.list) || []) table[it.id] = it;
content.items = table;
const storage = (init = {}) => { const m = new Map(Object.entries(init)); return {map: m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }}; };
const when = '2026-12-03T19:20:11Z';
must(S.SAVE_VERSION === 2, `SAVE_VERSION stays 2 (got ${S.SAVE_VERSION})`);
// 1. asked is written and read back
const st = St.newState(game, content.srd.rules);
st.asked = ['orwyn.tell-me-about-my-father.active-lost-things', 'pella-thrushcombe.anything-to-eat']; st.used = ['oak-shield']; st.flags = ['storm-night'];
const box = storage();
must(S.writeSave(st, box, when, content) === true, 'writeSave returns true');
const rec = JSON.parse(box.getItem(game.save_key) || '{}');
must(JSON.stringify(rec.asked) === JSON.stringify(st.asked), `the save record holds asked (got ${JSON.stringify(rec.asked)})`);
must(rec.save === 2 && JSON.stringify(rec.used) === '["oak-shield"]' && JSON.stringify(rec.flags) === '["storm-night"]', 'the other keys are still written');
let back = null; try { back = S.readSave(box, content); } catch (e) { must(false, `readSave throws: ${e.message}`); }
must(back && JSON.stringify(back.state.asked) === JSON.stringify(st.asked), `asked comes back on load (got ${JSON.stringify(back && back.state.asked)})`);
must(back && JSON.stringify(back.state.used) === '["oak-shield"]', 'used comes back too');
// 2. a save written before this card (no asked) still loads, with asked []
delete rec.asked;
const oldBox = storage({[game.save_key]: JSON.stringify(rec)});
must(S.hasSave(oldBox, content) === true, 'a save with no asked is still a save (hasSave true)');
let old = null; try { old = S.readSave(oldBox, content); } catch (e) { must(false, `readSave of a save with no asked throws: ${e.message}`); }
must(old && Array.isArray(old.state.asked) && old.state.asked.length === 0, `a save with no asked loads with asked: [] (got ${JSON.stringify(old && old.state.asked)})`);
// a version 1 save (no notes, seen, asked) is upgraded and gets asked [] too
const v1 = {...rec, save: 1}; delete v1.notes; delete v1.seen;
let up = null; try { up = S.readSave(storage({[game.save_key]: JSON.stringify(v1)}), content); } catch (e) { must(false, `readSave of a version 1 save throws: ${e.message}`); }
must(up && Array.isArray(up.state.asked) && up.state.asked.length === 0 && up.state.save === 2, `a version 1 save loads as version 2 with asked: [] (got ${JSON.stringify(up && {save: up.state.save, asked: up.state.asked})})`);
// 3. asked of the wrong kind: the save is broken (null, never a throw; hasSave agrees)
for (const bad of ['x', [1, 2], {a: true}, null]) {
  const b = storage({[game.save_key]: JSON.stringify({...rec, asked: bad})});
  let r = 'threw'; try { r = S.readSave(b, content); } catch (e) { r = 'threw: ' + e.message; }
  must(r === null, `asked ${JSON.stringify(bad)}: readSave returns null (got ${typeof r === 'string' ? r : JSON.stringify(r && r.state && r.state.asked)})`);
  let h = 'threw'; try { h = S.hasSave(b, content); } catch (e) { h = 'threw'; }
  must(h === false, `asked ${JSON.stringify(bad)}: hasSave is false (got ${h})`);
}
} catch (e) { failed++; console.log(`FAIL step-821: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-821' : 'PASS step-821'); process.exit(failed ? 1 : 0);
