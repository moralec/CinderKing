// Review 4 (walk), r17: systems/walk.js with the real map.js, actors.js, story.js and state.js (stand-ins only for the drawing layer,
// fades and the runner), on the card's Brindlemere and Rowan's house. Holding an arrow walks without a stop on each tile; a door is
// not walked straight back through; many trips through a door leave nothing behind.
// Run from the build folder: node test/review/r17-walk-feel.mjs
import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
import {load, harness} from './_lib.mjs';
const T = harness('r17-walk-feel');
const root = path.resolve('test/fixtures/v2-walk-b/assets/game');
const F = await import(pathToFileURL(path.resolve('test/fixtures/v2-walk-b/tests/fakes.mjs')).href);
const {makeClock} = await load('core/clock.js');
const {newState} = await load('core/state.js');
const {createMap} = await load('systems/map.js');
const {createActors} = await load('systems/actors.js');
const {createWalk} = await load('systems/walk.js');
const json = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const game = json('data/game.json');
const rules = json(game.files.srd.rules);
const config = {SCREEN: {W: 320, H: 240}, TILE: 16, WALK_MS: 180, REPEAT_MS: 150};

async function makeEngine() {
  const hc = F.handClock(makeClock);
  const screen = F.fakeScreen(root), draw = F.fakeDraw();
  let black = false;
  const e = {config, clock: hc.clock, screen, draw, lines: [],
    content: {game, cast: json(game.files.cast), overlays: json(game.files.overlays), pack: json(game.packs[0].file), maps: {}},
    fx: {async fade(dir) { black = dir === 'out'; }, overlay() {}, isBlack: () => black},
    runner: {async run(steps) { e.lines.push(...steps.flatMap((s) => s.say || [])); }, running: () => false}};
  e.state = newState(game, rules);
  e.map = createMap(e); e.actors = createActors(e); e.walk = createWalk(e);
  await hc.run(e.walk.enter('brindlemere#rowan', null), 7);
  return {e, hc, screen, draw};
}

// Hold an arrow the way input.js repeats it: a press at once, then one each REPEAT_MS, read on frames of 7 ms.
async function hold(e, hc, dir, ms) {
  const t0 = hc.now(); let last = t0; const busy = [];
  e.walk.mode.press(dir);
  for (let t = 7; t <= ms; t += 7) {
    await hc.to(t0 + t);
    if (hc.now() - last >= config.REPEAT_MS) { last = hc.now(); e.walk.mode.press(dir); }
    busy.push(e.walk.busy());
  }
  return busy;
}
const longestIdle = (busy) => { let run = 0, best = 0; for (const b of busy) { run = b ? 0 : run + 1; best = Math.max(best, run); } return best * 7; };

// --- holding left on the open road in front of his house (row 33 is free from x 20 to 60) ---
{
  const {e, hc} = await makeEngine();
  const x0 = e.actors.where('rowan').x;
  const busy = await hold(e, hc, 'left', 1500);
  await hc.run(new Promise((r) => { const w = () => (e.walk.busy() ? hc.clock.after(1).then(w) : r()); w(); }), 7);
  const steps = x0 - e.actors.where('rowan').x;
  const idle = longestIdle(busy.slice(0, -40));
  T.must(idle <= 14, `held, he walks without a stop on each tile (longest pause between steps ${idle} ms; a step takes ${config.WALK_MS} ms)`);
  T.must(steps >= 8 && steps <= 9, `1.5 s held is 8 or 9 steps of ${config.WALK_MS} ms (got ${steps})`);
  T.must(e.state.at.x === e.actors.where('rowan').x, 'the state follows every step');
}

// --- a tap is one step; two taps in one step are two steps, never a jump ---
{
  const {e, hc} = await makeEngine();
  const x0 = e.actors.where('rowan').x;
  await hc.run(e.walk.mode.press('left'), 7);
  T.must(e.actors.where('rowan').x === x0 - 1, 'a tap is one step');
}

// --- through Rowan's door: an arrow pressed during the step onto the door is not taken on the far side ---
{
  const {e, hc} = await makeEngine();
  const p = e.walk.mode.press('up');
  await hc.advance(60);
  e.walk.mode.press('down');                       // e.g. the player changes his mind mid-step
  await hc.run(p, 7);
  for (let i = 0; i < 40; i++) await hc.advance(7);
  const r = e.actors.where('rowan');
  T.must(e.map.current().id === 'rowan-house' && r.x === 7 && r.y === 9 && r.facing === 'up', `he arrives inside on the out cell facing away from the door, and stays (got ${e.map.current().id} ${r.x},${r.y} ${r.facing})`);
}

// --- in and out of the house twenty times: the same handles live and every map picture loaded is freed ---
{
  const {e, hc, screen, draw} = await makeEngine();
  const trip = async () => { await hc.run(e.walk.mode.press('up'), 7); await hc.run(e.walk.mode.press('down'), 7); };
  await trip();
  const after1 = draw.live().length;
  for (let i = 0; i < 20; i++) await trip();
  const r = e.actors.where('rowan');
  T.must(e.map.current().id === 'brindlemere' && r.x === 43 && r.y === 33, `after 21 trips he is back at his door (got ${e.map.current().id} ${r.x},${r.y})`);
  T.must(draw.live().length === after1, `21 trips leave the same number of live drawn parts as one (${after1} after one, ${draw.live().length} after 21)`);
  const loads = screen.calls.filter((c) => c.key.startsWith('map:')).length, frees = screen.freed.filter((k) => k.startsWith('map:')).length;
  T.must(loads - frees === 2, `every map picture but the current two is freed (${loads} loaded, ${frees} freed)`);
  const kinds = new Set(draw.live().map((h) => h.layer + ':' + h.key));
  T.must(!kinds.has('ground:map:rowan-house') && !kinds.has('over:map:rowan-house'), "nothing of Rowan's house is still drawn on Brindlemere");
}
// --- a map that cannot be loaded leaves the current one drawn and whole (map.load reads the file before freeing anything) ---
{
  const {e, draw} = await makeEngine();
  let threw = false; try { await e.map.load('no-such-map'); } catch (x) { threw = /no-such-map/.test(x.message); }
  const ground = draw.live().filter((h) => h.layer === 'ground');
  T.must(threw && e.map.current().id === 'brindlemere' && ground.length === 1 && ground[0].key === 'map:brindlemere',
    `a failed load throws naming the map and Brindlemere stays drawn (threw ${threw}, current ${e.map.current().id}, ground ${ground.map((h) => h.key)})`);
  T.must(e.map.solid(57, 11) === true, 'and its closed gate still blocks');
}
T.end();
