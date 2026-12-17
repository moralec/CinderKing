// test/data-check.mjs - checks a game folder (data/, assets/) with the engine's own loader, in Node.
//
//   node engine/test/data-check.mjs [--content <game folder>] [--strict]
//
// ENGINE is the folder above this script (engine/): the code it reads (pages/*.js, systems/battle.js, systems/defeat.js, the
// loader) comes from there. CONTENT is the game folder, by default the same as ENGINE: the data and the pictures come from there
// (design engine-rework, "The data checker"). A picture passes when it is in CONTENT, or when it is one of the engine's own pictures
// (the font and the four HUD icons, which the build supplies) and is in ENGINE.
// It checks each row of "What a game folder must hold" (design engine-rework); a failure names its row in brackets. Then: every
// file of game.json loads (core/content.js loadContent), every map loads (loadMap), every picture the data names exists, and every
// place the pack names resolves (resolve). The loader also checks each pack against the engine's schema file (step 934, design
// schema-check): each warning is a `warn:` line, and with --strict a warning fails the check.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, loadMap, resolve, checkWorld } from '../core/content.js';
import { SAVE_VERSION } from '../core/store.js';
import { SCHEMA_CONFIG } from '../core/schema-check.js';

const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const ci = argv.indexOf('--content');
if (ci >= 0 && !argv[ci + 1]) { console.error('usage: node engine/test/data-check.mjs [--content <game folder>] [--strict]'); process.exit(2); }
// the game folder: --content, else the engine folder itself when it is a laid-out copy (a game's data/ and assets/ copied over the
// engine, as a build or the card pipeline makes; Solarus runs the quest in the current folder when given none)
const CONTENT = ci >= 0 ? path.resolve(argv[ci + 1]) : ENGINE;
if (!fs.existsSync(path.join(CONTENT, 'data', 'game.json'))) { console.error(`no data/game.json in ${CONTENT}`); process.exit(2); }
console.log(`data-check: content ${CONTENT}, engine ${ENGINE}`);

// The rows of "What a game folder must hold" (design engine-rework), as each failure names them.
const ROW = {
  game: 'data/game.json', files: 'The files game.json lists', srd: 'data/srd/', maps: 'data/maps/<id>.tmj', pack: 'Each pack',
  cast: 'data/cast.json', pictures: 'Pictures', words: 'data/texts.json, data/layouts.json', engine: 'The engine\'s own pictures',
};
// The files game.json must list and the version key each of the first seven carries (core/content.js:25-26), the optional ones,
// and the SRD's three.
const FILES = ['cast', 'items', 'shops', 'texts', 'layouts', 'audio', 'overlays', 'covers', 'backdrops', 'battle', 'defeat'];
const VERSIONED = ['cast', 'items', 'shops', 'texts', 'layouts', 'audio', 'overlays'];
const OPTIONAL_FILES = ['animals', 'vistas', 'world'];
const SRD = ['rules', 'items', 'monsters'];
// The keys of a pack, as the compiler writes them (tools/story/emit_engine.py:32-33, PACK_KEYS).
const PACK_KEYS = ['pack', 'chapter', 'title', 'from', 'flags', 'start', 'places', 'talks', 'things', 'scenes', 'triggers',
  'quests', 'journal', 'gates', 'locks', 'doors', 'lights', 'sounds', 'spoken', 'patches', 'encounters', 'texts'];
const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const FACINGS = ['up', 'down', 'left', 'right'];
// The map object kinds: the engine's schema file (core/schema.json, `objects`), which the story compiler reads too.
const SCHEMA_FILE = path.join(ENGINE, 'core', 'schema.json');
const SCHEMA_OBJECTS = (() => { try { const o = JSON.parse(fs.readFileSync(SCHEMA_FILE, 'utf8')).objects; return Array.isArray(o) && o.length ? o : null; } catch { return null; } })();
if (!SCHEMA_OBJECTS) { console.log(`FAIL ${SCHEMA_FILE} is missing or has no "objects": it says which kinds of map object the engine knows`); process.exit(1); }
// the whole schema file, for the loader's check (core/schema-check.js); --strict: a warning of that check fails
const SCHEMA = JSON.parse(fs.readFileSync(SCHEMA_FILE, 'utf8'));
// the engine stops the load on any schema warning when SCHEMA_CHECK is 'error' (R2b), so the check fails on them too; --strict
// forces it in 'warn' mode
const STRICT = argv.includes('--strict') || SCHEMA_CONFIG.SCHEMA_CHECK === 'error';
// The engine's own pictures (config.js, pages/hud.js): not needed in a game folder.
const ENGINE_PICS = (p) => p.startsWith('assets/fonts/') || ['heart', 'star', 'pin', 'coin'].some((ic) => p === `assets/ui/${ic}.png`);

