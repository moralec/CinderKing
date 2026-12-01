// step 641 (core/store.js): node plans/v2-pages-a/tests/step-641.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-641: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-641: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const S = await load('core/store.js');
const {newState, setAt} = await load('core/state.js');
for (const f of ['hasSave', 'writeSave', 'readSave']) must(typeof S[f] === 'function', `core/store.js must export ${f}`);
must(Array.isArray(S.UPGRADES) && S.UPGRADES.length === 1 && typeof S.UPGRADES[0] === 'function', 'UPGRADES is a list holding one function (version 1 to 2)');
const content = F.loadGame(asset('game'));
const fresh = () => { const s = newState(content.game, {}); setAt(s, 'rowan-house', 5, 2, 'down'); s.gold = 15.37; s.bag = {'potion-of-healing': 2, 'fathers-note': 1};
  s.hero.worn = {weapon: 'rapier'}; s.flags = ['chest-opened']; s.quests = {'lost-things': {stage: 4, done: true}}; s.notes = {'lost-things': ['I found the shield.']}; s.used = ['p4-fits']; s.rng = 99; return s; };
// save, then read: an equal state
let st = F.fakeStorage(); const a = fresh(); S.writeSave(a, st, '2026-12-03T19:20:11Z', content);
let r = S.readSave(st, content);
must(r && same(r.dropped, []), `a save of this game reads back with nothing dropped (got ${JSON.stringify(r && r.dropped)})`);
must(r && same(r.state, JSON.parse(st.getItem('cinderking.save'))), 'readSave gives the saved state, equal key by key');
must(r && r.state.gold === 15.37 && r.state.at.map === 'rowan-house' && r.state.at.x === 5 && r.state.hero.worn.weapon === 'rapier', 'gold, place and gear come back');
// nothing to read
must(S.readSave(F.fakeStorage(), content) === null, 'no save: null');
must(S.readSave(F.fakeStorage({'cinderking.save': '{broken'}), content) === null, 'a broken save: null, not an error');
must(S.readSave(F.fakeStorage({'cinderking.save': '{"save": 3}'}), content) === null, 'a save of a newer version: null');
// unknown things are dropped and listed
const b = fresh(); b.bag['old-sword'] = 1; b.hero.worn.armor = 'mithral-coat'; b.quests['lost-cat'] = {stage: 1, done: false}; b.notes['lost-cat'] = ['A cat.'];
st = F.fakeStorage(); S.writeSave(b, st, '2026-12-03T19:20:11Z', content); r = S.readSave(st, content);
must(r && same(r.dropped, ['item:old-sword', 'item:mithral-coat', 'quest:lost-cat']), `unknown bag item, worn item and quest are dropped and listed in that order (got ${JSON.stringify(r && r.dropped)})`);
must(r && !('old-sword' in r.state.bag) && r.state.bag['potion-of-healing'] === 2, 'the unknown item leaves the bag; the known ones stay');
must(r && !('armor' in r.state.hero.worn) && r.state.hero.worn.weapon === 'rapier', 'the worn slot with an unknown item is emptied; the others stay');
must(r && !('lost-cat' in r.state.quests) && !('lost-cat' in r.state.notes) && 'lost-things' in r.state.quests, 'the unknown quest leaves quests and notes');
const c = fresh(); setAt(c, 'sunken-mill', 3, 3, 'up'); st = F.fakeStorage(); S.writeSave(c, st, '2026-12-03T19:20:11Z', content); r = S.readSave(st, content);
must(r && same(r.dropped, ['map:sunken-mill']), `an unknown map is listed as map:<id> (got ${JSON.stringify(r && r.dropped)})`);
must(r && same(r.state.at, {map: 'brindlemere', spot: 'rowan', x: null, y: null, facing: 'down'}), `and Rowan is put back at the start (got ${JSON.stringify(r && r.state.at)})`);
// a version 1 save is upgraded
const v1 = fresh(); delete v1.notes; delete v1.seen; const v1save = {...JSON.parse(JSON.stringify(v1)), save: 1, saved: '2026-11-01T10:00:00Z'};
const copy = JSON.parse(JSON.stringify(v1save)); const up = S.UPGRADES[0](v1save);
must(up && up.save === 2 && same(up.notes, {}) && same(up.seen, {covers: [], lines: {}}), `UPGRADES[0] gives version 2 with notes {} and seen {covers: [], lines: {}} (got ${JSON.stringify(up && {save: up.save, notes: up.notes, seen: up.seen})})`);
must(same(v1save, copy) && up !== v1save, 'an upgrade returns a new object and leaves the one it was given unchanged');
const keep = S.UPGRADES[0]({...copy, notes: {'lost-things': ['I found the key.']}});
must(same(keep.notes, {'lost-things': ['I found the key.']}), 'an upgrade keeps notes a save already has');
st = F.fakeStorage({'cinderking.save': JSON.stringify(v1save)}); r = S.readSave(st, content);
must(r && r.state.save === 2 && same(r.state.seen, {covers: [], lines: {}}) && r.state.gold === 15.37, `readSave upgrades a version 1 save to 2 (got ${JSON.stringify(r && r.state.save)})`);
// the game and the store must agree on the version
must(throws(() => S.readSave(F.fakeStorage(), {...content, game: {...content.game, save: 5}}), /5/), 'a game.json save number other than SAVE_VERSION throws naming it');
} catch (e) { failed++; console.log(`FAIL step-641: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'core/store.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'core/store.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|\blocalStorage\s*[.\[]|export default|^\s*import\b/m.test(src)) { failed++; console.log('FAIL step-641: core/store.js imports nothing and must not use Phaser, window, document, localStorage or a default export (engine rule D0, D14)'); }
console.log(failed ? 'FAIL step-641' : 'PASS step-641'); process.exit(failed ? 1 : 0);
