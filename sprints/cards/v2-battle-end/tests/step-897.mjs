// step 897 (systems/battle.js): node plans/v2-battle-end/tests/step-897.mjs   (in the build folder; exit 0 = pass)
// When a fight is over (won, fled or lost) the command menu - its panel and the rows Attack / Item / Run with the cursor - is no
// longer drawn while the end lines show in the log; the log still shows them, and A still closes the screen.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-897: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-897: ${msg}`); } };
const here = path.dirname(new URL(import.meta.url).pathname);
const dog = setTimeout(() => { console.log('FAIL step-897: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
try {
const F = await import(pathToFileURL(path.join(here, 'fakes.mjs')).href);
const M = await import(pathToFileURL(path.join(here, 'mk.mjs')).href);
const B = await load('systems/battle.js'); const parts = await load('pages/parts.js');
const L = JSON.parse(fs.readFileSync(path.join(M.GAME, 'data/layouts.json'), 'utf8')).battle.menu;
const T = JSON.parse(fs.readFileSync(path.join(M.GAME, 'data/texts.json'), 'utf8')).battle;
const [px, py, pw, ph] = L.panel;
const inside = (h) => h.x >= px && h.x < px + pw && h.y >= py && h.y < py + ph;
// what the command menu puts on the page: anything drawn or written inside its panel (nothing else of the battle screen is there)
const menuNow = (e) => ({ draw: M.pageDraw(e).filter((h) => h.visible !== false && inside(h)), text: M.pageText(e).filter((h) => h.str !== '' && inside(h)) });
const words = (e) => M.pageText(e).filter((h) => h.str !== '').map((h) => h.str);
const start = async (foe, seed, hp) => { const e = await M.mkEngine({seed, parts}); e.state.hero.worn = {weapon: 'rapier'}; if (hp) e.state.hero.hp = hp;
  const b = B.createBattle(e); const out = {e, b, settled: false};
  out.p = b.fight(foe, {}); out.p.then((v) => { out.settled = true; out.value = v; }, (x) => { out.settled = true; out.error = x; });
  for (let i = 0; i < 10; i++) await F.flush(); return out; };
// `pick`: 0 Attack, 2 Run; A until the fight is over (a run that fails is a turn too)
const play = async (f, pick) => { for (let i = 0; i < pick; i++) await F.keys(f.e.input, 'down');
  for (let i = 0; i < 60 && !f.b.view().result; i++) await F.keys(f.e.input, 'a'); for (let i = 0; i < 5; i++) await F.flush(); };
const seen = new Set();
const check = async (f, label) => {
  const r = f.b.view().result; if (!r) { must(false, `${label}: set-up: the fight ended (no result after 60 A)`); return; }
  seen.add(r);
  const m = menuNow(f.e);
  must(m.text.length === 0, `${label} (${r}): while the end lines show, nothing is written in the command panel ${JSON.stringify(L.panel)} - no ${T.attack} / ${T.item} / ${T.run}, no cursor (got ${JSON.stringify(m.text.map((h) => h.str))})`);
  must(m.draw.length === 0, `${label} (${r}): while the end lines show, the command panel is not drawn (got ${m.draw.length} part(s) inside ${JSON.stringify(L.panel)}: ${JSON.stringify(m.draw.slice(0, 3).map((h) => [h.kind, h.x, h.y, h.w, h.h]))})`);
  const w = words(f.e);
  if (r === 'won') must(w.some((s) => M.tpl(T.won).test(s)) || w.some((s) => M.tpl(T.spoils).test(s)), `${label}: the log still shows the end lines ("${T.won}" / "${T.spoils}"; got ${JSON.stringify(w)})`);
  if (r === 'fled') must(w.some((s) => M.tpl(T.fled).test(s)), `${label}: the log still shows "${T.fled}" (got ${JSON.stringify(w)})`);
  must(!f.settled, `${label}: the screen stays open on the end lines until A`);
  await F.keys(f.e.input, 'up'); await F.keys(f.e.input, 'down'); for (let i = 0; i < 3; i++) await F.flush();
  must(!f.settled && menuNow(f.e).text.length === 0 && menuNow(f.e).draw.length === 0, `${label}: the arrows after the end bring nothing back`);
  await F.keys(f.e.input, 'a'); for (let i = 0; i < 5; i++) { await F.flush(); if (f.e.defeat.release) { f.e.defeat.release(); f.e.defeat.release = null; } }
  must(f.settled && f.value === r && !f.error, `${label}: A closes the screen and the fight answers '${r}' (got ${f.value}${f.error ? ' ' + f.error.message : ''})`);
  must(M.pageDraw(f.e).length === 0 && M.pageText(f.e).length === 0, `${label}: after A nothing is left on the page layer`);
};
// the menu is there during the fight (so the checks above can see it)
let f = await start('bat', 21);
const m0 = menuNow(f.e);
must(m0.text.map((h) => h.str).join('|').includes(T.attack) && m0.text.some((h) => h.str.trim().replace(/^>/, "") === T.run), `set-up: during the fight the panel shows ${T.attack} and ${T.run} (got ${JSON.stringify(m0.text.map((h) => h.str))})`);
must(m0.draw.length > 0, 'set-up: during the fight the command panel is drawn');
await play(f, 0); await check(f, 'Attack until the bat falls');
// a run that gets away (seeds tried until one does), and a fight Rowan loses at 1 HP
for (let s = 1; s < 40 && !seen.has('fled'); s++) { f = await start('bat', s); await play(f, 2); if (f.b.view().result === 'fled') await check(f, `Run (seed ${s})`); }
must(seen.has('fled'), 'set-up: no seed in 1-39 got away from the bat');
for (let s = 1; s < 40 && !seen.has('lost'); s++) { f = await start('giant-rat', s, 1); await play(f, 2); if (f.b.view().result === 'lost') await check(f, `lost at 1 HP (seed ${s})`); }
must(seen.has('lost'), 'set-up: no seed in 1-39 lost at 1 HP to the giant rat');
// a second fight draws the menu again
f = await start('bat', 21);
must(menuNow(f.e).text.some((h) => h.str.includes(T.attack)) && menuNow(f.e).draw.length > 0, 'the next fight draws the command menu again');
} catch (x) { failed++; console.log(`FAIL step-897: ${x && x.stack || x}`); }
clearTimeout(dog);
if (failed) process.exit(1);
console.log('PASS step-897'); process.exit(0);
