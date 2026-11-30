// step 673 (systems/battle.js): node plans/v2-battle-a/tests/step-673.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-673: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-673: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-battle-a/assets', rel);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const M = await import(pathToFileURL(asset('../tests/mk.mjs')).href);
const Bw = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const B = await load('systems/battle.js'); const parts = await load('pages/parts.js');
const T = JSON.parse(fs.readFileSync(asset('game/data/texts.json'), 'utf8')).battle;
const L = JSON.parse(fs.readFileSync(asset('game/data/battle.json'), 'utf8')).lines;
const is = (kind, s) => L[kind].some((x) => M.tpl(x).test(s));
const start = async (seed, foe, opts, set) => { const e = await M.mkEngine({seed, parts}); e.state.hero.worn = {weapon: 'rapier'}; if (set) set(e);
  const b = B.createBattle(e); const out = {e, b, settled: false, value: undefined};
  out.p = b.fight(foe, opts); out.p.then((v) => { out.settled = true; out.value = v; }, (x) => { out.settled = true; out.error = x; });
  for (let i = 0; i < 10; i++) await F.flush(); return out; };
const until = async (f, key, ...pre) => { await F.keys(f.e.input, ...pre); for (let i = 0; i < 40 && !f.b.view().result; i++) await F.keys(f.e.input, key); return f.b.view().result; };
// won: the spoils are given and told, a level is gained; the screen waits for A, then closes
let f = await start(21, 'bat', {}, (x) => { x.state.hero.xp = 295; });
let r = await until(f, 'a');
must(r === 'won', `attacking the bat (1 HP) wins: view().result "won" (got ${r})`);
let log = f.b.view().log;
must(log.includes('Bat is beaten!') && log.includes('You gain 10 XP and 1 gp.'), `the win is told with texts.battle.won and .spoils (xp, gold shown rounded down) (log ${JSON.stringify(log.slice(-4))})`);
must(log.includes('Rowan is now level 2.'), 'a level gained is told with texts.level_up');
must(f.e.state.hero.xp === 305 && f.e.state.hero.level === 2 && f.e.state.gold === 16, `spoils given: XP by grantXp (305, level 2), gold by addGold (16) (got xp ${f.e.state.hero.xp}, level ${f.e.state.hero.level}, gold ${f.e.state.gold})`);
const shown = [0, 1, 2, 3].map((i) => M.textAt(f.e, 12, 195 + i * 10)).map((h) => (h ? h.str : ''));
must(shown.includes('Rowan is now level 2.'), `the log shows the ending lines (got ${JSON.stringify(shown)})`);
must(!f.settled && f.e.input.top().name === 'battle' && f.b.active(), 'the battle screen waits for A after the end');
await F.keys(f.e.input, 'down'); must(!f.settled, 'only A closes it');
await F.keys(f.e.input, 'a'); await F.flush();
must(f.settled && f.value === 'won', `A closes it and fight() resolves "won" (got ${f.value}${f.error ? ' ' + f.error.message : ''})`);
must(f.e.input.top().name === 'walk' && f.e.hud.calls[f.e.hud.calls.length - 1] === 'show', 'the mode is popped and, back on the walking mode, the HUD shown again');
must(M.pageDraw(f.e).length === 0 && M.pageText(f.e).length === 0, `everything the battle drew is destroyed (left: ${M.pageDraw(f.e).length} pictures, ${M.pageText(f.e).length} texts)`);
must(f.b.active() === false && f.b.view().active === false && f.b.view().result === 'won', 'active() false; view().result stays "won"');
// items in the spoils
f = await start(22, 'bat', {}, (x) => { x.content.srd.monsters.monsters.find((m) => m.id === 'bat').items = ['torch']; });
await until(f, 'a');
must(f.e.state.bag.torch === 1 && f.b.view().log.includes('You find Torch.'), 'things in the spoils go to the bag and are told with texts.battle.found');
// fled
let fled = null; for (let s = 1; s < 12 && !fled; s++) { const g = await start(200 + s, 'rat'); await F.keys(g.e.input, 'up', 'a'); if (g.b.view().result === 'fled') fled = g; }
must(fled, 'set-up: no run got away in 11 tries');
if (fled) { must(fled.b.view().log.slice(-1)[0] === 'Rowan gets away.', `getting away is told with texts.battle.fled (got ${fled.b.view().log.slice(-1)[0]})`);
  await F.keys(fled.e.input, 'a'); must(fled.settled && fled.value === 'fled' && fled.e.input.top().name === 'walk', 'A closes it: fight() resolves "fled"'); }
