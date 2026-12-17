// Review 4 (walk), r16: systems/actors.js with the real systems/map.js camera (D15, D16, card 527). While Rowan walks the camera
// moves; every sprite must stay on its map cell (nobody slides with the camera), Rowan included, at whole pixels.
// Run from the build folder: node test/review/r16-actors-camera.mjs
import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
import {load, harness} from './_lib.mjs';
const T = harness('r16-actors-camera');
const root = path.resolve('test/fixtures/v2-walk-a/assets/game');
const F = await import(pathToFileURL(path.resolve('test/fixtures/v2-walk-a/tests/fakes.mjs')).href);
const {makeClock} = await load('core/clock.js');
const {createMap} = await load('systems/map.js');
const {createActors} = await load('systems/actors.js');
const json = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const game = json('data/game.json'), cast = json(game.files.cast);
const config = {SCREEN: {W: 320, H: 240}, TILE: 16, WALK_MS: 180};

function makeEngine() {
  const hc = F.handClock(makeClock);
  const screen = F.fakeScreen(root), draw = F.fakeDraw();
  const e = {config, content: {game, cast, maps: {}}, clock: hc.clock, screen, draw};
  e.map = createMap(e); e.actors = createActors(e);
  return {e, hc, draw};
}
const live = (draw, key) => draw.live().filter((h) => h.key === key);

// --- Rowan walks right in the middle of Brindlemere (the camera follows, no edge near); Maren stands two cells left ---
{
  const {e, hc, draw} = makeEngine();
  await e.map.load('brindlemere');
  await e.actors.put('rowan', 30, 20, 'right');
  await e.actors.put('elder-maren', 28, 20, 'down');
  const ground = live(draw, 'map:brindlemere')[0];
  const rowan = live(draw, 'sheet:rowan-0')[0], maren = live(draw, 'sheet:elder-maren')[0];
  // a sprite's place on the map = its screen point minus the ground's screen point (the ground is drawn at minus the camera)
  const onMap = (h) => [h.x - ground.x, h.y - ground.y];
  const marenAt = [28 * 16 + 8 - cast.frame.w / 2, 20 * 16 + 16 - cast.frame.feet];
  const t0 = hc.now(), p = e.actors.step('rowan', 'right');
  let slid = 0, fractional = 0, off = 0, frames = 0;
  for (let t = 7; t <= 190; t += 7) {
    await hc.to(t0 + t); frames++;
    const m = onMap(maren);
    if (m[0] !== marenAt[0] || m[1] !== marenAt[1]) slid++;
    if (!Number.isInteger(rowan.x) || !Number.isInteger(rowan.y)) fractional++;
    // the camera centres Rowan, so his screen x stays at 160 - frame.w / 2 throughout
    if (rowan.x !== 160 - cast.frame.w / 2) off++;
  }
  await hc.run(p);
  T.must(slid === 0, `Maren stays on her cell while the camera follows Rowan (she was off her cell in ${slid} of ${frames} frames)`);
  T.must(off === 0, `Rowan stays in the middle of the screen while the camera follows him (off in ${off} of ${frames} frames)`);
  T.must(fractional === 0, `Rowan is drawn at whole pixels (${fractional} frames were not)`);
  const r = onMap(rowan);
  T.must(r[0] === 31 * 16 + 8 - 24 && r[1] === 20 * 16 + 16 - cast.frame.feet, `after the step Rowan's sprite is on cell 31,20 of the map (map point ${r})`);
  const m = onMap(maren);
  T.must(m[0] === marenAt[0] && m[1] === marenAt[1], `after Rowan's step Maren is still drawn on her own cell (map point ${m}, should be ${marenAt})`);
}

// --- a person walks while Rowan walks too (a script's move during his step): both stay true to the map ---
{
  const {e, hc, draw} = makeEngine();
  await e.map.load('brindlemere');
  await e.actors.put('rowan', 30, 22, 'right');
  await e.actors.put('elder-maren', 28, 20, 'down');
  const ground = live(draw, 'map:brindlemere')[0], maren = live(draw, 'sheet:elder-maren')[0];
  const a = e.actors.step('rowan', 'right'), b = e.actors.step('elder-maren', 'down');
  await hc.run(Promise.all([a, b]), 7);
  const at = [maren.x - ground.x, maren.y - ground.y];
  T.must(at[0] === 28 * 16 + 8 - 24 && at[1] === 21 * 16 + 16 - cast.frame.feet, `Maren's own step during Rowan's ends on her new cell 28,21 (map point ${at})`);
}

// --- things are redrawn, never doubled: two setThings close together leave one picture each ---
{
  const {e, draw} = makeEngine();
  await e.map.load('brindlemere');
  await e.actors.put('rowan', 30, 22, 'down');
  const list = [{id: 'oak-shield', x: 29, y: 29, sprite: 'ui:shield', solid: true}];
  await Promise.all([e.actors.setThings(list), e.actors.setThings(list)]);
  T.must(live(draw, 'ui:shield').length === 1, `two setThings at once leave one shield drawn (got ${live(draw, 'ui:shield').length})`);
  await e.actors.setThings([]);
  T.must(live(draw, 'ui:shield').length === 0, 'setThings([]) leaves no thing drawn');
}
T.end();
