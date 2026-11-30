// step 540 (systems/walk.js): node plans/v2-walk-b/tests/step-540.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-540: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-540: ${msg}`); } };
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
const W = await load('systems/walk.js');
must(typeof W.createWalk === 'function', 'systems/walk.js must export createWalk');
const e = mkEngine(), walk = W.createWalk(e);
for (const f of ['enter', 'refresh', 'busy']) must(typeof walk[f] === 'function', `createWalk(engine) returns ${f}()`);
must(walk.mode && walk.mode.name === 'walk' && typeof walk.mode.press === 'function', "walk.mode is {name: 'walk', press(action)} for the input stack");
const p = walk.enter('brindlemere#rowan', null);
must(p && typeof p.then === 'function', 'enter returns a promise');
await new Promise((r) => setTimeout(r, 1));
must(walk.busy() === true, 'busy() is true while entering a map');
await p;
must(walk.busy() === false, 'busy() is false once Rowan is on the map');
const L = e.log;
const i = (re) => L.findIndex((l) => re.test(l));
must(i(/^fade out$/) === 0 && i(/^load brindlemere$/) === 1, `enter fades out first (when the screen is not black), then loads the map (log: ${L.slice(0, 3).join(' | ')})`);
must(L[L.length - 1] === 'fade in', `enter ends with the fade in (last: ${L[L.length - 1]})`);
must(L.includes('blocks east-gate'), 'the closed blocks of the map are set from the story (story.js closedBlocks): the east gate is shut');
must(L.includes('places [{"who":"elder-maren","x":7,"y":18,"facing":"down","pose":null},{"who":"pella-thrushcombe","x":10,"y":26,"facing":"left","pose":null}]'),
  `the people are placed from the story (placesOn), each spot resolved to its cell (got ${L.find((l) => l.startsWith('places'))})`);
must(L.includes('things [{"id":"lost-coin","x":29,"y":29,"sprite":"ui:coin","solid":false}]'), `the things of the map are set (thingsOn), at their spots' cells (got ${L.find((l) => l.startsWith('things'))})`);
must(L.includes('overlay null'), 'no light on Brindlemere now: fx.overlay(null)');
must(L.includes('put rowan 43,33 down') && i(/^put rowan/) > i(/^places/) && i(/^put rowan/) < L.length - 1, 'Rowan is put on the place entered (the door rowan: 43,33 facing down), after the people, before the fade in');
must(e.state.at.map === 'brindlemere' && e.state.at.x === 43 && e.state.at.y === 33 && e.state.at.facing === 'down', `the state knows where he is (state.js setAt; got ${JSON.stringify(e.state.at)})`);
St.setFlag(e.state, 'storm-night');
L.length = 0; const r = walk.refresh();
if (r && r.then) await r;
must(L.includes('places [{"who":"pella-thrushcombe","x":10,"y":26,"facing":"left","pose":null}]'), `refresh() works out the people again: on the storm night Elder Maren is not on the map (got ${L.find((l) => l.startsWith('places'))})`);
must(L.includes('overlay ' + JSON.stringify(e.content.overlays.storm)), 'refresh() works out the light: the storm overlay (the entry of content.overlays) is given to fx.overlay');
must(L.includes('blocks east-gate') && L.some((l) => l.startsWith('things')), 'refresh() sets the blocks and things again');
must(!L.some((l) => /^(load|fade|put)/.test(l)), 'refresh() does not load, fade or move Rowan');
L.length = 0;
await walk.enter('rowan-house#door', 'brindlemere');
must(i(/^fade out$/) === 0, 'entering a second map fades out first');
must(L.includes('put rowan 7,9 up') && e.state.at.map === 'rowan-house', `entering Rowan's house by its door puts him on 7,9 facing up (log: ${L.filter((l) => l.startsWith('put')).join(' | ')})`);
must(L.includes('overlay ' + JSON.stringify(e.content.overlays['storm-indoor'])), "the house's own light on the storm night");
must(L.includes('blocks ') && L.includes('things [{"id":"old-chest","x":1,"y":5,"sprite":null,"solid":true}]'), 'a map with no gates has no closed blocks; its things are set');
} catch (e) { failed++; console.log(`FAIL step-540: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-540: systems/walk.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-540' : 'PASS step-540'); process.exit(failed ? 1 : 0);
