// step 492 (hook.js part 1): node plans/v2-base-b/tests/step-492.mjs   (in the build folder; exit 0 = pass; Node, with a pretend window)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-492: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-492: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
globalThis.window = {};
const H = await load('hook.js');
must(typeof H.installHook === 'function', 'hook.js must export installHook');
// a pretend engine: only the parts the hook reads
let fading = false, scale = 3, top = null;
const texts = [{text: 'Hi', rows: ['Hi'], x: 1, y: 2, w: 16, h: 8, layer: 'hud'}];
const parts = [{kind: 'rect', id: null, x: 0, y: 0, w: 4, h: 4, layer: 'box'}];
const engine = {ready: false,
  screen: {w: 320, h: 240, get scale() { return scale; }},
  text: {drawn: () => texts.map(t => ({...t}))}, draw: {drawn: () => parts.map(p => ({...p}))},
  fx: {fading: () => fading, isBlack: () => false}, input: {top: () => top}};
const ret = H.installHook(engine);
const g = window.__game;
must(g && typeof g === 'object', 'installHook(engine) puts window.__game on the page');
must(ret === undefined || ret === g, 'installHook returns nothing (or the hook)');
must(g.ready === false, 'ready is false while engine.ready is false');
must(g.idle === false, 'idle is false while the engine is not ready');
must(g.mode === null, 'mode is null when no mode is pushed');
engine.ready = true; top = {name: 'walk', press() {}};
must(g.ready === true, 'ready follows engine.ready (read each time, not copied once)');
must(g.mode === 'walk', `mode is the top mode's name (got ${J(g.mode)})`);
must(g.idle === true, 'idle is true: ready, no fade running, the top mode not busy');
fading = true; must(g.idle === false, 'idle is false while a fade runs (engine.fx.fading())');
fading = false; top = {name: 'walk', press() {}, busy: () => true};
must(g.idle === false, "idle is false while the top mode's busy() is true");
top = {name: 'page:items', press() {}, busy: () => false};
must(g.idle === true && g.mode === 'page:items', 'idle again when busy() is false; mode follows the new top');
must(J(g.screen) === J({w: 320, h: 240, scale: 3}), `screen is {w, h, scale} (got ${J(g.screen)})`);
scale = 4; must(g.screen.scale === 4, 'screen.scale follows a resize');
g.screen.w = 1; must(g.screen.w === 320, 'changing what screen returned does not change the game');
const d = g.drawn();
must(Array.isArray(d) && d.length === 2 && d[0].text === 'Hi' && d[1].kind === 'rect', `drawn() is every text, then every picture part (got ${J(d)})`);
d[0].text = 'changed'; d.push({}); must(g.drawn().length === 2 && g.drawn()[0].text === 'Hi', 'changing what drawn() returned does not change the game');
texts.push({text: 'Two', rows: ['Two'], x: 0, y: 0, w: 24, h: 8, layer: 'hud'});
must(g.drawn().length === 3, 'drawn() is read fresh each call');
let threw = false; try { g.ready = 'x'; } catch (e) { threw = true; }
must(engine.ready === true, 'the hook cannot set engine.ready (read only)');
const names = Object.getOwnPropertyNames(g).sort();
must(J(names) === J(['drawn', 'idle', 'mode', 'ready', 'screen']), `part 1 has exactly ready, idle, mode, screen, drawn (got ${J(names)})`);
} catch (e) { failed++; console.log(`FAIL step-492: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'hook.js'), 'utf8');
if (/export default/.test(src)) { failed++; console.log('FAIL step-492: hook.js must have named exports only (engine rule D0)'); }
if (/\bimport\b/.test(src)) { failed++; console.log('FAIL step-492: hook.js imports nothing (everything comes through the engine)'); }
if (/\bPhaser\b/.test(src)) { failed++; console.log('FAIL step-492: hook.js must not use Phaser (engine rule 6)'); }
console.log(failed ? 'FAIL step-492' : 'PASS step-492'); process.exit(failed ? 1 : 0);