const getJson = async (p) => JSON.parse(fs.readFileSync(path.join(CONTENT, p), 'utf8'));
const inContent = (p) => fs.existsSync(path.join(CONTENT, p));
const exists = (p) => inContent(p) || (ENGINE_PICS(p) && fs.existsSync(path.join(ENGINE, p)));
const fails = [], notes = [];
const check = (ok, msg, row = null) => { if (!ok) fails.push(row ? `[${row}] ${msg}` : msg); return !!ok; };
const finish = () => {
  for (const n of notes) console.log('  gap: ' + n);
  if (fails.length) { for (const f of fails) console.log('FAIL ' + f); process.exit(1); }
  console.log('data-check: all good'); process.exit(0);
};
const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const isStr = (x) => typeof x === 'string' && x.length > 0;
const isRef = (x) => isStr(x) && /^[^#]+#[^#]+$/.test(x);
const readRaw = (p) => { try { return JSON.parse(fs.readFileSync(path.join(CONTENT, p), 'utf8')); } catch { return undefined; } };

// ---- the rows of "What a game folder must hold", read from the files as they are -----------------------------------------
const G = readRaw('data/game.json');
if (!check(isObj(G), 'data/game.json does not read as an object', ROW.game)) finish();
{ const r = ROW.game, st = G.start || {}, h = st.hero || {};
  check(G.game === 1, `game is ${JSON.stringify(G.game)}, must be 1`, r);
  check(isStr(G.title), 'title is missing', r);
  check(G.save === SAVE_VERSION, `save is ${JSON.stringify(G.save)}, must be ${SAVE_VERSION}`, r);
  check(isStr(G.save_key), 'save_key is missing or empty', r);
  check(isRef(st.at), `start.at is ${JSON.stringify(st.at)}, not "map#place"`, r);
  check(FACINGS.includes(st.facing), `start.facing is ${JSON.stringify(st.facing)}, not ${FACINGS.join(', ')}`, r);
  check(isRef(st.home), `start.home is ${JSON.stringify(st.home)}, not "map#place"`, r);
  check(isNum(st.gold) && st.gold >= 0, `start.gold is ${JSON.stringify(st.gold)}, not a number`, r);
  check(isStr(h.name), 'start.hero.name is missing', r);
  check(isStr(h.cls), 'start.hero.cls is missing', r);
  check(isObj(h.stats) && ABILITIES.every((k) => isNum(h.stats[k])), `start.hero.stats must hold ${ABILITIES.join(', ')}`, r);
  check(isNum(h.speed), 'start.hero.speed is missing (the sheet writes "Speed  ft")', r);
  check(isObj(G.files), 'files is missing', r);
  check(Array.isArray(G.maps) && G.maps.length > 0 && G.maps.every(isStr), 'maps must be a list of map ids', r);
  check(Array.isArray(G.packs) && G.packs.length > 0 && G.packs.every((p) => isObj(p) && isStr(p.chapter) && isStr(p.file)), 'packs must be a list of { chapter, file }', r);
  if (G.xp_first !== undefined) check(isObj(G.xp_first) && Object.values(G.xp_first).every(isNum), 'xp_first must map kinds to numbers', r);
}
const F = isObj(G.files) ? G.files : {};
for (const k of FILES) {
  if (!check(isStr(F[k]) && inContent(F[k]), `files.${k} ${isStr(F[k]) ? F[k] + ' is not in the folder' : 'is not listed'}`, ROW.files)) continue;
  const d = readRaw(F[k]);
  if (!check(d !== undefined, `${F[k]} does not read as JSON`, ROW.files)) continue;
  if (VERSIONED.includes(k)) check(isObj(d) && d[k] === 1, `${F[k]}: ${k} is ${JSON.stringify(isObj(d) ? d[k] : d)}, must be 1`, ROW.files);
}
for (const k of OPTIONAL_FILES) if (F[k] !== undefined) check(isStr(F[k]) && inContent(F[k]), `files.${k} ${F[k]} is not in the folder`, ROW.files);
for (const k of SRD) {
  const p = F.srd && F.srd[k];
  check(isStr(p) && p.startsWith('data/srd/') && inContent(p) && readRaw(p) !== undefined, `files.srd.${k} ${JSON.stringify(p)} is not a readable file in data/srd/`, ROW.srd);
}
for (const id of Array.isArray(G.maps) ? G.maps : []) {
  const f = `data/maps/${id}.tmj`, m = readRaw(f), r = ROW.maps;
  if (!check(isObj(m), `${f} is missing or not JSON`, r)) continue;
  const mp = Object.fromEntries((m.properties || []).map((q) => [q.name, q.value]));
  check(mp.id === id, `${f}: the map property id is ${JSON.stringify(mp.id)}, not "${id}"`, r);
  const layers = m.layers || [];
  check(layers.some((l) => l.type === 'imagelayer' && l.name === 'ground'), `${f}: no ground picture layer`, r);
  check(layers.some((l) => l.type === 'tilelayer' && l.name === 'walk'), `${f}: no walk tile layer`, r);
  for (const l of layers) if (l.type === 'objectgroup') for (const o of l.objects || []) {
    check(SCHEMA_OBJECTS.includes(o.type), `${f}: object "${o.name}" has the type "${o.type}", not ${SCHEMA_OBJECTS.join(', ')}`, r);
    if (o.type === 'door') { const out = ((o.properties || []).find((q) => q.name === 'out') || {}).value;
      check(/^\s*\d+\s*,\s*\d+\s*$/.test(String(out)), `${f}: door "${o.name}" has out ${JSON.stringify(out)}, not two whole numbers "x,y"`, r); }
  }
}
for (const [i, p] of (Array.isArray(G.packs) ? G.packs : []).entries()) {
  const d = isObj(p) && isStr(p.file) ? readRaw(p.file) : undefined, r = ROW.pack;
  if (!check(isObj(d), `packs.${i}: ${p && p.file} is missing or not JSON`, r)) continue;
  check(d.pack === 1, `${p.file}: pack is ${JSON.stringify(d.pack)}, must be 1`, r);
  const lost = PACK_KEYS.filter((k) => !(k in d));
  check(!lost.length, `${p.file}: no ${lost.join(', ')}`, r);
}
// Chapters hand over (design docs/designs/compiler-any-game/design.md, "The data checker's part"): a later pack names the one flag
// that begins it, and an earlier pack must both list that flag and set it somewhere. The first pack has no `begins`.
{ const packs = Array.isArray(G.packs) ? G.packs : [], read = packs.map((p) => (isObj(p) && isStr(p.file) ? readRaw(p.file) : undefined));
  // every set-flag of a pack, at any depth: each do, win, lose and else list, each choice branch, each scene, a gate's do
  const sets = (v, out = new Set()) => { if (Array.isArray(v)) for (const x of v) sets(x, out);
    else if (isObj(v)) { if (isStr(v['set-flag'])) out.add(v['set-flag']); for (const x of Object.values(v)) sets(x, out); } return out; };
  for (const [i, p] of packs.entries()) { if (!isObj(p)) continue;
    if (i === 0) { check(p.begins === undefined, `packs.0 (${p.chapter}) has "begins": the first pack begins the game and names no flag`, ROW.game); continue; }
    if (!check(isStr(p.begins) && /^[a-z0-9][a-z0-9-]*$/.test(p.begins), `packs.${i} (${p.chapter}) has no "begins": a later pack names the one flag that begins it`, ROW.game)) continue;
    const before = read.slice(0, i).filter(isObj);
    check(before.some((d) => Array.isArray(d.flags) && d.flags.includes(p.begins)), `packs.${i} (${p.chapter}) begins on the flag "${p.begins}", which no earlier pack lists in its flags`, ROW.pack);
    check(before.some((d) => sets(d).has(p.begins)), `packs.${i} (${p.chapter}) begins on the flag "${p.begins}", which no earlier pack sets (no set-flag with it): the chapter could never begin`, ROW.pack);
  } }
const CAST = isStr(F.cast) ? readRaw(F.cast) : undefined;
if (isObj(CAST)) { const r = ROW.cast, fr = CAST.frame || {}, h = CAST.hero || {};
  check(CAST.cast === 1, `cast is ${JSON.stringify(CAST.cast)}, must be 1`, r);
  check(['w', 'h', 'count', 'feet'].every((k) => isNum(fr[k])) && isObj(fr.stand) && FACINGS.every((d) => isNum(fr.stand[d])) &&
    isObj(fr.walk) && Object.values(fr.walk).every((a) => Array.isArray(a) && a.every(isNum)), 'frame must hold w, h, count, feet, stand (a frame a facing) and walk (frames a facing)', r);
  check(isStr(h.id) && isStr(h.name) && isStr(h.portrait) && Array.isArray(h.moods) && h.moods.length > 0, 'the hero needs id, name, portrait and moods', r);
  check(!isObj(G.start) || !isObj(G.start.hero) || h.name === G.start.hero.name, `the hero's name is "${h.name}" here and "${G.start && G.start.hero && G.start.hero.name}" in data/game.json`, r);
  const out = h.outfits || {}, armor = out.armor || {};
  const sheets = isObj(h.sheets) ? Object.keys(h.sheets) : [];
  check(sheets.length > 0 && sheets.every((k) => new RegExp('^' + h.id + '-\\d+$').test(k)), `the hero's sheets must be keyed "${h.id}-<n>"`, r);
  check(isNum(armor.none) && sheets.includes(`${h.id}-${armor.none}`), `outfits.armor.none must be a number with its sheet "${h.id}-${armor.none}"`, r);
  const srdItems = (readRaw(F.srd && F.srd.items) || {}).items || [];
  for (const w of new Set(srdItems.filter((it) => it.kind === 'armor').map((it) => it.category)))
    check(isNum(armor[w]), `outfits.armor has no number for the armour weight "${w}"`, r);
  check(isNum(out.shield), 'outfits.shield must be a number', r);
  check(isObj(h.battle) && isNum(h.battle.scale), 'the hero\'s battle.scale is missing', r);
  for (const [id, who] of Object.entries(CAST.people || {}))
    check(isObj(who) && isStr(who.name) && isStr(who.sheet) && isStr(who.portrait) && Array.isArray(who.moods), `${id} needs name, sheet, portrait and moods`, r);
}

const content = await loadContent(getJson, { schema: SCHEMA, check: 'warn' }).catch((e) => {
  const f = e.file || '', row = f === 'data/game.json' ? (String(e.field || '').startsWith('files') ? ROW.files : ROW.game)
    : f.startsWith('data/srd/') ? ROW.srd : (G.packs || []).some((p) => p && p.file === f) ? ROW.pack : ROW.files;
  check(false, `loadContent: ${e.message}`, row); return null; });
if (!content) finish();
console.log('loadContent: ok (' + Object.keys(content.items).length + ' items, pack ' + content.pack.chapter + ')');
for (const w of content.warnings || []) {
  console.log(`warn: ${w.file}: ${w.path}: ${w.what}`);
  if (STRICT) check(false, `${w.file}: ${w.path}: ${w.what} (against core/schema.json; the engine refuses to load it)`, ROW.pack);
}
// engine audit D4: names the conditions read that nothing in the game knows (printed, not refused)
for (const u of content.unknownNames || []) console.log(`note: a condition reads ${u.name}, which nothing in the game knows (${u.where})`);
const HERO = content.cast.hero.id;

// pictures
const cast = content.cast;
const P = ROW.pictures;
for (const [k, p] of Object.entries(cast.hero.sheets)) check(exists(p), `hero sheet ${k}: ${p} missing`, P);
for (const m of cast.hero.moods || ['calm']) check(exists(cast.hero.portrait + '-' + m + '.png'), `hero portrait ${m} missing`, P);
for (const [id, who] of Object.entries(cast.people)) {
  check(exists(who.sheet), `${id} sheet ${who.sheet} missing`, P);
  for (const m of who.moods) check(exists(who.portrait + '-' + m + '.png'), `${id} portrait ${m} missing`, P);
}
for (const c of content.covers.covers) check(exists(c.image), `cover ${c.id}: ${c.image} missing`, P);
for (const ic of ['heart', 'star', 'pin', 'coin']) check(exists('assets/ui/' + ic + '.png'), `HUD icon ${ic} missing from the game folder and the engine`, ROW.engine);
check(fs.existsSync(path.join(ENGINE, 'assets', 'fonts')), 'the engine has no assets/fonts/', ROW.engine);

// maps
for (const id of content.game.maps) {
  let m;
  try { m = await loadMap(content, id, getJson); } catch (e) { check(false, `loadMap: ${e.message}`, ROW.maps); continue; }
  check(exists(m.ground), `${id} ground ${m.ground} missing`, P);
  if (m.over) check(exists(m.over), `${id} over ${m.over} missing`, P);
  // a door's or an exit's `to` (R3: an exit may carry its own, design door-conditions D1); loadMap checks each way's `until`,
  // `shut` and an exit's `to` against its gate (steps 936, 938)
  for (const w of [...Object.values(m.doors), ...Object.values(m.exits)]) if (w.to) {
    const map = w.to.split('#')[0];
    if (content.game.maps.includes(map)) await loadMap(content, map, getJson).catch((e) => check(false, `loadMap: ${e.message}`, ROW.maps));
  }
}
console.log('loadMap: ' + content.game.maps.join(', ') + ': done');

// the world of the map on X (design map-screen): its shape (core/content.js checkWorld, as main.js reads it), its two pictures, and
// each room's door or spot on its area's map (the loader reads no map, so that part is checked here)
if (F.world !== undefined && inContent(F.world)) {
  const world = readRaw(F.world);
  let ok = true;
  try { checkWorld(world, content.game, content.layouts, F.world); } catch (e) { ok = check(false, `checkWorld: ${e.message}`, ROW.files); }
  if (ok) {
    for (const k of ['picture', 'grey']) check(exists(world[k]), `${F.world}: ${k} ${world[k]} missing`, P);
    for (const [id, a] of Object.entries(world.areas)) for (const [room, where] of Object.entries(a.rooms || {})) {
      if (where === 'self') continue;
      const m = content.maps[a.map];
      check(m && (m.doors[where] || m.spots[where]), `${F.world}: areas.${id}.rooms.${room} is "${where}", not a door or spot of ${a.map}`, ROW.files);
    }
  }
}
if (mapsMissing()) finish();   // the places below need every map
function mapsMissing() { return content.game.maps.some((id) => !content.maps[id]); }

// places: start, home, every door's `to`, every map#name in the pack
const refs = new Set([content.game.start.at, content.game.start.home]);
for (const id of content.game.maps) for (const d of [...Object.values(content.maps[id].doors), ...Object.values(content.maps[id].exits)]) if (d.to) refs.add(d.to);
// the ways' lines (R3): data/texts.json `shut` holds strings, and a line no door, exit or block names is reported (not failed)
{
  const lines = content.texts.shut || {}, named = new Set();
  for (const id of content.game.maps) for (const k of ['doors', 'exits', 'blocks']) for (const w of Object.values(content.maps[id][k])) if (w.shut) named.add(w.shut);
  for (const [k, v] of Object.entries(lines)) {
    check(typeof v === 'string' && v.trim() !== '', `data/texts.json shut.${k} is not a line`, ROW.words);
    if (!named.has(k)) notes.push(`data/texts.json shut.${k}: no door, exit or block names it`);
  }
  console.log('way lines checked: ' + Object.keys(lines).length);
}
JSON.stringify(content.pack).replace(/"([a-z0-9-]+#[a-z0-9-]+)"/g, (_, r) => { refs.add(r); return _; });
for (const r of [...refs].sort()) {
  const map = r.split('#')[0];
  if (!content.game.maps.includes(map)) { notes.push(`${r}: map "${map}" is not in game.json (a later chapter)`); continue; }
  try { resolve(content, r); } catch (e) { fails.push(`${r}: ${e.message}`); }
}
console.log('places checked: ' + refs.size);

// people the pack names must be in the cast
const named = new Set();
for (const p of content.pack.places) named.add(p.who);
for (const who of Object.keys(content.pack.talks)) named.add(who);
JSON.stringify(content.pack.scenes).replace(/"(?:who|place|move|face)":"([a-z-]+)"/g, (_, w) => { named.add(w); return _; });
for (const w of named) if (w !== HERO) check(!!cast.people[w], `pack names "${w}", not in the cast`);

// a place's `face` and `walk`, and the cast's `wander` (step 948, design behaviour-pieces D6, D9): the values and keys core/schema.json
// lists (`places`, `cast`); a wanderer's zone is a zone of its place's map, and not one an encounter reads; cast.json `wander.pause_ms`
// ([min, max], whole ms) when any place wanders. Each failure names the place.
const PLACE_FIELDS = isObj(SCHEMA.places) ? SCHEMA.places : {}, CAST_FIELDS = isObj(SCHEMA.cast) ? SCHEMA.cast : {};
const FACES = Array.isArray(PLACE_FIELDS.face) ? PLACE_FIELDS.face : [], WALK_KEYS = Array.isArray(PLACE_FIELDS.walk) ? PLACE_FIELDS.walk : [];
const wanderers = [];
(content.pack.places || []).forEach((p, i) => {
  const name = `places.${i} (${p.who} at ${p.at})`;
  if (p.face !== undefined) check(FACES.includes(p.face), `${name}: face ${JSON.stringify(p.face)} is not one of ${FACES.join(', ')} (core/schema.json places.face)`, ROW.pack);
  if (p.walk === undefined) return;
  wanderers.push(name);
  if (!check(isObj(p.walk) && isStr(p.walk.wander) && Object.keys(p.walk).every((k) => WALK_KEYS.includes(k)),
    `${name}: walk is ${JSON.stringify(p.walk)}, must be {"wander": "<zone>"} (core/schema.json places.walk: ${WALK_KEYS.join(', ')})`, ROW.pack)) return;
  if (!isStr(p.at)) return;   // on no map while this entry holds: nowhere to wander
  const map = p.at.split('#')[0], zone = p.walk.wander;
  if (!content.maps[map]) { notes.push(`${name}: map "${map}" is not in game.json (a later chapter): its wander zone is not checked`); return; }
  check(Array.isArray(content.maps[map].zones[zone]), `${name}: walk.wander "${zone}" is not a zone of the map ${map}`, ROW.pack);
  check(!(content.pack.encounters || []).some((e) => e.map === map && e.zone === zone),
    `${name}: walk.wander "${zone}" is a zone the encounters read on ${map}: a wanderer needs a zone of its own`, ROW.pack);
});
if (cast.wander !== undefined || wanderers.length > 0) {
  const w = cast.wander, pm = isObj(w) ? w.pause_ms : undefined, keys = Array.isArray(CAST_FIELDS.wander) ? CAST_FIELDS.wander : [];
  check(isObj(w) && Object.keys(w).every((k) => keys.includes(k)) && Array.isArray(pm) && pm.length === 2
    && pm.every((n) => Number.isInteger(n) && n >= 0) && pm[0] <= pm[1],
    `cast.json wander is ${JSON.stringify(w)}, must be {"pause_ms": [min, max]} (whole ms, min <= max)` + (wanderers.length ? `: ${wanderers.join(', ')} wander${wanderers.length > 1 ? '' : 's'}` : ''), ROW.cast);
}

// gaps the Prologue still has (reported, not failed)
const s = JSON.stringify(content.pack);
for (const m of new Set([...s.matchAll(/"sprite":"([a-z]+):([a-z-]+)"/g)].map((x) => x[1] + '/' + x[2])))
  check(exists('assets/' + m + '.png'), `thing sprite assets/${m}.png missing (a picture named folder:name is assets/folder/name.png)`, P);
for (const id of new Set([...s.matchAll(/"(?:sound|loop)":"([a-z0-9-]+)"/g)].map((x) => x[1])))
  if (!content.audio.sounds[id] && !content.audio.loops[id]) notes.push(`sound "${id}" has no file in audio.json`);
// audio (docs/designs/music, approved 2 Dec): every sound, loop and tune file is there; the sound table names known maps, tunes and
// loops; the title's tune is a tune; every tune has its section in assets/music/CREDITS.md and its title as a row of the credits
{
  const AU = content.audio, tunes = AU.music || {};
  for (const kind of ['sounds', 'loops', 'music'])
    for (const [id, f] of Object.entries(AU[kind] || {})) check(exists(f), `audio.json ${kind}.${id}: no file ${f}`);
  if (AU.title !== undefined) check(AU.title in tunes, `audio.json title "${AU.title}" is not a tune of audio.json music`);
  // the fights' tunes: `battle`, and `battleBy` a tune per creature type (a type some monster has)
  if (AU.battle !== undefined) check(AU.battle in tunes, `audio.json battle "${AU.battle}" is not a tune of audio.json music`);
  const mons = (content.srd && content.srd.monsters) || {};
  const kinds = new Set((Array.isArray(mons) ? mons : Object.values(mons.monsters || mons)).map((m) => m && m.type).filter(Boolean));
  for (const [type, t] of Object.entries(AU.battleBy || {})) {
    check(t in tunes, `audio.json battleBy.${type}: "${t}" is not a tune of audio.json music`);
    if (kinds.size) check(kinds.has(type), `audio.json battleBy.${type}: no monster is of type "${type}"`);
  }
  for (const [i, e] of (content.pack.sounds || []).entries()) {
    check(content.game.maps.includes(e.map), `sounds[${i}]: map "${e.map}" is not in game.json`);
    if ('music' in e) check(e.music === 'none' || e.music in tunes, `sounds[${i}]: tune "${e.music}" is not in audio.json music`);
    if ('loop' in e) check(e.loop === null || e.loop in (AU.loops || {}), `sounds[${i}]: loop "${e.loop}" is not in audio.json loops`);
  }
  if (Object.keys(tunes).length) {
    const cf = path.join(CONTENT, 'assets', 'music', 'CREDITS.md');
    const credits = fs.existsSync(cf) ? fs.readFileSync(cf, 'utf8') : '';
    check(credits, 'assets/music/CREDITS.md missing (a section per tune: its title, author, source, licence)');
    const rows = new Set((content.texts.credits || []).map((r) => r.trim()));
    for (const id of Object.keys(tunes)) {
      const sec = credits.split(/^## /m).find((x) => x.startsWith(id + '\n'));
      if (!check(!!sec, `assets/music/CREDITS.md: no "## ${id}" section`)) continue;
      const title = (/^- Title: (.+)$/m.exec(sec) || [])[1];
      check(!!title, `assets/music/CREDITS.md ${id}: no "- Title:" line`);
      if (title) check(rows.has(title), `tune "${title}" is not a row of the credits (data/texts.json credits)`);
    }
  }
}
// voices (docs/designs/narration, approved 3 Dec): every voice file is there; every person who speaks has a `voice` and both lines;
// every spoken text (greetings and short lines) has its file: a text edited since tools/voice ran is
// a "stale voice" (python3 tools/voice/make.py --content <game> makes it); the voices have their credits
{
  const AU = content.audio, V = AU.voices || {};
  const { voiceId } = await import('../audio.js');
  for (const [id, f] of Object.entries(V)) check(exists(f), `audio.json voices.${id}: no file ${f}`);
  const want = [];
  for (const [who, d] of Object.entries(content.pack.spoken || {})) {
    const v = content.cast.people[who] && content.cast.people[who].voice;
    if (!check(!!v, `${who} speaks (the pack's spoken) but has no voice in cast.json`)) continue;
    for (const k of ['hello', 'again']) if (check(typeof d[k] === 'string' && d[k], `${who}: no ${k} line (the pack's spoken)`)) want.push([v, d[k], `${who} ${k}`]);
  }
  if (AU.voice !== false && (want.length || Object.keys(V).length)) {
    for (const [v, t, what] of want) check(voiceId(v, t) in V, `stale voice: ${what} "${t}" (${v}) has no file; run python3 tools/voice/make.py --content <game>`);
    const vc = path.join(CONTENT, 'assets', 'voice', 'CREDITS.md');
    check(fs.existsSync(vc), 'assets/voice/CREDITS.md missing (the model, its licence, the voices)');
    check((content.texts.credits || []).some((r) => r.trim() === 'Voices'), 'the credits have no "Voices" part (data/texts.json credits)');
  }
}
for (const id of new Set([...s.matchAll(/"pose":"([a-z-]+)"/g)].map((x) => x[1])))
  if (!(cast.hero.poses || {})[id]) notes.push(`pose "${id}" has no picture in cast.json`);
for (const id of new Set([...s.matchAll(/"cover":"([a-z0-9-]+)"/g)].map((x) => x[1])))
  check(content.covers.covers.some((c) => c.id === id), `cover "${id}" not in covers.json`);
for (const id of new Set([...s.matchAll(/"(?:give|take)":\[([^\]]*)\]/g)].flatMap((x) => x[1].match(/[a-z-]+/g) || [])))
  check(!!content.items[id], `item "${id}" not in items`);
// every shop: its keeper is in the cast, its wares are items
for (const [id, shop] of Object.entries(content.shops)) if (isObj(shop)) {
  if (shop.keeper !== undefined) check(!!cast.people[shop.keeper], `shop ${id}: the keeper "${shop.keeper}" is not in the cast`);
  for (const w of shop.wares || []) { const wid = typeof w === 'string' ? w : w.id; check(!!content.items[wid], `shop ${id}: ware "${wid}" not in items`); }
}

// the weapons the hero can get (the author, 10 Dec: "remove anything that is ranged or two-handed ... replace them with other
// weapons that are one-handed"): the arena fights only at arm's length and Rowan's fight sheets are drawn one-handed, so no
// weapon named in a shop, a story pack (give, chests, rewards, places) or game.json may be ranged, two-handed or heavy
{
  const named = new Set(), add = (o) => { if (typeof o === 'string') named.add(o); else if (o && typeof o === 'object') Object.values(o).forEach(add); };
  add([content.shops, content.pack, content.packs || [], content.game]);
  for (const id of named) {
    const w = content.items[id];
    if (!w || w.kind !== 'weapon') continue;
    const props = w.properties || [];
    check(!/ranged/.test(w.category || '') && !props.includes('two-handed') && !props.includes('heavy'),
      `weapon "${id}" (${w.category}${props.length ? ', ' + props.join(', ') : ''}) is ranged or two-handed: the arena fights one-handed at arm's length`);
  }
}

// --- what the pages and the battle read (pages/*.js, systems/battle.js, systems/defeat.js) ----------------------------
// Every `layouts.<a>.<b>` / `texts.<a>.<b>` the code reads must exist, also through the code's own short names
// (`const L = engine.content.layouts.sheet;` then `L.portrait`). A name bound twice in a file (reader.js's `L` is the book's,
// then the cover's) takes the nearest binding above the read; a read above every binding (items.js's buildEntries gets `T`
// as an argument) takes the first. A computed key (`T.stats[k]`) checks the object it indexes.
const CODE = [...fs.readdirSync(path.join(ENGINE, 'pages')).map((f) => 'pages/' + f), 'systems/battle.js', 'systems/defeat.js'];
const data = { layouts: content.layouts, texts: content.texts };
const at = (root, keys) => keys.reduce((o, k) => (o != null && typeof o === 'object' ? o[k] : undefined), data[root]);
let reads = 0;
for (const file of CODE) {
  // comments and string literals blanked (`'./parts.js'` is not a read of `parts`), lengths kept
  const src = fs.readFileSync(path.join(ENGINE, file), 'utf8')
    .replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, (c) => c[0] === '/' ? c.replace(/[^\n]/g, ' ') : c[0] + ' '.repeat(c.length - 2) + c[0]);
  // bindings: name -> [{pos, root, keys}]: rooted at layouts/texts, or at another bound name
  const binds = {};
  const bindOf = (name, pos) => {
    const b = binds[name]; if (!b) return null;
    const above = b.filter((x) => x.pos < pos);
    return above.length ? above[above.length - 1] : b[0];
  };
  // `content.layouts` is the data itself; a bare `layouts` may be a short name (hud.js: `const layouts = ...layouts.hud`)
  const resolveChain = (head, tail, pos, rooted) => {
    // -> {root, keys, computed} or null
    const parts = []; let computed = false;
    for (const m of tail.matchAll(/\.(\w+)|\[([^\]]+)\]/g)) {
      if (computed) break;
      if (m[1] !== undefined) parts.push(m[1]);
      else if (/^\d+$/.test(m[2])) break;               // an array index: the array is the thing read
      else computed = true;
    }
    const b = rooted ? null : bindOf(head, pos);
    if (!b && (head === 'layouts' || head === 'texts')) return { root: head, keys: parts, computed };
    return b ? { root: b.root, keys: [...b.keys, ...parts], computed } : null;
  };
  for (const m of src.matchAll(/\b(?:const|let|var)\s+(\w+)\s*=\s*(?:engine\.)?(content\.)?(\w+)((?:\.\w+)*)\s*;/g)) {
    const r = resolveChain(m[3], m[4], m.index, !!m[2]);
    if (r && !r.computed) (binds[m[1]] = binds[m[1]] || []).push({ pos: m.index, root: r.root, keys: r.keys });
  }
  // reads: every chain whose head is layouts, texts or a bound name
  const heads = ['layouts', 'texts', ...Object.keys(binds)];
  const readRe = new RegExp('(?<![\\w.])(?:engine\\.)?(content\\.)?(' + heads.join('|') + ')((?:\\.\\w+|\\[[^\\]\\n]+\\])*)(\\s*\\()?', 'g');
  for (const m of src.matchAll(readRe)) {
    let tail = m[3];
    if (m[4]) tail = tail.replace(/\.\w+$/, '');      // a method call: `x.map(`, `T.compare.replace(`
    tail = tail.replace(/\.(length|slice|map|replace|forEach|includes|find|filter|join|padStart|padEnd|charAt|indexOf|some|every)$/, '');
    const r = resolveChain(m[2], tail, m.index, !!m[1]);
    if (!r || !r.keys.length) continue;
    reads++;
    const v = at(r.root, r.keys);
    const line = src.slice(0, m.index).split('\n').length;
    check(v !== undefined, `${file}:${line} reads ${r.root}.${r.keys.join('.')}: missing`, ROW.words);
    if (r.computed) check(v && typeof v === 'object', `${file}:${line} indexes ${r.root}.${r.keys.join('.')}: not an object`, ROW.words);
  }
}
console.log('page reads checked: ' + reads + ' (layouts.* and texts.* in ' + CODE.length + ' files)');

