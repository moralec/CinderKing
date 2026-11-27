// step 804 (input.js part 3: down(action), what is held now): node plans/v2-small-fixes-a/tests/step-804.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-804: ${msg}`); } };
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const f = path.resolve(process.cwd(), 'input.js'); if (!fs.existsSync(f)) { console.log('FAIL step-804: input.js is missing'); process.exit(1); }
const src = fs.readFileSync(f, 'utf8');
must(!/^\s*import\b/m.test(src) && !/export\s+default/.test(src), 'input.js: no imports, named exports only');
const config = await import(pathToFileURL(path.resolve(process.cwd(), 'config.js')).href);
// 1. in Node with no window: down exists and every action is up
let I = await import(pathToFileURL(f).href + '?node=' + Date.now());
let inp = I.createInput(config);
must(typeof inp.down === 'function', 'createInput(config) returns down(action) beside push, pop, top, press and poll');
must(['push', 'pop', 'top', 'press', 'poll'].every((k) => typeof inp[k] === 'function'), 'push, pop, top, press and poll are kept');
if (typeof inp.down === 'function') {
  must(['up', 'down', 'left', 'right', 'a', 'b', 'start'].every((a) => inp.down(a) === false), 'with no window nothing is held: down(action) is false');
  must(throws(() => inp.down('jump'), /unknown action: "jump"/), 'down("jump") throws: unknown action: "jump"');
}
// 2. a stand-in window (key events) and game pad
const on = {}; let pads = [];
globalThis.window = {addEventListener: (type, fn) => { (on[type] = on[type] || []).push(fn); }};
Object.defineProperty(globalThis, 'navigator', {value: {getGamepads: () => pads}, configurable: true, writable: true});
const fire = (type, code, repeat = false) => { for (const fn of on[type] || []) fn({code, repeat, preventDefault() {}}); };
I = await import(pathToFileURL(f).href + '?win=' + Date.now());
inp = I.createInput(config);
const got = []; inp.push({name: 'walk', press: (a) => got.push(a)});
if (typeof inp.down === 'function') {
  fire('keydown', 'KeyX');
  must(inp.down('b') === true, 'X held (keydown KeyX, B): down("b") is true');
  must(got.join() === 'b', `the keydown still presses B once (got ${got.join()})`);
  fire('keydown', 'KeyX', true);
  must(got.join() === 'b' && inp.down('b') === true, 'the browser\'s own repeat presses nothing and B stays held');
  fire('keyup', 'KeyX');
  must(inp.down('b') === false, 'X let go (keyup): down("b") is false');
  fire('keydown', 'Escape'); must(inp.down('b') === true, 'Escape is B too: held');
  fire('keydown', 'KeyX'); fire('keyup', 'Escape');
  must(inp.down('b') === true, 'two keys of B: letting go of one keeps B held while the other is down');
  fire('keyup', 'KeyX'); must(inp.down('b') === false, '... and B is up when both are let go');
  fire('keydown', 'ArrowRight'); must(inp.down('right') === true && inp.down('left') === false, 'an arrow held: down("right") true, down("left") false');
  fire('keydown', 'KeyX'); fire('blur', undefined);
  must(inp.down('b') === false && inp.down('right') === false, 'leaving the window lets go of every key (down false after blur)');
  fire('keydown', 'KeyQ'); must(['up', 'down', 'left', 'right', 'a', 'b', 'start'].every((a) => inp.down(a) === false), 'a key that is not a game key holds nothing');
  // the pad's B (button 1) and stick
  const btn = (n) => ({pressed: n}); const pad = (b1, x = 0) => ({id: 'pad', mapping: 'standard', axes: [x, 0], buttons: [btn(false), btn(b1)]});
  pads = [pad(true)]; got.length = 0; inp.poll();
  must(inp.down('b') === true && got.join() === 'b', `the pad's B (button 1) down: down("b") true, pressed once (got ${got.join()})`);
  inp.poll(); must(inp.down('b') === true && got.join() === 'b', 'still down on the next poll: held, not pressed again');
  pads = [pad(false)]; inp.poll(); must(inp.down('b') === false, 'the pad\'s B let go: down("b") false');
  pads = [pad(false, 0.9)]; inp.poll(); must(inp.down('right') === true, 'the stick pushed right: down("right") true');
  pads = [pad(false, 0)]; inp.poll(); must(inp.down('right') === false, 'the stick back: down("right") false');
  // a key and the pad together: B stays held until both let go
  fire('keydown', 'KeyX'); pads = [pad(true)]; inp.poll(); fire('keyup', 'KeyX');
  must(inp.down('b') === true, 'X let go while the pad\'s B is down: still held');
  pads = [pad(false)]; inp.poll(); must(inp.down('b') === false, 'both let go: B up');
}
} catch (e) { failed++; console.log(`FAIL step-804: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-804' : 'PASS step-804'); process.exit(failed ? 1 : 0);
