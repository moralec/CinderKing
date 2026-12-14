// Review 81 (engine audit D2, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): content can rename things without breaking
// saves. Before, a flag, item, quest or map renamed in the data was dropped from every old save (an item, a quest) or silently lost
// (a flag, a used trigger), and the hero on a renamed map went back to the start. Now game.json may carry `renames: {flags, used,
// items, quests, maps}`, each {old: new}; readSave applies them before it drops anything unknown; loadContent refuses a bad one.
// A saved quest stage is kept within the stages the content names (the larger of its highest stage:<quest>:N in the packs and its number of advance commands).
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const S = await imp('core/store.js'), St = await imp('core/state.js'), { loadContent } = await imp('core/content.js');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8'));
const base = await loadContent(async (p) => read(p));
const quest = Object.keys(base.pack.quests).find((q) => JSON.stringify(base.pack).includes('stage:' + q + ':2'));
const item = Object.keys(base.items).find((k) => base.items[k].kind === 'weapon');
const map = base.game.maps[1] || base.game.maps[0];
must(quest && item && map, 'set-up: a quest with stage 2, a weapon, a map (' + [quest, item, map].join(', ') + ')');
// an old save, written before the renames: the old names
const mem = {}; const storage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
const st = St.newState(base.game, base.srd.rules);
st.flags = ['old-flag', 'kept-flag']; st.used = ['old-trigger']; st.bag = { 'old-sword': 1, [item]: 1 }; st.hero.worn = { weapon: 'old-sword' };
st.quests = { 'old-quest': { stage: 2, done: false }, [quest]: { stage: 99, done: false } }; st.notes = { 'old-quest': ['a note'] };
st.at = { map: 'old-map', spot: null, x: 3, y: 4, facing: 'down' }; st.visited = ['old-map'];
S.writeSave(st, storage, '2026-12-14 09:00', base);
// the content after the renames
const renames = { flags: { 'old-flag': 'new-flag' }, used: { 'old-trigger': 'new-trigger' }, items: { 'old-sword': item }, quests: { 'old-quest': quest }, maps: { 'old-map': map } };
let content = null, loadErr = '';
try { content = await loadContent(async (p) => { const j = read(p); if (p.endsWith('game.json')) j.renames = renames; return j; }); } catch (e) { loadErr = e.message; }
must(content, 'game.json renames loads (' + loadErr + ')');
if (content) {
  const r = S.readSave(storage, content), s = r && r.state;
  must(s && s.flags.includes('new-flag') && !s.flags.includes('old-flag') && s.flags.includes('kept-flag'), 'a renamed flag is kept under its new name (' + JSON.stringify(s && s.flags) + ')');
  must(s && s.used.join() === 'new-trigger', 'a renamed used trigger is kept (' + JSON.stringify(s && s.used) + ')');
  must(s && s.bag[item] === 2 && !('old-sword' in s.bag), 'a renamed item is kept, merged with one of the new name (' + JSON.stringify(s && s.bag) + ')');
  must(s && s.hero.worn.weapon === item, 'and worn under its new name (' + JSON.stringify(s && s.hero.worn) + ')');
  must(s && s.quests[quest] && s.notes[quest] && s.notes[quest][0] === 'a note', 'a renamed quest and its notes are kept (' + JSON.stringify(s && s.quests) + ')');
  must(s && s.at.map === map && s.at.x === 3 && s.visited.includes(map), 'a renamed map keeps the hero where he stood (' + JSON.stringify(s && s.at) + ')');
  must(!r.dropped.some((d) => /old-/.test(d)), 'nothing renamed is listed as dropped (' + JSON.stringify(r && r.dropped) + ')');
  // the save named both: the old quest's stage 2 and the new one's 99; the old one renamed onto it wins? no: both are the same quest now
  const txt = JSON.stringify(content.pack);
  const named = Math.max(...[...txt.matchAll(new RegExp('stage:' + quest + ':(\\d+)(?:-(\\d+))?', 'g'))].flatMap((m) => [Number(m[1]), Number(m[2] || 0)]));
  const advances = (txt.match(new RegExp('"quest": ?"' + quest + '", ?"to": ?"advance"', 'g')) || []).length;
  const max = Math.max(named, advances);
  must(s && s.quests[quest].stage <= max, 'a saved stage beyond the quest\'s stages is brought to its last, ' + max + ' (' + (s && s.quests[quest].stage) + ')');
}
// a quest whose stages are named only to 2 but advanced 7 times (pellas-knight): a saved 5 is kept
{ const st3 = St.newState(base.game, base.srd.rules); st3.quests = { 'pellas-knight': { stage: 5, done: false } };
  const m3 = {}; const sto = { getItem: (k) => (k in m3 ? m3[k] : null), setItem: (k, v) => { m3[k] = String(v); } };
  S.writeSave(st3, sto, '2026-12-14 09:00', base);
  const r3 = base.pack.quests['pellas-knight'] ? S.readSave(sto, base) : null;
  must(!r3 || r3.state.quests['pellas-knight'].stage === 5, 'pellas-knight at a saved stage 5 (seven advances in the data) keeps it (' + JSON.stringify(r3 && r3.state.quests['pellas-knight']) + ')'); }
// a stage clamped without renames too
{ const st2 = St.newState(base.game, base.srd.rules); st2.quests = { [quest]: { stage: 50, done: false } };
  const m2 = {}; const sto = { getItem: (k) => (k in m2 ? m2[k] : null), setItem: (k, v) => { m2[k] = String(v); } };
  S.writeSave(st2, sto, '2026-12-14 09:00', base);
  const r2 = S.readSave(sto, base);
  must(r2 && r2.state.quests[quest].stage < 50 && r2.dropped.some((d) => d.startsWith('stage:' + quest)), 'stage 50 is brought down and listed (' + JSON.stringify(r2 && [r2.state.quests[quest], r2.dropped]) + ')'); }
// a bad renames is refused at load
for (const bad of [{ colours: {} }, { flags: { a: 5 } }, { items: 'x' }]) {
  let m = '';
  try { await loadContent(async (p) => { const j = read(p); if (p.endsWith('game.json')) j.renames = bad; return j; }); } catch (e) { m = e.message; }
  must(/renames/.test(m), 'loadContent refuses renames ' + JSON.stringify(bad) + ' (' + (m || 'it loaded') + ')');
}
console.log(ok ? 'PASS r81-save-renames' : 'FAIL r81-save-renames');
process.exit(ok ? 0 : 1);