// A section that meets a missing object fails with its name instead of stopping the check.
const section = async (name, fn) => { try { await fn(); } catch (e) { fails.push(`${name}: ${e.message}`); } };
const L = content.layouts, TX = content.texts;
// the keys a page reads through a computed key, one by one
await section('the computed keys', async () => {
  for (const e of L.menu.entries) {
    check(!!TX.menu[e], `menu entry "${e}": no texts.menu word`);
    check(!!TX.menu_help[e], `menu entry "${e}": no texts.menu_help line`);
    const fn = 'open' + e[0].toUpperCase() + e.slice(1);
    check(CODE.some((f) => fs.readFileSync(path.join(ENGINE, f), 'utf8').includes('export async function ' + fn + '(')),
      `menu entry "${e}": no page exports ${fn}`);
  }
  for (const k of L.sheet.abilities.order) check(!!TX.sheet.stats[k], `sheet ability "${k}": no texts.sheet.stats word`);
  for (const k of ['new', 'continue', 'credits']) check(!!TX.title[k], `texts.title.${k} missing`);
  for (const k of ['potion', 'weapon', 'armor', 'shield', 'off', 'note', 'none']) check(!!TX.items.do[k], `texts.items.do.${k} missing`);
  for (const k of Object.keys(content.battle.lines)) check(content.battle.lines[k].length > 0, `battle.lines.${k} is empty`);
  for (const k of ['start', 'hero_hit', 'hero_crit', 'hero_miss', 'foe_hit', 'foe_crit', 'foe_miss', 'flee_fail', 'boss_flee', 'drink'])
    check(Array.isArray(content.battle.lines[k]), `battle.lines.${k} missing`);
  for (const k of ['fall', 'stranger', 'fee', 'outcomes']) check(content.defeat[k] !== undefined, `defeat.${k} missing`);
  for (const o of content.defeat.outcomes || []) check(Array.isArray(content.defeat[o]), `defeat outcome "${o}" has no pages`);
  for (const [i, r] of TX.credits.entries()) check(r.length <= L.credits.cols, `credits row ${i} is ${r.length} letters, the page holds ${L.credits.cols}`);
});

