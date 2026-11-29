// step 643 (pages/title.js): node plans/v2-pages-a/tests/step-643.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-643: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-643: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-a/assets', rel);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const Bw = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const {makeClock} = await load('core/clock.js');
const T = await load('pages/title.js');
for (const f of ['openTitle', 'openCredits']) must(typeof T[f] === 'function', `pages/title.js must export ${f}`);
const content = F.loadGame(asset('game'));
const mk = (texts) => { const input = F.fakeInput(); input.push({name: 'walk', press() {}}); const clk = F.handClock(makeClock);
  return {config: {SCREEN: {W: 320, H: 240}}, content: texts ? {...content, texts} : content, screen: F.fakeScreen(asset('game')), draw: F.fakeDraw(), text: F.fakeText(), input, hud: F.fakeHud(), clock: clk.clock, storage: F.fakeStorage(), pages: {}}; };
const shown = (e) => e.text.live().filter((h) => h.layer === 'page').sort((a, b) => a.y - b.y);
const rows = content.texts.credits;
let e = mk(), res = 'open'; T.openCredits(e).then((v) => { res = v; }); await F.flush(); await F.flush();
must(e.input.top() && e.input.top().name === 'page:credits' && e.hud.calls[0] === 'hide', 'openCredits pushes "page:credits" and hides the HUD');
const back = e.draw.all[0];
must(back && back.kind === 'rect' && back.w === 320 && back.h === 240 && back.colour === 0x101018 && back.layer === 'page', 'the back is a rect over the screen in 0x101018');
let L = shown(e);
must(L.length === 22 && L[0].x === 8 && L[0].y === 8 && L[1].y === 18 && L[21].y === 218 && L.every((h) => h.opts.ink === '#c8c8b8'), `22 rows at x 8 from y 8, 10 apart, in #c8c8b8 (got ${L.length} rows: ${JSON.stringify(L.slice(0, 2).map((h) => [h.x, h.y, h.opts.ink]))})`);
must(L[0].str === rows[0] && L[4].str === rows[4] && L[21].str === rows[21], 'they show the first 22 rows of texts.credits');
await F.keys(e.input, 'down'); L = shown(e);
must(L[0].str === rows[1] && L[21].str === rows[22], 'down shows one row further');
await F.keys(e.input, 'down', 'down', 'down', 'down', 'down'); L = shown(e);
must(L[0].str === rows[rows.length - 22] && L[21].str === rows[rows.length - 1], `it stops at the last row (${rows.length} rows, 22 shown)`);
await F.keys(e.input, 'up'); L = shown(e); must(L[0].str === rows[rows.length - 23], 'up shows one row back');
await F.keys(e.input, 'left', 'right', 'start'); must(res === 'open', 'left, right and START do nothing');
await F.keys(e.input, 'b');
must(res === undefined && e.input.top().name === 'walk' && shown(e).length === 0 && e.draw.live().length === 0, 'B closes the credits: mode popped, everything freed');
must(e.hud.calls[e.hud.calls.length - 1] === 'show', 'and shows the HUD again (the walking mode is on top)');
e = mk({...content.texts, credits: ['Short.', 'Two.']}); res = 'open'; T.openCredits(e).then((v) => { res = v; }); await F.flush(); await F.flush();
await F.keys(e.input, 'down'); L = shown(e);
must(L[0].str === 'Short.' && L[1].str === 'Two.' && L[2].str === '', 'a short list never scrolls; rows past the last are empty');
await F.keys(e.input, 'a'); must(res === undefined, 'A closes it too');
e = mk({...content.texts, credits: ['x'.repeat(39)]});
must(await rejects(T.openCredits(e), /x{39}/), 'a row longer than 38 letters rejects naming it');
must(e.input.top().name === 'walk' && e.draw.all.length === 0, '... before anything is pushed or drawn');
// in headless Chromium: the title against the approved picture, then the credits with real keys
let st = null;
try {
  st = await Bw.openStage();
  await st.ev(`const e = __stage.engine; const T = await __stage.use('pages/title.js'); e.pages.openCredits = T.openCredits; window.__res = null; T.openTitle(e).then((v) => { window.__res = v; }); return true;`);
  await st.waitFor(`__stage.top() === 'title'`); await st.wait(400);
  const texts = await st.ev(`return __stage.engine.text.drawn().map((t) => [t.text, t.x, t.y]);`);
  const find = (s) => texts.find((t) => t[0] === s);
  must(find('A tale') && find('A tale')[1] === 216 && find('A tale')[2] === 24, `the tagline "A tale" is centred on x 240 with real letters (8 px): at 216,24 (drawn: ${JSON.stringify(texts)})`);
  must(find('>New game') && find('>New game')[1] === 204 && find(' Credits'), 'the entries >New game and Credits are drawn');
  const shot = await st.shot(), ref = Bw.readPng(asset('title.png')), refAt = (x, y) => ref.at(x * 2 + 1, y * 2 + 1);
  const pts = [['the art', 20, 20], ['the art', 100, 10], ['the art', 150, 30], ['the art', 4, 100], ['the art', 4, 200], ['the art', 156, 120], ['the art', 80, 236],
    ['the back', 300, 200], ['the back', 170, 150], ['the back', 310, 10]];
  for (const [what, x, y] of pts) must(Bw.near(shot.at(x, y), refAt(x, y), 40), `${what} at ${x},${y} looks as in title.png (screen ${shot.at(x, y).slice(0, 3)}, picture ${refAt(x, y).slice(0, 3)})`);
  const s1 = await st.ev(`return __stage.engine.draw.drawn().filter((d) => d.kind === 'rect' && d.w === 2).map((d) => d.y).join(',');`);
  await st.wait(500);
  const s2 = await st.ev(`return __stage.engine.draw.drawn().filter((d) => d.kind === 'rect' && d.w === 2).map((d) => d.y).join(',');`);
  must(s1 && s1 !== s2, `the sparks move in half a second (${s1} then ${s2})`);
  await st.press('ArrowDown'); await st.wait(100); await st.press('ArrowDown'); await st.wait(100); await st.press('Space');   // past Controls (V2CT)
  await st.waitFor(`__stage.top() === 'page:credits'`);
  const ct = await st.ev(`return __stage.engine.text.drawn().map((t) => t.text);`);
  must(ct.includes('The Cinder King') && ct.some((t) => /System Reference Document 5\.1/.test(t)), `A on Credits opens the credits (drawn: ${JSON.stringify(ct.slice(0, 6))})`);
  await st.press('Escape'); await st.waitFor(`__stage.top() === 'title'`);
  await st.press('ArrowUp'); await st.wait(100); await st.press('ArrowUp'); await st.wait(100); await st.press('Enter');
  must(await st.waitFor(`window.__res === 'new'`), 'back on the title, START on New game resolves "new"');
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (x) { must(false, 'browser: ' + (x && x.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-643: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/title.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/title.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default|setTimeout|setInterval/.test(src)) { failed++; console.log('FAIL step-643: pages/title.js must not use Phaser, window, document, timers or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-643' : 'PASS step-643'); process.exit(failed ? 1 : 0);
