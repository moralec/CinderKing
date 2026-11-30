// step 651 (pages/sheet.js): node plans/v2-pages-b/tests/step-651.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-651: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-651: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const S = await load('pages/sheet.js');
must(typeof S.openSheet === 'function', 'pages/sheet.js must export openSheet');
const open = async (setup) => { const e = await mkEngine(); if (setup) setup(e); const p = S.openSheet(e); for (let i = 0; i < 10; i++) await F.flush(); return {e, p}; };
// a new game: level 1, 0 XP, HP null = full (Ranger d10 + CON +2 = 12)
let {e, p} = await open();
must(find(e, /^XP$/) && find(e, /^XP$/).x === 92 && find(e, /^XP$/).y === 48, 'the label "XP" (texts.sheet.xp) at [92, 48]');
must(find(e, /^HP$/) && find(e, /^HP$/).x === 92 && find(e, /^HP$/).y === 62, 'the label "HP" at [92, 62]');
const xv = find(e, /^0\/300$/), hv = find(e, /^12\/12$/);
must(xv && xv.x === 224 && xv.y === 48, `the XP "0/300" (hero.xp / derive's xpNext) at [224, 48] (got ${JSON.stringify(xv)})`);
must(hv && hv.x === 224 && hv.y === 62, `the HP "12/12" (a new game's null HP is full) at [224, 62] (got ${JSON.stringify(hv)})`);
const live = () => e.draw.live();
const fr = (y) => live().find((h) => h.kind === 'box' && h.x === 115 && h.y === y && h.w === 102 && h.h === 8);
must(fr(48) && fr(48).style.fill === 0xd0d4c4 && fr(48).style.edge === 0x203020, `the XP bar's frame: box at [115, 48, 102, 8] (the bar [116, 49, 100, 6] one pixel out), fill bar_back, edge bar_edge (got ${JSON.stringify(fr(48) && fr(48).style)})`);
must(fr(62) && fr(62).style.fill === 0xd0d4c4, 'the HP bar\'s frame at [115, 62, 102, 8]');
const fill = (y) => live().find((h) => h.kind === 'rect' && h.x === 116 && h.y === y && h.h === 6);
must(!fill(49), 'at 0 XP into the level the XP bar has no filled part');
must(fill(63) && fill(63).w === 100 && fill(63).colour === 0x58a048, `full HP: the filled part is 100 px of hp.ink (got ${fill(63) && [fill(63).w, fill(63).colour]})`);
must(fill(63) && live().indexOf(fill(63)) > live().indexOf(fr(62)), 'the filled part is drawn over its frame');
const rule = (y) => live().find((h) => h.kind === 'rect' && h.x === 14 && h.y === y && h.w === 292 && h.h === 1);
must(rule(90) && rule(90).colour === 0x203020, 'a rule (1 px, parts.ink) across the panel at y 90');
must(rule(192) && rule(192).colour === 0x203020, 'and another at y 192');
e.input.press('b'); await p;
// level 2 with 450 XP (300 to 900: 150 of 600 = 25 px), HP 3 of 20: low, red
({e, p} = await open((e) => { e.state.hero.level = 2; e.state.hero.xp = 450; e.state.hero.hp = 3; }));
must(find(e, /^450\/900$/), `the XP reads "450/900" (got ${JSON.stringify(texts(e).map((t) => t.str))})`);
must(fill(49) && fill(49).w === 25 && fill(49).colour === 0x58a0d8, `the XP bar fills the part of this level done: (450 - 300) / (900 - 300) of 100 px = 25, in xp.ink (got ${fill(49) && [fill(49).w, fill(49).colour]})`);
const hp2 = texts(e).find((t) => /^3\//.test(t.str));
must(hp2 && hp2.str === '3/20', `HP "3/20" at level 2 (got ${hp2 && hp2.str})`);
must(fill(63) && fill(63).w === 15 && fill(63).colour === 0xc84830, `HP 3 of 20 is low (at most hp.low): 15 px in hp.low_ink (got ${fill(63) && [fill(63).w, fill(63).colour]})`);
e.input.press('b'); await p;
must(e.draw.live().length === 0 && texts(e).length === 0, 'closing destroys the bars and labels too');
} catch (e) { failed++; console.log(`FAIL step-651: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/sheet.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/sheet.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-651: pages/sheet.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-651' : 'PASS step-651'); process.exit(failed ? 1 : 0);