// every foe the pack can meet has its numbers and a portrait
await section('the foes', async () => {
  for (const enc of content.pack.encounters) for (const id of enc.foes) {
    check(content.srd.monsters.monsters.some((m) => m.id === id), `encounter foe "${id}" not in srd/monsters.json`);
    check(!!content.battle.portraits.monsters[id], `encounter foe "${id}" has no battle portrait`);
  }
  JSON.stringify(content.pack).replace(/"battle":"([a-z-]+)"/g, (_, id) => {
    check(!!content.battle.portraits.monsters[id], `battle foe "${id}" has no portrait`); return _; });
});

// the arena (design action-battle, step 957), when the game has its fields: core/content.js has checked each number; here the
// pictures. Listed, not failed: a foe with no frames (its still portrait bobs) and a backdrop with no arena picture (arenas.default).
// Failed: a frame number outside its sheet (the sheet's frames from the PNG's size), a picture that is missing, and start spots so
// close that the hero could reach a foe that is still entering (rule 11: farther than twice the longest reach plus the hero's
// speed times the longest enter).
await section('the arena', async () => {
  const B = content.battle, A = B.arena, M = B.moves, AR = content.backdrops.arenas;
  if (content.game.battle !== 'arena' && A === undefined && M === undefined && AR === undefined) return;
  const png = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const meet = new Set();
  for (const enc of content.pack.encounters) for (const id of enc.foes) meet.add(id);
  JSON.stringify(content.pack).replace(/"battle":"([a-z-]+)"/g, (_, id) => { meet.add(id); return _; });
  const moves = M || {}, frames = (id) => (moves[id] && moves[id].frames) || (moves.default && moves.default.frames);
  for (const id of [...meet].sort()) if (!frames(id)) notes.push(`foe "${id}" has no frames (battle.json moves.${id}.frames): its still portrait bobs`);
  for (const [id, m] of Object.entries(moves)) {
    if (id === 'note' || !m || !m.frames) continue;
    const F = m.frames, at = `moves.${id}.frames`;
    if (!check(exists(F.sheet), `${at}.sheet: ${F.sheet} missing`, P)) continue;
    const [w, h] = png(path.join(inContent(F.sheet) ? CONTENT : ENGINE, F.sheet));
    if (!check(w % F.size[0] === 0 && h % F.size[1] === 0, `${at}: ${F.sheet} is ${w} x ${h}, not whole frames of ${F.size[0]} x ${F.size[1]}`)) continue;
    const count = (w / F.size[0]) * (h / F.size[1]);
    for (const k of ['walk', 'tell', 'hurt']) for (const n of F[k] || []) check(n < count, `${at}.${k}: frame ${n} is outside ${F.sheet} (${count} frames of ${F.size[0]} x ${F.size[1]})`);
  }
  const used = new Set(content.pack.encounters.map((e) => e.backdrop).filter((b) => typeof b === 'string'));
  const arenas = AR || {};
  for (const b of [...used].sort()) if (!arenas[b]) notes.push(`backdrop "${b}" has no arena picture (backdrops.json arenas.${b}): it uses arenas.default`);
  for (const [k, v] of Object.entries(arenas)) {
    if (k === 'note') continue;
    if (k === 'bosses') { for (const [id, x] of Object.entries(v || {})) check(exists(x.picture), `arenas.bosses.${id}.picture: ${x.picture} missing`, P); continue; }
    check(exists(v.picture), `arenas.${k}.picture: ${v.picture} missing`, P);
  }
  if (A && M) {
    // addendum G: each foe met with its numbers from its stats (core/arena-stats.js), a number in battle.json over it; the hero
    // at the start (his stats, no gear), his written speed and reach over them
    const G = await import('../core/arena-stats.js'), K = G.knobs(A.from_stats);
    const mons = content.srd.monsters.monsters, st = content.game.start.hero;
    const all = [...meet].map((id) => mons.find((m) => m.id === id)).filter(Boolean)
      .map((m) => ({ ...G.foeMoves(m, K), ...(moves.default || {}), ...(moves[m.id] || {}) }));
    const hm = G.heroMoves({ stats: st.stats, worn: {} }, content.items || {}, A.hero.feet || st.speed || 30, K);
    const heroReach = isNum(A.hero.reach) ? A.hero.reach : hm.reach, heroSpeed = isNum(A.hero.speed) ? A.hero.speed : hm.speed;
    const reach = Math.max(heroReach, ...all.map((m) => m.reach).filter(isNum)), enter = Math.max(0, ...all.map((m) => m.enter).filter(isNum));
    const [hx, hy] = A.room.hero, [fx, fy] = A.room.foe, apart = Math.sqrt((fx - hx) ** 2 + (fy - hy) ** 2), need = 2 * reach + heroSpeed * enter;
    check(apart > need, `battle.json arena.room: the start spots are ${Math.round(apart)} px apart; the hero could reach a foe still entering (rule 11: more than 2 x ${reach} + ${heroSpeed} x ${enter} = ${Math.round(need)} px)`);
  }
  console.log(`arena checked: ${meet.size} foes, ${Object.keys(arenas).filter((k) => k !== 'note').length} arena pictures`);
});

