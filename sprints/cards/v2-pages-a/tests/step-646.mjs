// step 646 (pages/menu.js): node plans/v2-pages-a/tests/step-646.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-646: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-646: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const Bw = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const M = await load('pages/menu.js');
for (const f of ['openMenu', 'openJournal', 'openSave']) must(typeof M[f] === 'function', `pages/menu.js must export ${f}`);
const {newState} = await load('core/state.js');
const {makeRng} = await load('core/rng.js');
const content = F.loadGame(asset('game'));
const mk = (storage) => { const input = F.fakeInput(); input.push({name: 'walk', press() {}}); const st = newState(content.game, {}); st.gold = 7.25;
  return {config: {SCREEN: {W: 320, H: 240}}, content, state: st, rng: makeRng(4242), storage, screen: F.fakeScreen(asset('game')), draw: F.fakeDraw(), text: F.fakeText(), input, hud: F.fakeHud(), talk: F.fakeTalk(), pages: {}}; };
let e = mk(F.fakeStorage()); e.rng.int(10); const seed = e.rng.seed();
let topDuring = null; const say = e.talk.say; e.talk.say = async (...a) => { topDuring = e.input.top() && e.input.top().name; e.input.press('a'); return say(...a); };
const ok = await M.openSave(e, {when: '2026-12-03T19:20:11Z'});
must(ok === true, `openSave resolves true when saved (got ${ok})`);
must(topDuring === 'page:save' && e.hud.calls[0] === 'hide', `while it speaks its mode "page:save" is on top and the HUD is hidden (top was ${JSON.stringify(topDuring)})`);
const saved = JSON.parse(e.storage.getItem('cinderking.save') || 'null');
must(saved && saved.saved === '2026-12-03T19:20:11Z' && saved.gold === 7.25 && saved.save === 2, `the state is written with writeSave under cinderking.save, dated args.when (got ${JSON.stringify(saved && {saved: saved.saved, gold: saved.gold})})`);
must(saved && saved.rng === seed && e.state.rng === seed, `the dice's seed (engine.rng.seed()) is put in the state and the save (want ${seed}, got ${saved && saved.rng})`);
must(same(e.talk.said, [{pages: [{text: 'Game saved.'}], who: null, mood: null}]), `then "Game saved." is told as narration with engine.talk.say (said: ${JSON.stringify(e.talk.said)})`);
must(e.input.top().name === 'walk' && e.hud.calls[e.hud.calls.length - 1] === 'show', 'then the mode is popped and the HUD shown again');
e = mk({getItem: () => null, setItem: () => { throw new Error('full'); }});
const bad = await M.openSave(e, {when: '2026-12-03T19:20:11Z'});
must(bad === false && same(e.talk.said.map((s) => s.pages), [[{text: 'The game could not be saved.'}]]), `a refused save resolves false and says texts.save.failed (said ${JSON.stringify(e.talk.said)})`);
e = mk(F.fakeStorage()); await M.openSave(e);
const s2 = JSON.parse(e.storage.getItem('cinderking.save') || 'null');
must(s2 && /^\d{4}-\d\d-\d\dT/.test(s2.saved), 'with no args the date is now, as an ISO string');
// in headless Chromium: the menu against the approved picture, then Save with the keys
let st = null;
try {
  st = await Bw.openStage();
  await st.ev(`const e = __stage.engine; const M = await __stage.use('pages/menu.js'); const stub = (n) => async () => { (window.__opened = window.__opened || []).push(n); };
    Object.assign(e.pages, {openMenu: M.openMenu, openJournal: M.openJournal, openSave: M.openSave, openSheet: stub('sheet'), openGear: stub('gear'), openItems: stub('items')});
    window.__menu = 'open'; M.openMenu(e).then(() => { window.__menu = 'closed'; }); return true;`);
  await st.waitFor(`__stage.top() === 'page:menu'`); await st.wait(300);
  const texts = await st.ev(`return __stage.engine.text.drawn().map((t) => [t.text, t.x, t.y]);`);
  const f = (s) => texts.find((t) => t[0] === s);
  must(f('>Party') && f('>Party')[1] === 245 && f('>Party')[2] === 11 && f(' Save') && f(' Save')[2] === 67 && f('Your character sheet.'), `the menu writes its entries and help line (drawn: ${JSON.stringify(texts)})`);
  const shot = await st.shot(), ref = Bw.readPng(asset('ref-menu.png')), refAt = (x, y) => ref.at(x * 2 + 1, y * 2 + 1);
  const pts = [['the entries panel', 300, 80], ['the entries panel', 240, 50], ['the entries panel', 310, 6], ['the panel edge', 236, 40], ['the panel edge', 280, 3],
    ['the help box', 200, 225], ['the help box', 300, 200], ['the help box edge', 3, 215], ['the help box edge', 160, 193]];
  for (const [what, x, y] of pts) must(Bw.near(shot.at(x, y), refAt(x, y), 30), `${what} at ${x},${y} looks as in ref-menu.png (screen ${shot.at(x, y).slice(0, 3)}, picture ${refAt(x, y).slice(0, 3)})`);
  for (let i = 0; i < 4; i++) { await st.press('ArrowDown'); await st.wait(60); }
  await st.press('Space');
  must(await st.waitFor(`__stage.said.length > 0`), 'A on Save saves and speaks');
  const said = await st.ev(`return __stage.said[0].pages[0].text;`);
  must(said === 'Game saved.', `it says "Game saved." (said ${JSON.stringify(said)})`);
  must(await st.ev(`return !!__stage.engine.storage.getItem('cinderking.save');`), 'the save is in the storage');
  await st.waitFor(`__stage.top() === 'page:menu'`); await st.press('Escape');
  must(await st.waitFor(`window.__menu === 'closed' && __stage.top() === 'walk'`), 'B closes the menu');
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (x) { must(false, 'browser: ' + (x && x.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-646: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/menu.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/menu.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|\blocalStorage\s*[.\[]|export default|from '\.\/(items|sheet|shop|title|reader)\.js'/.test(src)) { failed++; console.log('FAIL step-646: pages/menu.js must not use Phaser, window, document, localStorage, a default export, or import another page'); }
console.log(failed ? 'FAIL step-646' : 'PASS step-646'); process.exit(failed ? 1 : 0);
