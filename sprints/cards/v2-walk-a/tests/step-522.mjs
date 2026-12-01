// step 522 (core/content.js): node plans/v2-walk-a/tests/step-522.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-522: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-522: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-a/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const C = await load('core/content.js');
must(typeof C.loadContent === 'function' && typeof C.ContentError === 'function', 'core/content.js must export loadContent and ContentError');
const e0 = C.ContentError('cannot load "data/x.json"', 'data/x.json', 'cast'), e1 = new C.ContentError('m', 'f', null);
must(e0 instanceof Error && e0.name === 'ContentError' && e0.file === 'data/x.json' && e0.field === 'cast' && e0.message === 'cannot load "data/x.json"', 'ContentError(message, file, field) gives an Error with name "ContentError", file and field');
must(e1 instanceof Error && e1.file === 'f' && e1.field === null, 'ContentError works with new too');
// a fake game: every file the manifest lists, by path
const files = () => ({
  'data/game.json': {game: 1, title: 'T', save: 2, save_key: 'cinderking.save', start: {at: 'brindlemere#rowan', facing: 'down', gold: 15},
    files: {cast: 'data/cast.json', items: 'data/items.json', shops: 'data/shops.json', texts: 'data/texts.json', layouts: 'data/layouts.json',
      audio: 'data/audio.json', overlays: 'data/overlays.json', covers: 'data/covers.json', backdrops: 'data/backdrops.json',
      battle: 'data/battle.json', defeat: 'data/defeat.json', srd: {rules: 'data/srd/rules.json', items: 'data/srd/items.json', monsters: 'data/srd/monsters.json'}},
    maps: ['brindlemere', 'rowan-house'], packs: [{chapter: 'P', file: 'data/story/P.json'}]},
  'data/cast.json': {cast: 1, people: {}}, 'data/items.json': {items: 1, list: [{id: 'fathers-note', name: "Father's Note", kind: 'note'}, {id: 'rope', name: 'Old Rope', kind: 'gear'}]}, 'data/shops.json': {shops: 1}, 'data/texts.json': {texts: 1},
  'data/layouts.json': {layouts: 1}, 'data/audio.json': {audio: 1}, 'data/overlays.json': {overlays: 1}, 'data/covers.json': {covers: []},
  'data/backdrops.json': {town: 'x'}, 'data/battle.json': {lines: {}}, 'data/defeat.json': {outcomes: []},
  'data/srd/rules.json': {level_xp: [0, 300]}, 'data/srd/items.json': {items: [{id: 'club', name: 'Club', kind: 'weapon'}, {id: 'rope', name: 'Rope', kind: 'gear'}]}, 'data/srd/monsters.json': {rat: {}},
  'data/story/P.json': {pack: 1, chapter: 'P'}});
const getter = (f, asked) => (p) => { asked.push(p); return p in f ? Promise.resolve(JSON.parse(JSON.stringify(f[p]))) : Promise.reject(new Error('404 ' + p)); };
const asked = [], c = await C.loadContent(getter(files(), asked));
for (const k of ['game', 'cast', 'items', 'shops', 'texts', 'layouts', 'audio', 'overlays', 'covers', 'backdrops', 'battle', 'defeat', 'srd', 'pack', 'maps']) must(k in c, `Content has ${k}`);
must(c.items.club && c.items.club.name === 'Club' && c.items['fathers-note'] && c.items['fathers-note'].kind === 'note', 'content.items is one table by id of the SRD items and the story items');
must(c.items.rope.name === 'Old Rope', 'a story item replaces the SRD item with the same id');
must(Array.isArray(c.srd.items.items), 'srd.items stays the file as read');
must(c.game.title === 'T' && c.cast.cast === 1 && c.srd.rules.level_xp[1] === 300 && c.srd.monsters.rat && c.pack.chapter === 'P' && same(c.maps, {}), 'each key holds its file; srd holds rules, items, monsters; maps starts empty');
must(asked[0] === 'data/game.json' && asked.length === 16 && asked.includes('data/story/P.json') && asked.includes('data/srd/monsters.json'), `loadContent reads data/game.json first, then exactly the files it lists and the first pack (asked: ${asked.join(', ')})`);
const bad = async (change, file, field, what) => {
  const f = files(); change(f);
  let e = null; try { await C.loadContent(getter(f, [])); } catch (x) { e = x; }
  must(e && e.name === 'ContentError' && e.file === file && (field === undefined || e.field === field), `${what}: a ContentError with file ${file}${field === undefined ? '' : ` and field ${field}`} (got ${e ? `${e.name} ${e.file} ${e.field}: ${e.message}` : 'no error'})`);
};
await bad((f) => { delete f['data/texts.json']; }, 'data/texts.json', undefined, 'a missing file');
await bad((f) => { f['data/cast.json'].cast = 2; }, 'data/cast.json', 'cast', 'a file of the wrong version');
await bad((f) => { delete f['data/layouts.json'].layouts; }, 'data/layouts.json', 'layouts', 'a file without its version');
await bad((f) => { f['data/story/P.json'].pack = 3; }, 'data/story/P.json', 'pack', 'a pack of the wrong version');
await bad((f) => { f['data/game.json'].game = 2; }, 'data/game.json', 'game', 'a manifest of the wrong version');
await bad((f) => { f['data/game.json'].start.at = 'thornwood#west'; }, 'data/game.json', 'start.at', 'a start on a map the manifest does not list');
await bad((f) => { delete f['data/game.json']; }, 'data/game.json', undefined, 'no manifest');
} catch (e) { failed++; console.log(`FAIL step-522: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/content.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-522: core/content.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-522' : 'PASS step-522'); process.exit(failed ? 1 : 0);