// every shop opens (core/shop-rules.js wares), and no price it shows is under 1 gp or a fraction (the author, 27 Nov: a shop never
// shows a price under 1 gp). Reported, not failed, until card V2SP (shop packs) prices them: it changes shop-rules, not this data.
await section('the shop prices', async () => {
  const { wares } = await import('../core/shop-rules.js');
  for (const [id, shop] of Object.entries(content.shops)) if (shop && shop.wares)
    for (const w of wares(shop, content.items)) if (!(Number.isInteger(w.price) && w.price >= 1))
      notes.push(`shop ${id}: "${w.name}" is shown at ${w.price} gp, not a whole gp (card V2SP)`);
});

// the books (card V2BR): the reader's shape (pack.texts: {title, blurb, chapters: [{title, paras, pic?}]}), each book lays out
// (core/bookpages.js paginate), has its cover colours, its blurb fits the shelf, every picture is there at the size the data says
// and fits the frame; the bookshelf opens books the pack has; data/books.json is the pack's books
await section('the books', async () => {
  const { paginate, centred } = await import('../core/bookpages.js');
  const { rows: fitRows } = await import('../core/textfit.js');   // the covers' chronicle, below
  const B = L.book, aboutRows = Math.floor((B.shelf.hint[1] - B.shelf.about[1]) / B.gap);
  const pngSize = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  let n = 0;
  for (const [id, bk] of Object.entries(content.pack.texts)) {
    if (!bk || !bk.chapters) continue;
    n++;
    check(typeof bk.title === 'string' && typeof bk.blurb === 'string', `book ${id}: title and blurb must be strings`);
    if (typeof bk.blurb === 'string') { const r = centred(bk.blurb, B.shelf.about_cols).length;
      check(r <= aboutRows, `book ${id}: the blurb takes ${r} rows on the shelf, it has ${aboutRows}`); }
    const cv = (B.covers || {})[id];
    check(Array.isArray(cv) && cv.length === 2 && cv.every((c) => /^#[0-9a-f]{6}$/i.test(c)), `book ${id}: no cover colours (layouts.book.covers)`);
    let good = true;
    bk.chapters.forEach((ch, ci) => {
      const ok = typeof ch.title === 'string' && Array.isArray(ch.paras) && ch.paras.length > 0 && ch.paras.every((x) => typeof x === 'string' && x);
      check(ok, `book ${id} chapter ${ci}: needs a title and paragraphs`); good = good && ok;
      if (ch.pic) { const f = path.join(CONTENT, ch.pic.src);
        if (!fs.existsSync(f)) { check(false, `book ${id} "${ch.title}": ${ch.pic.src} missing`); return; }
        const [w, h] = pngSize(f);
        check(w === ch.pic.w && h === ch.pic.h, `book ${id} "${ch.title}": ${ch.pic.src} is ${w} x ${h}, the data says ${ch.pic.w} x ${ch.pic.h}`);
        check(w <= B.pic.w && h <= B.pic.h, `book ${id} "${ch.title}": ${ch.pic.src} is ${w} x ${h}, the frame holds ${B.pic.w} x ${B.pic.h}`); }
    });
    if (good) { try { paginate(bk, B); } catch (e) { check(false, `book ${id}: does not lay out (${e.message})`); } }
  }
  JSON.stringify(content.pack).replace(/"open":"book","with":(\{[^}]*\})/g, (_, w) => {
    const o = JSON.parse(w);
    for (const id of o.shelf || [o.text]) check(!!(content.pack.texts[id] && content.pack.texts[id].chapters), `the pack opens book "${id}": not in the pack's texts`);
    return _; });
  // data/books.json is gone (29 Nov, design systems-before-ch1 piece 1): the books live in their drafts, the pack's texts are the game's
  check(!fs.existsSync(path.join(CONTENT, 'data/books.json')), 'data/books.json is back: the books live only in the pack\'s texts now');
  // every book has its cover colours (data/layouts.json book.covers): pages/reader.js draws the shelf and the cover from them, and a
  // book without them stops the shelf page (28 Nov, Orwyn's library)
  const covers = (content.layouts.book || {}).covers || {};
  for (const id of Object.keys(content.pack.texts)) check(Array.isArray(covers[id]) && covers[id].length === 2, `data/layouts.json book.covers has no colours for "${id}"`);
  console.log(`books checked: ${n}`);
  const C = L.cover, chronRows = Math.floor((C.line.rect[1] - C.text[1]) / C.gap);
  for (const c of content.covers.covers) (c.chronicle || []).forEach((p, i) => { const n = fitRows(p, C.cols, C.cols, 0).length;
    check(n <= chronRows, `cover ${c.id} chronicle page ${i + 1}: ${n} rows, the page has ${chronRows}`); });
});

// every ui:* icon and every picture the data or the page code names exists
await section('the pictures', async () => {
  const pics = new Set();
  const walkPics = (o) => { if (typeof o === 'string') { if (/^ui:[a-z0-9-]+$/.test(o)) pics.add('assets/ui/' + o.slice(3) + '.png');
    else if (/^assets\/.+\.png$/.test(o)) pics.add(o); } else if (o && typeof o === 'object') Object.values(o).forEach(walkPics); };
  walkPics([content.layouts, content.texts, content.items, content.battle, content.covers, content.cast, content.pack]);
  for (const f of CODE) for (const m of fs.readFileSync(path.join(ENGINE, f), 'utf8').matchAll(/'ui:([a-z0-9-]+)'/g)) pics.add('assets/ui/' + m[1] + '.png');
  // the dice tray's sheet is a pattern (layouts arena.tray.dice.sheet, "{d}-{c}"): each die of tray.dice.faces in each colour the
  // tray can pick (tray.colours hero, foe and types, and a foe's battle.json moves .dice)
  const T = (content.layouts.arena || {}).tray;
  for (const p of [...pics]) if (/\{[dc]\}/.test(p)) {
    pics.delete(p);
    if (!T) { check(false, `picture ${p} is a pattern with no layouts arena.tray`, P); continue; }
    const cols = new Set([T.colours.hero, T.colours.foe, ...Object.values(T.colours.types || {}),
      ...Object.values((content.battle && content.battle.moves) || {}).map((m) => m && m.dice).filter(Boolean)]);
    for (const d of Object.keys(T.dice.faces)) for (const c of cols) pics.add(p.replace('{d}', d).replace('{c}', c));
  }
  for (const p of [...pics].sort()) check(exists(p), `picture ${p} missing`, P);
  console.log('pictures checked: ' + pics.size);
});

// engine audit E4: the strips' words fit their room: each line of the character sheet for the starting hero (the sheet's strip,
// pages/sheet.js stripRoom) and the sold line for each thing a shop sells (the item screen's strip, two lines of ask_cols)
await section('the strips', async () => {
  const { about, stripRows, stripRoom } = await import('../pages/sheet.js');
  const { LINES } = await import('../core/statcard.js');
  const { newState } = await import('../core/state.js');
  const { sellPrice } = await import('../core/shop-rules.js');
  const Lc = content.layouts.character, room = stripRoom(Lc), cols = content.layouts.itemscreen.ask_cols;
  const st = newState(content.game, content.srd.rules);
  let lines = 0, items = 0;
  for (const key of LINES) {
    let rows = null;
    try { const [w, d] = about({ content, state: st }, key); rows = stripRows(w, d, Lc.what.cols); } catch (e) { check(false, `the sheet's ${key}: ${e.message}`, ROW.words); continue; }
    lines++;
    check(rows.length <= room, `the sheet's ${key} needs ${rows.length} rows, its strip has room for ${room}`, ROW.words);
  }
  const fits = (t) => { const w = t.split(' '); let r = 1, l = 0; for (const x of w) { if (x.length > cols) return false; if (l && l + 1 + x.length > cols) { r++; l = x.length; } else l += (l ? 1 : 0) + x.length; } return r <= 2; };
  const T = content.texts.trade, seen = new Set();
  for (const sh of Object.values(content.shops || {}).filter((x) => x && Array.isArray(x.wares))) for (const id of sh.wares.map((w) => (typeof w === 'string' ? w : w.id))) {
    if (seen.has(id) || !content.items[id]) continue; seen.add(id); items++;
    const it = content.items[id], line = T.sold.replace('{name}', it.name).replace('{gold}', String(sellPrice(it)));
    check(fits(line), `"${line}" does not fit the item screen's two lines of ${cols}`, ROW.words);
  }
  console.log(`strips: the sheet's ${lines} lines and the shop's ${items} items fit (room ${room} rows; ${cols} letters a line)`);
});

finish();
