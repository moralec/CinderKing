// step 989 (config.js, input.js, systems/walk.js: hold Y to run; B no longer runs): node plans/v2-run-y/tests/step-989.mjs   (in the build folder; exit 0 = pass)
// The author, 8 Dec: "Y run to hold, X map, A act, B back and start options". Sections 1-5 are step-806 (v2-small-fixes-a) with Y in B's
// place; 6: B held no longer runs; 7: the keys and the pad: Shift (left or right) and pad button 3 are Y, held, never repeated.
// Node: the real walk on the real Brindlemere map file, with a small stand-in engine (actors, input, runner, pages).
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-989: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-989: ${msg}`); } };
try {
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/walk.js: named exports only, no Phaser, window or document');
must(!/\b90\b/.test(src), 'no step time in code: running is engine.config.WALK_MS / 2');
const tiled = await load('core/tiled.js');
const W = await load('systems/walk.js');
const map = tiled.parseMap(JSON.parse(fs.readFileSync(fs.existsSync('data/maps/brindlemere.tmj') ? path.resolve(process.cwd(), 'data/maps/brindlemere.tmj') : (process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking') + '/data/maps/brindlemere.tmj', 'utf8')));   // the runner's build has no data/: the game folder's map
// held: the actions held now (input.down); steps: every actors.step asked for, [dir, ms]; onStep(n) may change `held` as he walks
function engineFor({held = new Set(), onStep = () => {}, noDown = false} = {}) {
  const rowan = {id: 'rowan', kind: 'person', x: 20, y: 21, facing: 'down'};
  const e = {held, steps: [], ran: [], menus: 0,
    config: {WALK_MS: 180, TILE: 16},
    map: {current: () => map, setBlocks() {}, solid: (x, y) => { const k = tiled.kindAt(map, x, y); return k !== 'walk' && k !== 'door'; }, async load() {}},
    actors: {where: (id) => (id === 'rowan' ? {x: rowan.x, y: rowan.y, facing: rowan.facing} : null), at: () => null,
      face(id, dir) { if (id === 'rowan') rowan.facing = dir; }, async setPlaces() {}, async setThings() {}, async put() {},
      async step(who, dir, ms) { e.steps.push([dir, ms]); rowan.x += {left: -1, right: 1}[dir] || 0; rowan.y += {up: -1, down: 1}[dir] || 0; await new Promise((r) => setImmediate(r)); onStep(e.steps.length, e); }},
    fx: {overlay() {}, isBlack: () => false, async fade() {}},
    content: {cast: {hero: {id: 'rowan'}}, maps: {brindlemere: map}, overlays: {}, pack: {places: [], things: [], talks: {}, quests: {}, gates: [], encounters: []}},
    state: {flags: [], quests: {}, notes: {}, used: [], bag: {}, gold: 0, at: {map: 'brindlemere', x: 20, y: 21, facing: 'down'}, seen: {lines: {}}},
    runner: {running: () => false, async run(s) { e.ran.push(s); }},
    pages: {async openMenu() { e.menus++; }},
    input: noDown ? {} : {down: (a) => held.has(a)},
    rowan};
  e.walk = W.createWalk(e);
  return e;
}
// 1. walking (Y not held): one step, at the walking pace (no time given, or WALK_MS)
let e = engineFor();
await e.walk.mode.press('right');
must(e.steps.length === 1 && e.steps[0][0] === 'right' && (e.steps[0][1] === undefined || e.steps[0][1] === null || e.steps[0][1] === 180), `Y not held: one step at the walking pace (got ${JSON.stringify(e.steps)})`);
// 2. Y held: the step takes half the time (engine.config.WALK_MS / 2)
e = engineFor({held: new Set(['y'])});
await e.walk.mode.press('right');
must(e.steps.length === 1 && e.steps[0][0] === 'right' && e.steps[0][1] === 90, `Y held, an arrow pressed: one step of WALK_MS / 2 = 90 ms (got ${JSON.stringify(e.steps)})`);
must(e.rowan.x === 21 && e.rowan.y === 21, 'and Rowan is one cell on');
// 3. Y and the arrow held: he keeps running while the arrow is held, and stops when it is let go
e = engineFor({held: new Set(['y', 'right']), onStep: (n, en) => { if (n === 4) en.held.delete('right'); }});
await e.walk.mode.press('right');
must(e.steps.length === 4 && e.steps.every(([d, ms]) => d === 'right' && ms === 90), `Y and Right held: he runs on step after step (90 ms each) until Right is let go (got ${JSON.stringify(e.steps)})`);
must(e.walk.busy() === false, 'not busy once he stops');
// Y let go mid-run: the steps after it are at the walking pace and no longer chained by the walk
e = engineFor({held: new Set(['y', 'right']), onStep: (n, en) => { if (n === 2) en.held.delete('y'); }});
await e.walk.mode.press('right');
must(e.steps.length === 2 && e.steps[0][1] === 90 && e.steps[1][1] === 90, `Y let go during the second step: no third step is chained (got ${JSON.stringify(e.steps)})`);
// running into something solid stops him (no endless retry)
e = engineFor({held: new Set(['y', 'up'])});
e.rowan.x = 30; e.rowan.y = 21; // the lane north from 30,21 is open for several cells, then a solid cell
let want = 0; while (!e.map.solid(30, 20 - want)) want++;
await e.walk.mode.press('up');
must(want >= 2 && e.steps.length === want && e.rowan.y === 21 - want, `running up from 30,21 stops at the first solid cell: ${want} steps (got ${e.steps.length}, at 30,${e.rowan.y})`);
// 4. B on the map does nothing else: no step, no script, no menu, not busy
e = engineFor();
await e.walk.mode.press('b');
must(e.steps.length === 0 && e.ran.length === 0 && e.menus === 0 && e.walk.busy() === false, `B pressed on the map does nothing (steps ${JSON.stringify(e.steps)}, scripts ${e.ran.length}, menus ${e.menus})`);
e = engineFor({held: new Set(['y'])});
await e.walk.mode.press('y'); await e.walk.mode.press('a');
must(e.steps.length === 0 && e.ran.length === 0 && e.menus === 0, 'Y held, Y and A pressed with nothing ahead: nothing (Y is only held)');
// 5. an engine whose input has no down(): walks at the walking pace, no error
e = engineFor({noDown: true});
await e.walk.mode.press('right');
must(e.steps.length === 1 && (e.steps[0][1] === undefined || e.steps[0][1] === null || e.steps[0][1] === 180), `input without down(): one step at the walking pace (got ${JSON.stringify(e.steps)})`);



// 6. B held is no longer the run: one step at the walking pace, nothing chained
e = engineFor({held: new Set(['b', 'right']), onStep: (n, en) => { if (n === 3) en.held.delete('right'); }});
await e.walk.mode.press('right');
must(e.steps.length === 1 && (e.steps[0][1] === undefined || e.steps[0][1] === null || e.steps[0][1] === 180), `B and Right held: one step at the walking pace, no run (got ${JSON.stringify(e.steps)})`);
// 7. the keys and the pad
const config = await load('config.js');
must(config.KEYS.ShiftLeft === 'y' && config.KEYS.ShiftRight === 'y', `config KEYS: ShiftLeft and ShiftRight are 'y' (got ${config.KEYS.ShiftLeft}, ${config.KEYS.ShiftRight})`);
must(config.PAD.buttons[3] === 'y', `config PAD.buttons[3] is 'y' (got ${config.PAD.buttons[3]})`);
must(config.KEYS.KeyX === 'b' && config.KEYS.Escape === 'b' && config.PAD.buttons[1] === 'b' && config.PAD.buttons[0] === 'a', 'A and B keep their keys and pad buttons');
const on = {}; let pads = [];
globalThis.window = {addEventListener: (type, fn) => { (on[type] = on[type] || []).push(fn); }};
Object.defineProperty(globalThis, 'navigator', {value: {getGamepads: () => pads}, configurable: true, writable: true});
const fire = (type, code) => { for (const fn of on[type] || []) fn({code, repeat: false, preventDefault() {}}); };
const I = await load('input.js');
const inp = I.createInput(config);
const got = []; inp.push({name: 'walk', press: (a) => got.push(a)});
must(inp.down('y') === false, 'down("y") is a known action, false with nothing held');
fire('keydown', 'ShiftLeft');
must(inp.down('y') === true && got.join() === 'y', `Shift held: down("y") true, pressed once (got ${got.join()})`);
fire('keyup', 'ShiftLeft'); must(inp.down('y') === false, 'Shift let go: down("y") false');
fire('keydown', 'ShiftRight'); must(inp.down('y') === true, 'right Shift is Y too'); fire('keyup', 'ShiftRight');
got.length = 0;
const btn = (n) => Array.from({length: 17}, (_, k) => ({pressed: k === n}));
pads = [{id: 'test pad', mapping: 'standard', buttons: btn(3), axes: [0, 0]}];
inp.poll(1000); inp.poll(1200); inp.poll(1400); inp.poll(1600);
must(inp.down('y') === true && got.join() === 'y', `pad button 3 held for 600 ms: down("y") true, pressed once, never repeated (got ${got.join()})`);
pads = [{id: 'test pad', mapping: 'standard', buttons: btn(-1), axes: [0, 0]}]; inp.poll(1700);
must(inp.down('y') === false, 'pad button 3 let go: down("y") false');
} catch (e) { failed++; console.log(`FAIL step-989: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-989' : 'PASS step-989'); process.exit(failed ? 1 : 0);
