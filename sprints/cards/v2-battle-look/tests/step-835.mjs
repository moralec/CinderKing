// step 835 (systems/battle.js): node plans/v2-battle-look/tests/step-835.mjs   (in the build folder; exit 0 = pass)
// The shadows under Rowan and the foe of the approved battle picture (ref-battle.png), from layouts.battle.shadows: one rect a row,
// drawn after the backdrop and before the two pictures, destroyed with the rest; and the backdrop a fight names (the cellar).
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-835: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-835: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-battle-look/assets', rel);
const dog = setTimeout(() => { console.log('FAIL step-835: the test froze (no answer in 150 s)'); process.exit(1); }, 150000);
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const M = await import(pathToFileURL(asset('../tests/mk.mjs')).href);
const Bw = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const B = await load('systems/battle.js'); const parts = await load('pages/parts.js');
const S = JSON.parse(fs.readFileSync(asset('game/data/layouts.json'), 'utf8')).battle.shadows;
const start = async (foe, opts) => { const e = await M.mkEngine({seed: 21, parts}); e.state.hero.worn = {weapon: 'rapier'};
  const b = B.createBattle(e); const out = {e, b, settled: false};
  out.p = b.fight(foe, opts); out.p.then((v) => { out.settled = true; out.value = v; }, (x) => { out.settled = true; out.error = x; });
  for (let i = 0; i < 10; i++) await F.flush(); return out; };
const want = (sh) => sh.rows.map(([x, w], i) => [x, sh.y + i, w, 1]);
const isShadow = (h) => h.kind === 'rect' && h.colour === 0x000000 && h.alpha === 0.25 && h.h === 1;
const check = (f, label) => {
  const all = M.pageDraw(f.e), sh = all.filter(isShadow).map((h) => [h.x, h.y, h.w, h.h]);
  const key = (r) => r.join(','), got = new Set(sh.map(key));
  const hero = want(S.hero), foe = want(S.foe);
  must(hero.every((r) => got.has(key(r))), `${label}: Rowan's shadow, one rect a row of layouts.battle.shadows.hero (x, w) from y ${S.hero.y}, 1 px high, in shadows.ink (0x000000, a number) at shadows.alpha 0.25 (got ${JSON.stringify(sh.slice(0, 8))})`);
  must(foe.every((r) => got.has(key(r))), `${label}: the foe's shadow, the rows of shadows.foe from y ${S.foe.y} (got ${JSON.stringify(sh.slice(0, 16))})`);
  must(sh.length === hero.length + foe.length, `${label}: exactly ${hero.length + foe.length} shadow rects, drawn once (got ${sh.length})`);
  const idx = (pred) => all.findIndex(pred), lastIdx = (pred) => all.length - 1 - [...all].reverse().findIndex(pred);
  const firstShadow = idx(isShadow), lastShadow = lastIdx(isShadow);
  const ground = lastIdx((h) => h.kind === 'rect' && h.x === 0 && h.y === 104 && h.w === 320);
  const firstSprite = idx((h) => h.kind === 'sprite');
  must(ground >= 0 && firstShadow > ground, `${label}: the shadows are drawn after the backdrop (its last rect, the near ground, is #${ground}; the first shadow #${firstShadow})`);
  must(firstSprite < 0 || lastShadow < firstSprite, `${label}: the shadows are drawn before the foe's portrait and Rowan (first picture #${firstSprite}, last shadow #${lastShadow})`);
  must(all.filter((h) => h.kind === 'sprite').length >= 2, `${label}: the foe's portrait and Rowan are still drawn (${all.filter((h) => h.kind === 'sprite').length} pictures)`);
};
let f = await start('bat', {backdrop: 'town'});
check(f, 'town');
f = await start('bat', {});
check(f, 'no backdrop');
must(M.pageDraw(f.e).some((h) => h.kind === 'rect' && h.x === 0 && h.y === 0 && h.colour === 0xd8e8c8), 'no backdrop given: still backdrops.default');
f = await start('giant-rat', {backdrop: 'cellar'});
check(f, 'cellar');
must(M.pageDraw(f.e).some((h) => h.kind === 'rect' && h.x === 0 && h.y === 0 && h.w === 320 && h.colour === 0x5e5a56), 'the backdrop the fight names: the cellar\'s sky[0] (0x5e5a56) from y 0');
// the end of a fight takes the shadows with everything else
f = await start('bat', {backdrop: 'town'});
for (let i = 0; i < 40 && !f.b.view().result; i++) await F.keys(f.e.input, 'a');
await F.keys(f.e.input, 'a'); for (let i = 0; i < 5; i++) await F.flush();
must(f.settled && f.value === 'won', `set-up: the bat is beaten and the screen closed (got ${f.value}${f.error ? ' ' + f.error.message : ''})`);
must(M.pageDraw(f.e).length === 0, `after the fight nothing is left on the page layer, shadows included (left: ${M.pageDraw(f.e).length})`);
// a second fight draws them again, once
f = await start('bat', {backdrop: 'town'}); check(f, 'a later fight');
// the real drawing layer in headless Chromium, against the approved picture (2x)
let st = null;
try {
  st = await Bw.openStage();
  await st.ev(`const e = __stage.engine; e.pages.parts = await __stage.use('pages/parts.js'); e.state.hero.worn = {weapon: 'rapier'};
    e.battle = (await __stage.use('systems/battle.js')).createBattle(e); e.battle.fight('bat', {backdrop: 'town'});`);
  must(await st.waitFor('__stage.top() === "battle"', 5000), 'in the browser the battle mode is on top');
  await st.wait(300);
  const shot = await st.shot(), ref = Bw.readPng(asset('ref-battle.png')), refAt = (x, y) => ref.at(2 * x + 1, 2 * y + 1);
  const pts = [['Rowan\'s shadow, middle', 35, 168], ['Rowan\'s shadow, left end', 19, 166], ['Rowan\'s shadow, top row', 30, 164], ['Rowan\'s shadow, right end', 52, 169],
    ['the foe\'s shadow, middle (far ground)', 275, 102], ['the foe\'s shadow, middle (near ground)', 275, 105], ['the foe\'s shadow, left end', 249, 103], ['the foe\'s shadow, right end', 302, 104],
    ['the ground beside Rowan\'s shadow', 60, 168], ['the ground beside the foe\'s shadow', 240, 104], ['the ground under Rowan\'s shadow', 35, 174]];
  for (const [what, x, y] of pts) must(Bw.near(shot.at(x, y), refAt(x, y), 8), `${what} at ${x},${y} looks as in ref-battle.png (screen ${shot.at(x, y).slice(0, 3)}, picture ${refAt(x, y).slice(0, 3)})`);
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-835: the browser part: ${x && x.message}`); }
finally { if (st) await st.close(); }
} catch (x) { failed++; console.log(`FAIL step-835: ${x && x.stack}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-835' : 'PASS step-835'); process.exit(failed ? 1 : 0);
