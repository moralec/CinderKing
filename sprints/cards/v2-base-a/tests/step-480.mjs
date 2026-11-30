// step 480 (config.js): node plans/v2-base-a/tests/step-480.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-480: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-480: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const C = await load('config.js');
const names = ['SCREEN', 'TILE', 'LAYERS', 'WALK_MS', 'REPEAT_MS', 'FADE_MS', 'HINT_MS', 'KEYS', 'PAD', 'RENDERER', 'FONT'];
for (const n of names) must(n in C, `config.js must export ${n}`);
const extra = Object.keys(C).filter(k => !names.includes(k)); must(extra.length === 0, `config.js exports only the listed names (extra: ${extra.join(', ')})`);
must(J(C.SCREEN) === J({W: 320, H: 240}), `SCREEN is {W: 320, H: 240} (got ${J(C.SCREEN)})`);
must(C.TILE === 16, 'TILE is 16');
must(J(C.LAYERS) === J(['ground', 'actors', 'over', 'light', 'hud', 'box', 'page', 'fade']), `LAYERS are the eight names, back to front (got ${J(C.LAYERS)})`);
must(C.WALK_MS === 180 && C.REPEAT_MS === 150 && C.FADE_MS === 300 && C.HINT_MS === 2500, `WALK_MS 180, REPEAT_MS 150, FADE_MS 300, HINT_MS 2500 (got ${C.WALK_MS}, ${C.REPEAT_MS}, ${C.FADE_MS}, ${C.HINT_MS})`);
const keys = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyZ: 'a', Space: 'a', KeyX: 'b', Escape: 'b', Enter: 'start'};
must(C.KEYS && Object.keys(C.KEYS).length === 9 && Object.entries(keys).every(([k, v]) => C.KEYS[k] === v), `KEYS maps the nine key codes to actions (got ${J(C.KEYS)})`);
const pad = {buttons: {0: 'a', 1: 'b', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right'}, stick: 0.5};
must(C.PAD && C.PAD.stick === 0.5 && C.PAD.buttons && Object.keys(C.PAD.buttons).length === 7 && Object.entries(pad.buttons).every(([k, v]) => C.PAD.buttons[k] === v), `PAD is ${J(pad)} (got ${J(C.PAD)})`);
must(C.RENDERER === 'auto', `RENDERER is 'auto' (got ${J(C.RENDERER)})`);
must(J(C.FONT) === J({key: 'font', image: 'assets/fonts/press-start-8.png', data: 'assets/fonts/press-start-8.json', size: 8, line: 10}), `FONT is {key, image, data, size: 8, line: 10} as the page says (got ${J(C.FONT)})`);
for (const n of ['SCREEN', 'LAYERS', 'KEYS', 'PAD', 'FONT']) must(Object.isFrozen(C[n]), `${n} is frozen (Object.freeze), so no file can change it`);
must(C.PAD && Object.isFrozen(C.PAD.buttons), 'PAD.buttons is frozen too');
} catch (e) { failed++; console.log(`FAIL step-480: ${e && e.message}`); }
// engine rule D0: named exports only, no imports, no Phaser, no browser things
const src = fs.readFileSync(path.resolve(process.cwd(), 'config.js'), 'utf8');
if (/\bPhaser\b|\bwindow\b|\bdocument\b|export default|\bimport\b/.test(src)) { failed++; console.log('FAIL step-480: config.js must not import, use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-480' : 'PASS step-480'); process.exit(failed ? 1 : 0);
