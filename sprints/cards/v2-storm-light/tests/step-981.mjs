// step 981 (core/content.js, main.js, hook.js: the overlays' flash checks, the map's area for a strike, the hook's last strike):
//   node plans/v2-storm-light/tests/step-981.mjs   (in the build folder; exit 0 = pass)
// Design storm-light ("Checks", "Where"): core/content.js checks every overlay's flash, old and new fields, and a file with no overlays
// passes; main.js gives createFx an extra mapArea() (the current map's area on the screen, cut to the screen, or null with no map);
// hook.js shows window.__game.fx.lastStrike from engine.fx.lastStrike().
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-981: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-981: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
const J = JSON.stringify, copy = (x) => JSON.parse(J(x));
try {
  // 1. the checks, on the engine's sample game (its overlays.json has only its version key)
  const Ct = await imp('core/content.js');
  const ROOT = path.resolve(process.cwd(), 'test/sample-game'), rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const Fl = rd('data/game.json').files;
  const SOUNDS = { thunder: 'assets/sfx/thunder.ogg', 'thunder-near': 'assets/sfx/thunder-near.ogg', 'thunder-far': 'assets/sfx/thunder-far.ogg' };
  const OLD = { tint: '#28324a', alpha: 0.25, flash: { every: [4000, 8000], ms: 90, sound: 'thunder', at: 'window', box: [9, 1, 15, 12], alpha: 0.9 } };
  const NEW = { tint: '#28324a', alpha: 0.25, flash: { every: [4000, 8000], at: 'window', box: [9, 1, 15, 12], light: '#dce8ff', fade: 260,
    glow: { px: 6, alpha: 0.5 }, beam: { length: 120, left: 30, right: 22 },
    strikes: [
      { id: 'near', weight: 1, room: 0.42, window: 1.0, beam: 0.55, flicker: [[0, 70], [120, 200]], sound: 'thunder-near', delay_ms: 50 },
      { id: 'middle', weight: 2, room: 0.30, window: 0.95, beam: 0.42, flicker: [[0, 60], [140, 210]], sound: 'thunder', delay_ms: 700 },
      { id: 'far', weight: 2, room: 0.16, window: 0.8, beam: 0.25, flicker: [[0, 110]], sound: 'thunder-far', delay_ms: 1600 }] } };
  const OUT = { flash: { every: [3000, 6000], light: '#dce8ff', fade: 260, strikes: [{ weight: 1, room: 0.42, flicker: [[0, 70]], sound: 'thunder' }] } };
  const load = (edit, noSounds) => {
    const ov = { overlays: 1, old: copy(OLD), new: copy(NEW), out: copy(OUT), night: { tint: '#101a40', alpha: 0.6 }, note: 'words' };
    const au = rd(Fl.audio); if (!noSounds) au.sounds = { ...(au.sounds || {}), ...SOUNDS };
    if (edit) edit({ ov, F: ov.new.flash, S: ov.new.flash.strikes[0], O: ov.old.flash });
    const over = { [Fl.overlays]: ov, [Fl.audio]: au };
    return Ct.loadContent(async (p) => (p in over ? copy(over[p]) : rd(p)));
  };
  const loads = async (label, edit) => { try { await load(edit); } catch (x) { must(false, `${label}: should load, threw ${x && x.message}`); } };
  const fails = async (label, edit, field) => { let err = null; try { await load(edit); } catch (x) { err = x; }
    must(err && err.name === 'ContentError' && err.message.includes(field) && err.message.includes(Fl.overlays),
      `${label}: a ContentError naming ${Fl.overlays} and ${field} (got ${err ? err.name + ': ' + err.message : 'no error'})`); };
  try { await Ct.loadContent(async (p) => rd(p)); } catch (x) { must(false, `the sample game as it is (no overlays) should load, threw ${x && x.message}`); }
  await loads('old, new and outdoor flashes, an overlay with no flash and a note', null);
  await loads('a strike with no window, beam, delay_ms or id', (d) => { const S = d.S; delete S.window; delete S.beam; delete S.delay_ms; delete S.id; });
  await loads('an old flash with no sound, ms or alpha', (d) => { delete d.O.sound; delete d.O.ms; delete d.O.alpha; });
  for (const [label, edit, field] of [
    ['flash a list', (d) => { d.ov.new.flash = []; }, 'new.flash'],
    ['every one number', (d) => { d.F.every = [4000]; }, 'new.flash.every'],
    ['every backwards', (d) => { d.F.every = [8000, 4000]; }, 'new.flash.every'],
    ['at empty', (d) => { d.F.at = ''; }, 'new.flash.at'],
    ['box of three', (d) => { d.F.box = [1, 2, 3]; }, 'new.flash.box'],
    ['light a name', (d) => { d.F.light = 'white'; }, 'new.flash.light'],
    ['fade -1', (d) => { d.F.fade = -1; }, 'new.flash.fade'],
    ['glow.px 0', (d) => { d.F.glow.px = 0; }, 'new.flash.glow.px'],
    ['glow.px 2.5', (d) => { d.F.glow.px = 2.5; }, 'new.flash.glow.px'],
    ['glow.alpha 2', (d) => { d.F.glow.alpha = 2; }, 'new.flash.glow.alpha'],
    ['beam.length 0', (d) => { d.F.beam.length = 0; }, 'new.flash.beam.length'],
    ['beam.left -3', (d) => { d.F.beam.left = -3; }, 'new.flash.beam.left'],
    ['strikes beside ms', (d) => { d.F.ms = 90; }, 'new.flash.ms'],
    ['strikes beside sound', (d) => { d.F.sound = 'thunder'; }, 'new.flash.sound'],
    ['strikes empty', (d) => { d.F.strikes = []; }, 'new.flash.strikes'],
    ['weight 0', (d) => { d.S.weight = 0; }, 'new.flash.strikes.0.weight'],
    ['room missing', (d) => { delete d.S.room; }, 'new.flash.strikes.0.room'],
    ['window 1.5', (d) => { d.S.window = 1.5; }, 'new.flash.strikes.0.window'],
    ['flicker empty', (d) => { d.S.flicker = []; }, 'new.flash.strikes.0.flicker'],
    ['flicker span backwards', (d) => { d.S.flicker = [[70, 0]]; }, 'new.flash.strikes.0.flicker.0'],
    ['flicker spans overlap', (d) => { d.S.flicker = [[0, 70], [60, 100]]; }, 'new.flash.strikes.0.flicker.1'],
    ['sound unknown', (d) => { d.S.sound = 'boom'; }, 'new.flash.strikes.0.sound'],
    ['delay_ms -1', (d) => { d.S.delay_ms = -1; }, 'new.flash.strikes.0.delay_ms'],
    ['id a number', (d) => { d.S.id = 3; }, 'new.flash.strikes.0.id'],
    ['old ms 0', (d) => { d.O.ms = 0; }, 'old.flash.ms'],
    ['old alpha 3', (d) => { d.O.alpha = 3; }, 'old.flash.alpha'],
    ['old sound unknown', (d) => { d.O.sound = 'boom'; }, 'old.flash.sound'],
  ]) await fails(label, edit, field);

  // 2. main.js: createFx's extras give mapArea(), worked out from the current map and the camera, cut to the screen
  const src = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
  const at = src.indexOf('mapArea:');
  must(at > 0, 'main.js gives createFx an extra named mapArea');
  if (at > 0) {
    // the arrow function after "mapArea:", up to its matching closing brace
    const from = src.indexOf('{', src.indexOf('=>', at)); let depth = 0, end = from;
    for (; end < src.length; end++) { if (src[end] === '{') depth++; else if (src[end] === '}') { depth--; if (depth === 0) break; } }
    const fn = new Function('engine', 'screen', 'return (' + src.slice(src.indexOf('(', at), end + 1) + ');');
    const screen = { w: 320, h: 240 };
    const eng = (map, cam) => ({ config: { TILE: 16 }, map: { current: () => map, toScreen: (px, py) => ({ x: px - cam[0], y: py - cam[1] }) } });
    const area = (map, cam) => fn(eng(map, cam), screen)();
    const room = { w: 14, h: 11, tile: 16 };   // Rowan's house, 224 x 176, centred on the screen: the camera at (-48, -32)
    must(J(area(room, [-48, -32])) === J([48, 32, 224, 176]), `a small room centred: its own 224 x 176 at (48, 32) (got ${J(area(room, [-48, -32]))})`);
    const big = { w: 64, h: 44, tile: 16 };
    must(J(area(big, [200, 100])) === J([0, 0, 320, 240]), `a big map scrolled: cut to the screen (got ${J(area(big, [200, 100]))})`);
    must(J(area(big, [1024 - 300, 0])) === J([0, 0, 300, 240]), `near its right edge: only what the map covers (got ${J(area(big, [724, 0]))})`);
    must(area(null, [0, 0]) === null, `no map: null (got ${J(area(null, [0, 0]))})`);
  }

  // 3. hook.js: window.__game.fx.lastStrike, a copy of engine.fx.lastStrike(), or null
  globalThis.window = {};
  const H = await imp('hook.js');
  let last = null;
  H.installHook({ fx: { fading: () => false, lastStrike: () => last }, input: { top: () => null } });
  const g = globalThis.window.__game;
  must(g.fx && g.fx.lastStrike === null, `before any strike: window.__game.fx.lastStrike is null (got ${J(g.fx)})`);
  last = { index: 2, id: 'far', at: 4321 };
  must(J(g.fx && g.fx.lastStrike) === J({ index: 2, id: 'far', at: 4321 }), `after one: {index, id, at} (got ${J(g.fx)})`);
  g.fx.lastStrike.index = 9; must(last.index === 2, 'it is a copy (a test cannot change the engine through it)');
  H.installHook({ fx: { fading: () => false }, input: { top: () => null } });
  must(globalThis.window.__game.fx && globalThis.window.__game.fx.lastStrike === null, 'an fx with no lastStrike: null, no throw');
} catch (e) { failed++; console.log(`FAIL step-981: ${e && e.stack}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-981' : 'PASS step-981'); process.exit(failed ? 1 : 0);
