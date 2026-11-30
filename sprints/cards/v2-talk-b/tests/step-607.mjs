// step 607 (hook.js): node plans/v2-talk-b/tests/step-607.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-607: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-607: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-b/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const St = await load('core/state.js');
globalThis.window = {};
const Hk = await load('hook.js');
const game = json('data/game.json');
let open = false, refreshed = 0;
const top = {name: 'walk', busy: () => false, press() {}};
const engine = {ready: true, screen: {w: 320, h: 240, scale: 2}, text: {drawn: () => [{text: 'Hi', rows: ['Hi'], x: 1, y: 2, w: 16, h: 8, layer: 'box'}]}, draw: {drawn: () => []},
  fx: {fading: () => false}, input: {top: () => top}, content: {game}, state: St.newState(game, {}),
  talk: {open: () => open}, walk: {refresh: async () => { refreshed++; }},
  map: {solid: (x, y) => x === 0}, actors: {at: (x, y) => (x === 5 && y === 5 ? {kind: 'person', id: 'pella', solid: true} : x === 6 && y === 6 ? {kind: 'person', id: 'rowan', solid: true} : x === 7 && y === 7 ? {kind: 'thing', id: 'rug', solid: false} : null)}};
St.setAt(engine.state, 'brindlemere', 43, 33, 'down');
Hk.installHook(engine);
const G = window.__game;
must(G && G.ready === true && G.mode === 'walk' && G.idle === true && typeof G.drawn === 'function' && G.screen.scale === 2, 'the part 1 members are kept (ready, idle, mode, screen, drawn)');
must(same(G.player, {x: 43, y: 33, map: 'brindlemere', facing: 'down'}), `player is {x, y, map, facing} from the state's at (got ${JSON.stringify(G.player)})`);
St.setAt(engine.state, 'rowan-house', 7, 9, 'up');
must(same(G.player, {x: 7, y: 9, map: 'rowan-house', facing: 'up'}), 'player is read each time (a getter)');
G.player.x = 99;
must(engine.state.at.x === 7, 'changing what player gave changes nothing in the game (a new object each time)');
must(G.dialogueOpen === false, 'dialogueOpen is engine.talk.open()');
open = true;
must(G.dialogueOpen === true, 'dialogueOpen follows the box');
St.setFlag(engine.state, 'storm-night');
must(same(G.flags, ['storm-night']), `flags: the set flags (got ${JSON.stringify(G.flags)})`);
G.flags.push('cheat');
must(same(engine.state.flags, ['storm-night']), 'flags is a copy');
St.moveQuest(engine.state, 'lost-things', 'on');
must(same(G.quests, {'lost-things': {stage: 0, done: false}}), `quests: each quest's stage and done (got ${JSON.stringify(G.quests)})`);
G.quests['lost-things'].stage = 9;
must(engine.state.quests['lost-things'].stage === 0, 'quests is a copy');
must(same(G.start, game.start) && G.start !== game.start, 'start: a copy of the manifest\'s start');
// the set-ups for tests
must(G.actions && typeof G.actions.setFlag === 'function' && typeof G.actions.setQuest === 'function', 'actions has setFlag and setQuest');
let r = G.actions.setFlag('morning');
must(r && typeof r.then === 'function', 'a set-up returns a promise');
await r;
must(engine.state.flags.includes('morning') && refreshed === 1, 'setFlag sets the flag (once) and the walk refreshes the map (places, things, light)');
await G.actions.setFlag('morning');
must(engine.state.flags.filter((f) => f === 'morning').length === 1, 'setting a flag twice keeps one');
await G.actions.setQuest('lost-things', 3);
must(same(engine.state.quests['lost-things'], {stage: 3, done: false}) && refreshed === 3, `setQuest(id, n) puts the quest on at stage n (got ${JSON.stringify(engine.state.quests['lost-things'])})`);
await G.actions.setQuest('lost-things', 'done');
must(same(engine.state.quests['lost-things'], {stage: 3, done: true}), `setQuest(id, 'done') marks it done, keeping its stage (got ${JSON.stringify(engine.state.quests['lost-things'])})`);
await G.actions.setQuest('lost-things', 'off');
must(!('lost-things' in engine.state.quests), "setQuest(id, 'off') takes it off");
let threw = null; try { await G.actions.setQuest('lost-things', 'sideways'); } catch (e) { threw = e; }
must(threw && /sideways/.test(threw.message), 'any other stage throws naming it');
// the state object is read each time (a load replaces it)
engine.state = St.newState(game, {});
must(same(G.flags, []) && G.player.map === 'brindlemere' && G.player.x === null, 'after the state is replaced the hook reads the new one');
must(typeof window.__game.blocked === 'function', 'blocked(x, y) is a function on the hook');
if (typeof window.__game.blocked === 'function') {
  const b = window.__game.blocked;
  must(b(0, 3) === true && b(2, 3) === false, 'blocked: a solid cell of the map is blocked, an open one is not');
  must(b(5, 5) === true, 'blocked: a person standing on the cell blocks it');
  must(b(6, 6) === false && b(7, 7) === false, 'blocked: Rowan himself and a thing that is not solid do not block');
}
} catch (e) { failed++; console.log(`FAIL step-607: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'hook.js'), 'utf8');
if (/\bPhaser\b|export default|^\s*import\b/m.test(src)) { failed++; console.log('FAIL step-607: hook.js imports nothing and uses no Phaser or default export'); }
console.log(failed ? 'FAIL step-607' : 'PASS step-607'); process.exit(failed ? 1 : 0);
