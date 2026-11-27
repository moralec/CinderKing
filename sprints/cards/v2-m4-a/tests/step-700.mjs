// step 700 (main.js): node plans/v2-m4-a/tests/step-700.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-700: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-700: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const MF = await import(pathToFileURL(asset('../tests/mainfix.mjs')).href);
const Sv = await load('core/store.js'), St = await load('core/state.js');
const M = await load('main.js');
must(typeof M.newGame === 'function' && typeof M.continueGame === 'function', 'main.js must export newGame and continueGame');
must(typeof M.buildHandlers === 'function', 'keep buildHandlers');
const setup = async () => { const e = await MF.mainEngine(); e.input = F.fakeInput(); e.storage = F.fakeStorage();
  e.walk.mode = {name: 'walk', press() {}}; const ran = [];
  e.runner = {async run(steps) { e.log.push('run ' + JSON.stringify(steps)); }, running: () => false};
  e.hud.show = async (on) => { e.log.push((on ? 'hud show' : 'hud hide') + ' ' + e.input.names().join(',')); };
  e.actors.face = (who, d) => { e.log.push(`face ${who} ${d}`); }; return e; };
// New game
let e = await setup();
await M.newGame(e);
const L = e.log;
must(L[0] === 'run [{"quest":"lost-things","to":"on"}]', `newGame runs the pack's start script first, through engine.runner.run (log: ${JSON.stringify(L)})`);
must(L[1] === 'enter brindlemere#rowan from null', 'then engine.walk.enter(game.start.at, null)');
must(e.input.top() === e.walk.mode, `then the walking mode is pushed on the input (stack: ${JSON.stringify(e.input.names())})`);
must(L.includes('hud show ') && L.indexOf('hud show ') > L.indexOf('enter brindlemere#rowan from null'), `the HUD is shown (engine.hud.show(true)) after the map is entered and before the walking mode is pushed, so the game is idle only once the HUD is drawn (log: ${JSON.stringify(L)})`);
must(L.includes('face rowan down') && e.state.at.facing === 'down', 'Rowan faces game.start.facing (the state too)');
// Continue
e = await setup();
const saved = St.newState(e.content.game, e.content.srd.rules);
saved.gold = 123; saved.flags.push('morning'); saved.rng = 99; saved.at = {map: 'rowan-house', spot: null, x: 3, y: 4, facing: 'left'};
must(Sv.writeSave(saved, e.storage, '2026-11-27T10:00:00Z') === true, 'set-up: store.writeSave wrote the save');
const before = e.state;
await M.continueGame(e);
must(e.state !== before && e.state.gold === 123 && e.state.flags.includes('morning'), `continueGame reads the save (store.readSave(engine.storage, engine.content)) into engine.state (gold ${e.state.gold})`);
must(e.rng && typeof e.rng.seed === 'function' && e.rng.seed() === 99, 'the dice go on from the saved seed: engine.rng = makeRng(state.rng)');
must(e.log.some((l) => l === 'enter {"map":"rowan-house","spot":null,"x":3,"y":4,"facing":"left"} from null'), `then engine.walk.enter(the saved place state.at, null) (log: ${JSON.stringify(e.log)})`);
must(e.input.top() === e.walk.mode && e.log.includes('hud show '), 'the HUD is shown, then the walking mode pushed');
must(!e.log.some((l) => l.startsWith('run ')), 'Continue does not run the start script');
e = await setup();
must(await rejects(M.continueGame(e), /save/), 'continueGame with no save rejects saying so');
} catch (e) { failed++; console.log(`FAIL step-700: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
if (/\bPhaser\b|window\.__game|export default|localStorage/.test(src.replace(/globalThis\.localStorage/g, ''))) { failed++; console.log('FAIL step-700: main.js must not use Phaser, window.__game, a default export, or localStorage except as globalThis.localStorage given to the engine'); }
console.log(failed ? 'FAIL step-700' : 'PASS step-700'); process.exit(failed ? 1 : 0);
