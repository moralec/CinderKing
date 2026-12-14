// Review 4 (walk), r19: in headless Chromium on the card's test stage (real config, screen, draw, text, input; the card's Brindlemere),
// hold the left arrow key for 1.5 s: Rowan walks without a stop on each tile, and a person standing by stays on her cell while the
// camera follows him. Run from the build folder: node test/review/r19-walk-browser.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url';
import {harness} from './_lib.mjs';
const T = harness('r19-walk-browser');
const Bw = await import(pathToFileURL(path.resolve('test/fixtures/v2-walk-b/tests/browser.mjs')).href);
const dog = setTimeout(() => { console.log('FAIL r19-walk-browser: took too long'); process.exit(1); }, 60000);
let st = null;
try {
  st = await Bw.openStage();
  await st.ev(`const e = __stage.engine; e.map = (await __stage.use('systems/map.js')).createMap(e); e.actors = (await __stage.use('systems/actors.js')).createActors(e);
    e.walk = (await __stage.use('systems/walk.js')).createWalk(e); await e.walk.enter('brindlemere#rowan', null); e.input.push(e.walk.mode);
    await e.actors.put('elder-maren', 38, 31, 'down');
    // every frame: is a step on, where is Rowan, and where is Maren's sprite on the map (sprite minus ground)
    const S = window.__probe = []; const loop = () => { const d = e.draw.drawn(), g = d.find((p) => p.id === 'map:brindlemere'), m = d.find((p) => p.id === 'sheet:elder-maren');
      S.push({t: performance.now(), busy: e.walk.busy(), x: e.actors.where('rowan').x, mx: m.x - g.x, my: m.y - g.y}); if (S.length < 400) requestAnimationFrame(loop); }; loop();
    return true;`);
  await st.D.keyDown(st.page, 'ArrowLeft'); await st.wait(1500); await st.D.keyUp(st.page, 'ArrowLeft');
  await st.waitFor('!__stage.engine.walk.busy()', 3000); await st.wait(100);
  const S = await st.ev('return window.__probe;');
  const first = S.findIndex((s) => s.busy), stop = S.findIndex((s) => s.t - S[first].t > 1400);
  let run = 0, best = 0;
  for (let i = first; i < stop; i++) { if (S[i].busy) run = 0; else { run += S[i].t - S[i - 1].t; best = Math.max(best, run); } }
  const steps = 43 - (await st.ev(`return __stage.engine.actors.where('rowan').x;`));
  T.must(best <= 40, `held, Rowan walks without a stop on each tile (longest pause ${Math.round(best)} ms while the key was down)`);
  T.must(steps >= 7 && steps <= 10, `1.5 s of a held key is 7 to 10 steps of WALK_MS (got ${steps})`);
  const mx = new Set(S.map((s) => s.mx + ',' + s.my));
  T.must(mx.size === 1 && [...mx][0] === `${38 * 16 + 8 - 24},${31 * 16 + 16 - 44}`, `Maren stays on her cell while the camera follows Rowan (map points seen: ${[...mx].slice(0, 4).join(' ')})`);
  T.must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (e) { T.must(false, 'threw: ' + (e && e.message)); }
finally { if (st) await st.close(); clearTimeout(dog); }
T.end();
