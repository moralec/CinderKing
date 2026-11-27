// step 541 (systems/walk.js): node plans/v2-walk-b/tests/step-541.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-541: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-541: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-b/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset("../tests/fakes.mjs")).href);
const Ct = await load("core/content.js"), Tl = await load("core/tiled.js"), St = await load("core/state.js");
const json = (rel) => JSON.parse(fs.readFileSync(asset("game/" + rel), "utf8"));
const getJson = (p) => Promise.resolve(json(p));
// the engine of a walk test: real content, story and state; stand-ins for the map, the actors, the fades and the runner that record what they are asked
function mkEngine() {
  const log = [], game = json("data/game.json");
  const content = {game, cast: json("data/cast.json"), overlays: json("data/overlays.json"), pack: json("data/story/P.json"), maps: {}};
  const e = {config: {SCREEN: {W: 320, H: 240}, TILE: 16, WALK_MS: 200}, content, state: St.newState(game, {}), log, lines: []};
  let cur = null, closed = [], black = false; const people = new Map(); let things = [];
  e.map = {async load(id) { log.push("load " + id); await new Promise((r) => setTimeout(r, 5)); cur = await Ct.loadMap(content, id, getJson); closed = []; },
    current: () => cur, setBlocks(n) { log.push("blocks " + n.join(",")); closed = n; },
    solid(x, y) { const k = Tl.kindAt(cur, x, y); return k === "solid" || k === "water" || closed.some((b) => cur.blocks[b].cells.some((c) => c.x === x && c.y === y)); },
    lookAt() {}, toScreen: (x, y) => ({x, y})};
  e.actors = {async setPlaces(list) { log.push("places " + JSON.stringify(list)); for (const w of [...people.keys()]) if (w !== "rowan") people.delete(w); for (const p of list) people.set(p.who, {x: p.x, y: p.y, facing: p.facing}); },
    async setThings(list) { log.push("things " + JSON.stringify(list)); things = list; },
    async put(who, x, y, facing) { log.push(`put ${who} ${x},${y} ${facing}`); people.set(who, {x, y, facing}); },
    face(who, dir) { log.push(`face ${who} ${dir}`); people.get(who).facing = dir; },
    async step(who, dir) { log.push(`step ${who} ${dir}`); const p = people.get(who), d = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]}[dir]; p.x += d[0]; p.y += d[1]; p.facing = dir; await new Promise((r) => setTimeout(r, 5)); },
    at(x, y) { for (const [w, p] of people) if (p.x === x && p.y === y) return {kind: "person", id: w, solid: true}; const t = things.find((t) => t.x === x && t.y === y); return t ? {kind: "thing", id: t.id, solid: t.solid !== false} : null; },
    where: (who) => people.has(who) ? {...people.get(who)} : null};
  e.fx = {async fade(dir) { log.push("fade " + dir); black = dir === "out"; }, overlay(def) { log.push("overlay " + JSON.stringify(def)); }, isBlack: () => black};
  e.runner = {async run(steps) { log.push("run " + JSON.stringify(steps)); e.lines.push(...steps.flatMap((s) => s.say || [])); }, running: () => false};
  return e;
}
const rowan = (e) => e.actors.where("rowan");
const Bw = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const W = await load('systems/walk.js');
const e = mkEngine(), walk = W.createWalk(e), L = e.log;
await walk.enter('brindlemere#rowan', null);
const press = async (a) => { L.length = 0; e.lines.length = 0; const r = walk.mode.press(a); must(r && typeof r.then === 'function', `press('${a}') returns a promise`); if (r && r.then) await r; };
const putAt = async (x, y, f) => { await e.actors.put('rowan', x, y, f); };
const at = () => `${rowan(e).x},${rowan(e).y}`;
// a free cell: turn and step
await press('left');
must(L.includes('face rowan left') && L.includes('step rowan left') && at() === '42,33', `an arrow turns Rowan and, if the cell is free, steps (log: ${L.join(' | ')})`);
must(e.state.at.x === 42 && e.state.at.y === 33 && e.state.at.facing === 'left', `after a step the state knows his cell and facing (got ${JSON.stringify(e.state.at)})`);
// a solid cell: turn only
await putAt(44, 33, 'down'); await press('up');
must(L.includes('face rowan up') && !L.some((l) => l.startsWith('step')) && at() === '44,33' && e.lines.length === 0, 'a solid cell: he turns and does not step, and nothing is said');
// a person: turn only
await putAt(8, 18, 'down'); await press('left');
must(!L.some((l) => l.startsWith('step')) && at() === '8,18', 'a person on the cell: he does not step');
// a thing that is not solid: walk onto it
await putAt(29, 30, 'up'); await press('up');
must(L.includes('step rowan up') && at() === '29,29', 'a thing that is not solid does not stop him');
// a door with a room: step in, then travel to its `to`
await putAt(43, 33, 'down'); await press('up');
must(L.includes('step rowan up') && L.includes('load rowan-house') && e.map.current().id === 'rowan-house' && at() === '7,9', `a step onto a door with a to travels there (walk.enter): Rowan's house, 7,9 (log: ${L.join(' | ')})`);
must(L.indexOf('step rowan up') < L.indexOf('load rowan-house'), 'he steps onto the door first, then the map changes');
// and out again: ends where it started
await press('down');
must(e.map.current().id === 'brindlemere' && at() === '43,33' && rowan(e).facing === 'down', `out through the house door he is back on 43,33 facing down (got ${e.map.current().id} ${at()})`);
// a lock: the line, no step
St.setFlag(e.state, 'storm-night'); await walk.enter('rowan-house#door', 'brindlemere');
await press('down');
must(e.lines.length === 1 && /no one's going anywhere/.test(e.lines[0]) && e.map.current().id === 'rowan-house' && at() === '7,9', `a locked door gives its line through engine.runner.run([{say: [line]}]) and he stays (lines: ${JSON.stringify(e.lines)})`);
must(L.some((l) => l === 'run [{"say":["' + e.lines[0].replace(/"/g, '\\"') + '"]}]'), `the line is run as the script [{say: [line]}] (log: ${L.join(' | ')})`);
e.state.flags = []; await walk.enter('brindlemere#rowan', null);
// doors with no room: the pack's lines (story.js lockFor with noRoom)
await putAt(7, 9, 'up'); await press('up');
must(same(e.lines, ['The barn is barred from inside.']) && at() === '7,9' && e.map.current().id === 'brindlemere', `a door with no to gives its own line from pack.doors (lines: ${JSON.stringify(e.lines)})`);
await putAt(6, 18, 'up'); await press('up');
must(same(e.lines, ['Nobody home.']) && at() === '6,18', `a door with no to and no line of its own gives the "*" line (lines: ${JSON.stringify(e.lines)})`);
// a door with dir opens only with that key
e.content.maps.brindlemere.doors.barn.dir = 'down';
await putAt(7, 9, 'up'); await press('up');
must(e.lines.length === 0 && at() === '7,9' && !L.some((l) => l.startsWith('step')), "a door whose dir is another key: nothing happens (no line, no step)");
delete e.content.maps.brindlemere.doors.barn.dir; e.content.maps.brindlemere.doors.barn.dir = null;
// the roads: closed gates give their lines
await putAt(1, 19, 'left'); await press('left');
must(e.lines.length === 1 && /coast road/.test(e.lines[0]) && at() === '1,19', `the west exit, gate closed: its line, and he stays (lines: ${JSON.stringify(e.lines)})`);
await putAt(32, 1, 'up'); await press('up');
must(e.lines.length === 1 && /north road/.test(e.lines[0]) && at() === '32,1', 'the north exit: its line');
await putAt(45, 42, 'down'); await press('down');
must(e.lines.length === 1 && /Willowfen/.test(e.lines[0]) && at() === '45,42', 'the south exit: its line');
// the drawn gate stops him while it is shut, with the gate's line
await putAt(57, 12, 'up'); await press('up');
must(e.lines.length === 1 && /Thornwood road/.test(e.lines[0]) && at() === '57,12', `walking into the shut gate (a closed block): he stays and the gate's line is said (lines: ${JSON.stringify(e.lines)})`);
// the gate opens on its condition: through the gate, then out by the east exit to the gate's `to`
St.setFlag(e.state, 'road-open'); const rr = walk.refresh(); if (rr && rr.then) await rr;
await press('up');
must(at() === '57,11' && e.lines.length === 0, 'once the gate is open (refresh after the flag) he walks through where it stood');
await putAt(62, 3, 'right'); await press('right');
must(L.includes('step rowan right') && e.map.current().id === 'rowan-house' && at() === '7,9', `an open exit leads to its gate's to (here the test pack sends the east road into the house) (log: ${L.join(' | ')})`);
// keys that are not arrows do nothing here; a press while busy is ignored
await walk.enter('brindlemere#rowan', null);
for (const k of ['a', 'b', 'start']) await press(k);
must(at() === '43,33' && !L.some((l) => /^(step|run|face)/.test(l)), 'a, b and start do nothing in this part');
L.length = 0; const s1 = walk.mode.press('left'); const s2 = walk.mode.press('left'); await s1; if (s2 && s2.then) await s2;
must(L.filter((l) => l === 'step rowan left').length === 2 && at() === '41,33', 'a press during a step is kept and taken when the step ends (review 4: a held arrow walks without a stop), one step each, never a jump');
// the real game, in headless Chromium: real keys through input.js, real map and actors: into the house and out
let st = null;
try {
  st = await Bw.openStage();
  await st.ev(`const e = __stage.engine; e.map = (await __stage.use('systems/map.js')).createMap(e); e.actors = (await __stage.use('systems/actors.js')).createActors(e);
    e.walk = (await __stage.use('systems/walk.js')).createWalk(e); await e.walk.enter('brindlemere#rowan', null); e.input.push(e.walk.mode); return true;`);
  const where = () => st.ev(`const e = __stage.engine, r = e.actors.where('rowan'); return e.map.current().id + ' ' + r.x + ',' + r.y + ' ' + r.facing;`);
  must((await where()) === 'brindlemere 43,33 down', `in the browser Rowan starts at his door (got ${await where()})`);
  await st.press('ArrowLeft'); await st.waitFor(`!__stage.engine.walk.busy()`, 3000); await st.wait(50);
  must((await where()) === 'brindlemere 42,33 left', `the left arrow key walks him one tile left (got ${await where()})`);
  await st.press('ArrowRight'); await st.waitFor(`!__stage.engine.walk.busy()`, 3000); await st.wait(50);
  await st.press('ArrowUp'); await st.wait(100); await st.waitFor(`!__stage.engine.walk.busy()`, 5000); await st.wait(50);
  must((await where()) === 'rowan-house 7,9 up', `the up key at his door takes him into his house (got ${await where()})`);
  await st.press('ArrowDown'); await st.wait(100); await st.waitFor(`!__stage.engine.walk.busy()`, 5000); await st.wait(50);
  must((await where()) === 'brindlemere 43,33 down', `the down key at the house door takes him out where he started (got ${await where()})`);
  await st.press('ArrowLeft'); await st.wait(30); await st.press('ArrowLeft'); await st.wait(30);
  await st.waitFor(`!__stage.engine.walk.busy()`, 3000); await st.wait(250);
  const w2 = await where();
  must(w2 === 'brindlemere 41,33 left' || w2 === 'brindlemere 42,33 left', `two quick presses: one or two steps, never a jump (got ${w2})`);
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (x) { must(false, 'browser: ' + (x && x.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-541: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-541: systems/walk.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-541' : 'PASS step-541'); process.exit(failed ? 1 : 0);
