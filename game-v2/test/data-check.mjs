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
for (const w of content.shops['fenn-store'].wares) { const id = typeof w === 'string' ? w : w.id; check(!!content.items[id], `shop ware "${id}" not in items`); }

// --- what the pages and the battle read (pages/*.js, systems/battle.js, systems/defeat.js) ----------------------------
// Every `layouts.<a>.<b>` / `texts.<a>.<b>` the code reads must exist, also through the code's own short names
// (`const L = engine.content.layouts.sheet;` then `L.portrait`). A name bound twice in a file (reader.js's `L` is the book's,
// then the cover's) takes the nearest binding above the read; a read above every binding (items.js's buildEntries gets `T`
// as an argument) takes the first. A computed key (`T.stats[k]`) checks the object it indexes.
const CODE = [...fs.readdirSync(path.join(ROOT, 'pages')).map((f) => 'pages/' + f), 'systems/battle.js', 'systems/defeat.js'];
const data = { layouts: content.layouts, texts: content.texts };
const at = (root, keys) => keys.reduce((o, k) => (o != null && typeof o === 'object' ? o[k] : undefined), data[root]);
let reads = 0;
for (const file of CODE) {
  // comments and string literals blanked (`'./parts.js'` is not a read of `parts`), lengths kept
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8')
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
    check(v !== undefined, `${file}:${line} reads ${r.root}.${r.keys.join('.')}: missing`);
    if (r.computed) check(v && typeof v === 'object', `${file}:${line} indexes ${r.root}.${r.keys.join('.')}: not an object`);
  }
}
console.log('page reads checked: ' + reads + ' (layouts.* and texts.* in ' + CODE.length + ' files)');

// A section that meets a missing object fails with its name instead of stopping the check.
const section = async (name, fn) => { try { await fn(); } catch (e) { fails.push(`${name}: ${e.message}`); } };
const L = content.layouts, TX = content.texts;
check(Number.isFinite(content.game.start.hero.speed), 'game.json start.hero.speed missing (the sheet writes "Speed  ft")');
// the keys a page reads through a computed key, one by one
await section('the computed keys', async () => {
  for (const e of L.menu.entries) {
    check(!!TX.menu[e], `menu entry "${e}": no texts.menu word`);
    check(!!TX.menu_help[e], `menu entry "${e}": no texts.menu_help line`);
    const fn = 'open' + e[0].toUpperCase() + e.slice(1);
    check(CODE.some((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').includes('export async function ' + fn + '(')),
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
      if (ch.pic) { const f = path.join(ROOT, ch.pic.src);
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
  const booksFile = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/books.json'), 'utf8'));
  for (const b of booksFile.list) {
    const { id, ...rest } = b;
    check(JSON.stringify(content.pack.texts[id]) === JSON.stringify(rest), `data/books.json "${id}" differs from the pack's texts`);
  }
  // every book has its cover colours (data/layouts.json book.covers): pages/reader.js draws the shelf and the cover from them, and a
  // book without them stops the shelf page (28 Nov, Orwyn's library)
  const covers = (content.layouts.book || {}).covers || {};
  for (const b of booksFile.list) check(Array.isArray(covers[b.id]) && covers[b.id].length === 2, `data/layouts.json book.covers has no colours for "${b.id}"`);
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
  for (const f of CODE) for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/'ui:([a-z0-9-]+)'/g)) pics.add('assets/ui/' + m[1] + '.png');
  for (const p of [...pics].sort()) check(exists(p), `picture ${p} missing`);
  console.log('pictures checked: ' + pics.size);
});

for (const n of notes) console.log('  gap: ' + n);
if (fails.length) { for (const f of fails) console.log('FAIL ' + f); process.exit(1); }
console.log('data-check: all good');
