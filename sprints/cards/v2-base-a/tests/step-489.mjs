// step 489 (input.js part 1: the mode stack): node plans/v2-base-a/tests/step-489.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-489: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-489: ${msg}`); } };
const J = (x) => JSON.stringify(x);
const throws = (f, re) => { try { f(); return false; } catch (e) { return re.test(e && e.message); } };
try {
const C = await load('config.js');
const I = await load('input.js');
must(typeof I.createInput === 'function', 'input.js must export createInput');
const inp = I.createInput(C);   // in Node: no window, no keys; the stack still works
for (const n of ['push', 'pop', 'top', 'press', 'poll']) must(typeof inp[n] === 'function', `createInput(config) returns ${n}()`);
must(inp.top() === null, 'top() is null when no mode is pushed');
let threw = false; try { inp.press('a'); inp.poll(); } catch (e) { threw = true; } must(!threw, 'press and poll with no mode do nothing (no error)');
const got = []; const walk = {name: 'walk', press: (a) => got.push('walk:' + a)}; const page = {name: 'page:items', press: (a) => got.push('page:' + a)};
inp.push(walk); must(inp.top() === walk, 'push(mode) makes it the top mode');
for (const a of ['up', 'down', 'left', 'right', 'a', 'b', 'start']) inp.press(a);
must(J(got) === J(['walk:up', 'walk:down', 'walk:left', 'walk:right', 'walk:a', 'walk:b', 'walk:start']), `press(action) hands each of the seven actions to the top mode (got ${J(got)})`);
got.length = 0; inp.push(page); inp.press('a');
must(J(got) === J(['page:a']), `only the top mode gets a press (got ${J(got)})`);
must(throws(() => inp.pop(walk), /walk/), 'pop(mode) of a mode that is not on top throws an Error naming it');
must(inp.top() === page, 'a refused pop changes nothing');
inp.pop(page); must(inp.top() === walk, 'pop(mode) removes the top mode');
got.length = 0; inp.press('b'); must(J(got) === J(['walk:b']), 'after a pop the mode below gets the presses again');
must(throws(() => inp.press('jump'), /jump/), "press('jump') throws an Error naming the unknown action");
must(throws(() => inp.push({press() {}}), /mode/i), 'push of a mode with no name throws');
must(throws(() => inp.push({name: 'x'}), /x/), 'push of a mode with no press function throws an Error naming it');
inp.pop(walk); must(inp.top() === null, 'pop of the last mode leaves the stack empty');
const nested = []; const outer = {name: 'outer', press: (a) => { nested.push('outer:' + a); if (a === 'a') inp.push(inner); }}; const inner = {name: 'inner', press: (a) => nested.push('inner:' + a)};
inp.push(outer); inp.press('a'); inp.press('a');
must(J(nested) === J(['outer:a', 'inner:a']), `a mode may push another mode from inside press; the next press goes to it (got ${J(nested)})`);
} catch (e) { failed++; console.log(`FAIL step-489: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'input.js'), 'utf8');
if (/export default/.test(src)) { failed++; console.log('FAIL step-489: input.js must have named exports only (engine rule D0)'); }
if (/\bimport\b/.test(src)) { failed++; console.log('FAIL step-489: input.js imports nothing (config is passed in)'); }
if (/__game/.test(src)) { failed++; console.log('FAIL step-489: input.js must not touch window.__game (only hook.js does)'); }
console.log(failed ? 'FAIL step-489' : 'PASS step-489'); process.exit(failed ? 1 : 0);
