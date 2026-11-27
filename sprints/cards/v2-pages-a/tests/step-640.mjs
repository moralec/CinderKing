// step 640 (core/store.js): node plans/v2-pages-a/tests/step-640.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-640: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-640: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const S = await load('core/store.js');
const {newState} = await load('core/state.js');
for (const f of ['hasSave', 'writeSave']) must(typeof S[f] === 'function', `core/store.js must export ${f}`);
must(S.SAVE_KEY === 'cinderking.save', `SAVE_KEY is 'cinderking.save' (got ${JSON.stringify(S.SAVE_KEY)})`);
must(S.SAVE_VERSION === 2, `SAVE_VERSION is 2 (got ${JSON.stringify(S.SAVE_VERSION)})`);
const game = JSON.parse(fs.readFileSync(asset('game/data/game.json'), 'utf8'));
must(S.SAVE_VERSION === game.save, 'SAVE_VERSION is the save number of data/game.json');
// hasSave
const st = F.fakeStorage();
must(S.hasSave(st) === false, 'no text under the key: hasSave is false');
for (const [txt, why] of [['{broken', 'broken JSON'], ['[1, 2]', 'an array'], ['null', 'null'], ['42', 'a number'], ['{"gold": 3}', 'no save number'], ['{"save": 3}', 'a save of a newer version (3)'], ['{"save": 0}', 'version 0'], ['{"save": 1.5}', 'version 1.5'], ['{"save": "2"}', 'version as a string']]) {
  const s = F.fakeStorage({'cinderking.save': txt}); let r; try { r = S.hasSave(s); } catch (e) { r = 'threw ' + e.message; }
  must(r === false, `hasSave is false (not an error) for ${why} (got ${r})`);
}
// Review 6 (C1): a save must also hold A7's keys, of the right kind, to be readable: '{"save": 2}' alone has no hero and no place.
const v2 = {...newState(game, {}), save: 2, saved: '2026-12-03T19:20:11Z'}; const v1 = {...v2, save: 1}; delete v1.notes; delete v1.seen;
must(S.hasSave(F.fakeStorage({'cinderking.save': JSON.stringify(v1)})) === true, 'a save of version 1 can be read (it is upgraded on reading)');
must(S.hasSave(F.fakeStorage({'cinderking.save': JSON.stringify({...v2, gold: 3})})) === true, 'a save of version 2 can be read');
must(S.hasSave(F.fakeStorage({other: '{"save": 2}'})) === false, 'only the key cinderking.save counts');
// writeSave
const state = newState(game, {}); state.gold = 12.5; state.bag = {'potion-of-healing': 2}; state.flags = ['morning']; state.extra = 'not saved';
const ok = S.writeSave(state, st, '2026-12-03T19:20:11Z');
must(ok === true, `writeSave returns true (got ${ok})`);
must(state.saved === '2026-12-03T19:20:11Z', 'writeSave sets state.saved to when');
const txt = st.getItem('cinderking.save'); let saved = null; try { saved = JSON.parse(txt); } catch (e) { /* below */ }
must(saved && typeof saved === 'object', `writeSave writes JSON under cinderking.save (got ${String(txt).slice(0, 60)})`);
if (saved) {
  const keys = ['save', 'saved', 'playtime', 'at', 'hero', 'bag', 'gold', 'flags', 'quests', 'notes', 'used', 'seen', 'rng'];
  must(same(Object.keys(saved).sort(), [...keys].sort()), `the save has exactly the keys of A7 (got ${JSON.stringify(Object.keys(saved))})`);
  must(saved.save === 2 && saved.saved === '2026-12-03T19:20:11Z', 'save is SAVE_VERSION and saved is when');
  must(saved.gold === 12.5 && same(saved.bag, {'potion-of-healing': 2}) && same(saved.flags, ['morning']) && same(saved.hero, state.hero) && same(saved.at, state.at), 'the values are the state\'s (gold kept to the hundredth)');
  must(!('extra' in saved), 'a key the save does not have is left out');
}
must(S.hasSave(st) === true, 'after writeSave, hasSave is true');
const full = {getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); }};
let r2; try { r2 = S.writeSave(newState(game, {}), full, '2026-12-03T19:20:11Z'); } catch (e) { r2 = 'threw ' + e.message; }
must(r2 === false, `when setItem throws (storage full), writeSave returns false (got ${r2})`);
must(throws(() => S.writeSave(newState(game, {}), F.fakeStorage(), 12345), /12345/), 'a when that is not a string throws naming it');
} catch (e) { failed++; console.log(`FAIL step-640: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'core/store.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'core/store.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|\blocalStorage\s*[.\[]|export default|^\s*import\b/m.test(src)) { failed++; console.log('FAIL step-640: core/store.js imports nothing and must not use Phaser, window, document, localStorage or a default export (engine rule D0, D14)'); }
console.log(failed ? 'FAIL step-640' : 'PASS step-640'); process.exit(failed ? 1 : 0);
