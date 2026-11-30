// step 605 (main.js): node plans/v2-talk-b/tests/step-605.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-605: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-605: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-b/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
for (const f of ['systems/map.js', 'systems/actors.js', 'systems/walk.js', 'systems/talk.js', 'systems/runner.js', 'systems/triggers.js', 'pages/hud.js', 'core/content.js'])
  must(fs.existsSync(path.resolve(process.cwd(), f)), `${f} must be in the build folder (earlier cards)`);
const src = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
must(/export\s+(async\s+)?function\s+start\b/.test(src), 'main.js still exports start()');
let g = null;
try {
  g = await B.openGame();
  const s = await g.ev(`const e = __main.engine; return {ready: e.ready, mode: e.input.top() && e.input.top().name, map: e.map && e.map.current() && e.map.current().id,
    rowan: e.actors && e.actors.where('rowan'), maren: e.actors && e.actors.where('elder-maren'), pella: e.actors && e.actors.where('pella-thrushcombe'),
    at: e.state.at, keys: Object.keys(e).sort(), black: e.fx.isBlack(), walkMode: e.input.top() === (e.walk && e.walk.mode),
    texts: e.text.drawn().map((t) => t.text), pics: e.draw.drawn().map((d) => d.id)};`);
  must(s.ready === true, 'start() resolves with the engine, ready true');
  for (const k of ['config', 'content', 'state', 'clock', 'rng', 'screen', 'text', 'draw', 'fx', 'input', 'map', 'actors', 'talk', 'runner', 'triggers', 'walk', 'hud', 'pages'])
    must(s.keys.includes(k), `the engine has ${k} (D0's Engine) (keys: ${s.keys.join(', ')})`);
  must(s.walkMode && s.mode === 'walk', `the walking mode of systems/walk.js is on top of the input stack (top: ${s.mode})`);
  must(s.map === 'brindlemere' && s.rowan && s.rowan.x === 43 && s.rowan.y === 33 && s.rowan.facing === 'down', `Rowan stands on the manifest's start place, brindlemere#rowan: 43,33 facing down (got ${s.map} ${JSON.stringify(s.rowan)})`);
  must(s.at && s.at.map === 'brindlemere' && s.at.x === 43 && s.at.y === 33, `the state knows where he is (got ${JSON.stringify(s.at)})`);
  must(s.maren && s.maren.x === 7 && s.maren.y === 18 && s.pella && s.pella.x === 10 && s.pella.y === 26, `the pack's people stand where it puts them (Maren 7,18, Pella 10,26; got ${JSON.stringify([s.maren, s.pella])})`);
  must(s.black === false, 'the screen has faded in');
  must(s.pics.includes('map:brindlemere') && s.pics.includes('sheet:rowan-0'), `the map and Rowan are drawn (pictures: ${s.pics.join(', ')})`);
  must(s.texts.includes('Brindlemere') && s.texts.includes('15'), `the HUD is drawn: the place's name and the gold (texts: ${JSON.stringify(s.texts)})`);
  const hook = await g.ev(`return {ready: window.__game.ready, mode: window.__game.mode, idle: window.__game.idle};`);
  must(hook.ready === true && hook.mode === 'walk' && hook.idle === true, `the hook is installed: ready, mode 'walk', idle (got ${JSON.stringify(hook)})`);
  await g.press('ArrowLeft'); await g.wait(500);
  const r = await g.ev(`return __main.engine.actors.where('rowan');`);
  must(r.x === 42 && r.y === 33 && r.facing === 'left', `a real ArrowLeft walks him one cell west (got ${JSON.stringify(r)})`);
  await g.press('ArrowRight'); await g.wait(400); await g.press('ArrowUp'); await g.wait(1500);
  const h = await g.ev(`const e = __main.engine; return {map: e.map.current().id, rowan: e.actors.where('rowan')};`);
  must(h.map === 'rowan-house' && h.rowan.x === 7 && h.rowan.y === 9, `through his door he enters his house (got ${JSON.stringify(h)})`);
  must(g.errors.length === 0, `no errors in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (e) { must(false, 'browser: ' + (e && e.message)); } finally { if (g) await g.close(); }
} catch (e) { failed++; console.log(`FAIL step-605: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
if (/\bPhaser\b|window\.__game|export default/.test(src)) { failed++; console.log('FAIL step-605: main.js must not use Phaser, window.__game or a default export (engine rule D0)'); }
if (/\b(320|240)\b/.test(src)) { failed++; console.log('FAIL step-605: main.js must not write a screen number (320, 240): sizes come from config.js'); }
console.log(failed ? 'FAIL step-605' : 'PASS step-605'); process.exit(failed ? 1 : 0);
