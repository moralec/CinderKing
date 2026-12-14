// Review 80 (engine audit D1, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): one bad value no longer loses a save.
// Before: a `once` trigger with no id made markUsed push undefined, the save wrote null, and store.js broken() refused the whole
// save (hasSave false: Continue gone, the next save writing over it); game.json `save: 4` loaded, made hasSave true and readSave
// throw; newState wrote save 3, not SAVE_VERSION. Now the pack check names a once trigger with no id, markUsed takes only an id,
// store.js repairs the string lists (flags, used, asked, visited: what is not a string is dropped and listed in `dropped`), and
// loadContent refuses a game whose save version is not the store's.
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const S = await imp('core/store.js'), St = await imp('core/state.js'), { checkPack } = await imp('core/schema-check.js');
const { loadContent } = await imp('core/content.js');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8'));
const content = await loadContent(async (p) => read(p));
const schema = JSON.parse(fs.readFileSync(path.join(ROOT, 'engine/core/schema.json'), 'utf8'));

// (a) the pack check names a once trigger with no id
const pack = { triggers: [{ on: schema.triggers[0], once: true, do: [] }, { on: schema.triggers[0], once: true, id: 'ok-one', do: [] }] };
const found = checkPack(pack, schema, 'test.json');
must(found.some((f) => /^triggers\[0\]\.id$/.test(f.path)), 'the pack check names triggers[0].id, a once trigger with no id (' + JSON.stringify(found.map((f) => f.path)) + ')');
must(!found.some((f) => /^triggers\[1\]/.test(f.path)), 'and not the one with an id');

// (b) markUsed takes only an id
const st = St.newState(content.game, content.srd.rules);
try { St.markUsed(st, undefined); } catch { /* refused */ }
must(st.used.every((x) => typeof x === 'string'), 'markUsed with no id leaves used all strings (' + JSON.stringify(st.used) + ')');
must(st.save === S.SAVE_VERSION, 'newState writes the store\'s SAVE_VERSION (' + st.save + ')');

// (c) a save with a null in used and a number in flags: repaired, not refused
const mem = {}; const storage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
const good = St.newState(content.game, content.srd.rules);
good.flags = ['met-hale']; good.used = ['tip-a'];
S.writeSave(good, storage, '2026-12-14 09:00', content);
const key = Object.keys(mem)[0], obj = JSON.parse(mem[key]);
obj.used.push(null); obj.flags.push(7); obj.asked = ['x', false]; obj.visited = [...(obj.visited || []), null];
mem[key] = JSON.stringify(obj);
must(S.hasSave(storage, content) === true, 'a save with a null in used is still a save (hasSave true)');
let r = null; try { r = S.readSave(storage, content); } catch (e) { r = { threw: e.message }; }
must(r && r.state && r.state.used.join() === 'tip-a' && r.state.flags.join() === 'met-hale' && r.state.asked.join() === 'x', 'readSave keeps the strings (' + JSON.stringify(r && (r.state ? { used: r.state.used, flags: r.state.flags, asked: r.state.asked } : r)) + ')');
const dl = (r && r.dropped) || [];
must(['used:null', 'flags:7', 'asked:false', 'visited:null'].every((d) => dl.includes(d)), 'and lists what it dropped (' + JSON.stringify(dl) + ')');
// a save broken where the game relies on it is still refused
obj.hero = 'x'; mem[key] = JSON.stringify(obj);
must(S.hasSave(storage, content) === false, 'a save with no hero is still refused');

// (d) game.json save 4: refused when the content loads
let msg = '';
try { await loadContent(async (p) => { const j = read(p); if (p.endsWith('game.json')) j.save = 4; return j; }); } catch (e) { msg = e.message; }
must(/save/.test(msg), 'loadContent refuses game.json save 4 (' + (msg || 'it loaded') + ')');
console.log(ok ? 'PASS r80-save-one-bad-value' : 'FAIL r80-save-one-bad-value');
process.exit(ok ? 0 : 1);
