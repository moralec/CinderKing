// test/data-check.mjs - checks the real data tree (data/, assets/) with the engine's own loader, in Node.
// Run from game-v2/: node test/data-check.mjs
// Every file of game.json loads (core/content.js loadContent), every map loads (loadMap), every picture the cast,
// the maps, the covers and the HUD name exists, and every place the pack names resolves (resolve).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, loadMap, resolve } from '../core/content.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const getJson = async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const fails = [], notes = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };

const content = await loadContent(getJson);
console.log('loadContent: ok (' + Object.keys(content.items).length + ' items, pack ' + content.pack.chapter + ')');

// pictures
const cast = content.cast;
for (const [k, p] of Object.entries(cast.hero.sheets)) check(exists(p), `hero sheet ${k}: ${p} missing`);
for (const m of cast.hero.moods || ['calm']) check(exists(cast.hero.portrait + '-' + m + '.png'), `rowan portrait ${m} missing`);
for (const [id, who] of Object.entries(cast.people)) {
  check(exists(who.sheet), `${id} sheet ${who.sheet} missing`);
  for (const m of who.moods) check(exists(who.portrait + '-' + m + '.png'), `${id} portrait ${m} missing`);
}
for (const c of content.covers.covers) check(exists(c.image), `cover ${c.id}: ${c.image} missing`);
for (const ic of ['heart', 'star', 'pin', 'coin']) check(exists('assets/ui/' + ic + '.png'), `HUD icon ${ic} missing`);

// maps
for (const id of content.game.maps) {
  const m = await loadMap(content, id, getJson);
  check(exists(m.ground), `${id} ground ${m.ground} missing`);
  if (m.over) check(exists(m.over), `${id} over ${m.over} missing`);
  for (const [name, d] of Object.entries(m.doors)) if (d.to) {
    const map = d.to.split('#')[0];
    if (content.game.maps.includes(map)) await loadMap(content, map, getJson);
  }
}
console.log('loadMap: ' + content.game.maps.join(', ') + ': ok');

// places: start, home, every door's `to`, every map#name in the pack
const refs = new Set([content.game.start.at, content.game.start.home]);
for (const id of content.game.maps) for (const d of Object.values(content.maps[id].doors)) if (d.to) refs.add(d.to);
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
for (const w of named) if (w !== 'rowan') check(!!cast.people[w], `pack names "${w}", not in the cast`);

// gaps the Prologue still has (reported, not failed)
const s = JSON.stringify(content.pack);
for (const m of new Set([...s.matchAll(/"sprite":"([a-z]+):([a-z-]+)"/g)].map((x) => x[1] + '/' + x[2])))
  if (!exists('assets/' + m + '.png')) notes.push(`thing sprite assets/${m}.png not made yet`);
for (const id of new Set([...s.matchAll(/"(?:sound|loop)":"([a-z-]+)"/g)].map((x) => x[1])))
  if (!content.audio.sounds[id] && !content.audio.loops[id]) notes.push(`sound "${id}" has no file in audio.json`);
for (const id of new Set([...s.matchAll(/"pose":"([a-z-]+)"/g)].map((x) => x[1])))
  if (!(cast.hero.poses || {})[id]) notes.push(`pose "${id}" has no picture in cast.json`);
for (const id of new Set([...s.matchAll(/"cover":"([a-z0-9-]+)"/g)].map((x) => x[1])))
  check(content.covers.covers.some((c) => c.id === id), `cover "${id}" not in covers.json`);
for (const id of new Set([...s.matchAll(/"(?:give|take)":\[([^\]]*)\]/g)].flatMap((x) => x[1].match(/[a-z-]+/g) || [])))
  check(!!content.items[id], `item "${id}" not in items`);
for (const w of content.shops['fenn-store'].wares) check(!!content.items[w], `shop ware "${w}" not in items`);

for (const n of notes) console.log('  gap: ' + n);
if (fails.length) { for (const f of fails) console.log('FAIL ' + f); process.exit(1); }
console.log('data-check: all good');