// lost: the screen closes, then engine.defeat.fall() runs, and fight() resolves after it
let lost = null; for (let s = 1; s < 30 && !lost; s++) { const g = await start(300 + s, 'giant-rat', {}, (x) => { x.state.hero.worn = {}; x.state.hero.hp = 1; });
  if (await until(g, 'a') === 'lost') lost = g; }
must(lost, 'set-up: no lost fight in 29 tries');
if (lost) { must(lost.e.state.hero.hp === 0 && lost.e.defeat.falls === 0, 'lost: hero HP 0; nothing more until A');
  await F.keys(lost.e.input, 'a');
  must(lost.e.defeat.falls === 1 && lost.e.defeat.top === 'walk', `A closes the screen first, then engine.defeat.fall() is called once (falls ${lost.e.defeat.falls}, top mode then ${lost.e.defeat.top})`);
  must(!lost.settled, 'fight() is still pending while the defeat is told');
  lost.e.defeat.release(); for (let i = 0; i < 5; i++) await F.flush();
  must(lost.settled && lost.value === 'lost', 'fight() resolves "lost" once fall() has run'); }
// the real drawing layer in headless Chromium, against the approved picture (board/designs/screen-320/ref-battle.png, 2x)
let st = null;
try {
  st = await Bw.openStage();
  await st.ev(`const e = __stage.engine; e.pages.parts = await __stage.use('pages/parts.js'); e.state.hero.worn = {weapon: 'rapier'};
    e.battle = (await __stage.use('systems/battle.js')).createBattle(e); window.__res = null; e.battle.fight('bat', {backdrop: 'town'}).then((v) => { window.__res = v; });`);
  must(await st.waitFor('__stage.top() === "battle"', 5000), 'in the browser the battle mode is on top');
  await st.wait(300);
  const texts = await st.ev(`return __stage.engine.text.drawn().filter((t) => t.layer === 'page').map((t) => [t.text, t.x, t.y]);`);
  for (const [s, x, y] of [['Bat', 10, 8], ['AC 12', 95, 18], ['Rowan Lv 1', 86, 148], ['12/12', 141, 158], ['>Attack', 245, 141]])
    must(texts.some((t) => t[0] === s && t[1] === x && t[2] === y), `"${s}" is drawn with its box at ${x},${y} (text.drawn(): ${JSON.stringify(texts.slice(0, 12))})`);
  const shot = await st.shot(), ref = Bw.readPng(asset('ref-battle.png')), refAt = (x, y) => ref.at(2 * x + 1, 2 * y + 1);
  const pts = [['the sky', 160, 10], ['the low sky', 160, 50], ['the far ground', 160, 90], ['the near ground', 160, 130], ['the near ground', 200, 125],
    ['the foe panel', 120, 12], ['the foe panel edge', 3, 15], ['the foe HP bar', 60, 22], ['the hero panel', 140, 146], ['the hero HP bar', 100, 162],
    ['the menu panel', 300, 180], ['the menu edge', 239, 160], ['the log panel', 300, 230], ['the log edge', 160, 189]];
  for (const [what, x, y] of pts) must(Bw.near(shot.at(x, y), refAt(x, y), 12), `${what} at ${x},${y} looks as in ref-battle.png (screen ${shot.at(x, y).slice(0, 3)}, picture ${refAt(x, y).slice(0, 3)})`);
  let foe = 0; for (let y = 30; y < 92; y += 2) for (let x = 244; x < 306; x += 2) if (!Bw.near(shot.at(x, y), refAt(160, 50), 20) && !Bw.near(shot.at(x, y), refAt(160, 90), 20)) foe++;
  must(foe > 60, `the foe's portrait is drawn at foe.at (${foe} sampled pixels differ from the backdrop)`);
  for (let i = 0; i < 30; i++) { if (await st.ev('return __stage.engine.battle.view().result')) break; await st.press('Space'); await st.wait(60); }
  must(await st.ev('return __stage.engine.battle.view().result') === 'won', 'with Space (A) on Attack the bat is beaten');
  await st.press('Space');
  must(await st.waitFor('window.__res === "won"', 3000), 'one more A closes the screen and fight() resolves "won"');
  const left = await st.ev(`return __stage.engine.draw.drawn().filter((d) => d.layer === 'page').length + __stage.engine.text.drawn().filter((t) => t.layer === 'page').length`);
  must(left === 0 && await st.ev('return __stage.top()') === 'walk', `after it nothing is left on the page layer (${left}) and the walking mode is on top`);
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (x) { must(false, 'browser: ' + (x && x.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-673: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/battle.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-673: systems/battle.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-673' : 'PASS step-673'); process.exit(failed ? 1 : 0);
