// step 911 (systems/vista.js: the vistas): node plans/v2-vista/tests/step-911.mjs (build folder; exit 0 = pass)
// The author, 30 Nov: "a full screen image like the ones on the chapter ... to mark that an important section is starting"; "I would just
// not use text at all. Maybe an image with a ken burns effect. Like imagine the crypt from the distance, with rain and storm lights";
// on the mock-up (https://claude.ai/artifact/XpdrZmgk47tz3dME1fnCzq): "This is awesome and approved".
import fs from 'node:fs'; import path from 'node:path';
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-911: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-911: no answer in 150 s'); process.exit(1); }, 150000);
if (!fs.existsSync(path.resolve(process.cwd(), 'systems/vista.js'))) { console.log('FAIL step-911: systems/vista.js is missing'); process.exit(1); }
const data = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-vista/assets/vistas.json'), 'utf8'));
data.vistas['storm-crypt'].image = 'plans/v2-vista/assets/storm-crypt.png';
const V = data.vistas['storm-crypt'];
const g = await openReal();
const J = (x) => JSON.stringify(x);
try {
  await g.ev(`const e = __main.engine; e.content.vistas = ${J(data)}; e.walk.encounters(false);
    window.__sounds = []; const s0 = e.audio.sound.bind(e.audio); e.audio.sound = (id) => { window.__sounds.push({id, t: e.clock.now()}); return s0(id); };
    const M = await import('/systems/vista.js'); window.__V = M.createVista(e); return 1`);
  const pic = () => g.ev(`return __main.engine.draw.drawn().find((d) => d.kind === 'image' && d.id === 'vista:storm-crypt') || null`);
  const top = () => g.ev(`return __main.engine.input.top().name`);
  // 1. it plays: the picture on 'over', the mode 'vista', the HUD hidden
  await g.ev(`window.__done = false; window.__t0 = __main.engine.clock.now(); window.__V.play('storm-crypt').then(() => { window.__done = true; window.__t1 = __main.engine.clock.now(); }); return 1`);
  await g.wait(300);
  let p = await pic();
  must(p && p.layer === 'over', `the picture is drawn on 'over' (got ${J(p)})`);
  must(p && p.x <= 0 && p.x >= -3 && p.y === 0, `it starts at its "from" corner (x 0, got ${p && p.x})`);
  must(await top() === 'vista', `mode 'vista' while it shows (got ${await top()})`);
  must(!(await g.ev(`return __main.engine.text.drawn().some((t) => t.layer === 'hud')`)), 'the HUD is hidden');
  must(!(await g.ev(`return __main.engine.text.drawn().some((t) => t.layer === 'page' || t.layer === 'box')`)), 'no words on the screen');
  // 2. it pans, eased: half way through the pan it is between the two ends
  await g.wait(V.pan / 2 - 300);
  p = await pic();
  must(p && p.x < -20 && p.x > -(V.to[0] - 20), `half way it has panned part of the way (x between -20 and -${V.to[0] - 20}, got ${p && p.x})`);
  // 3. the end: the three bells at their times, the picture gone, black, back to walk
  await g.waitFor('window.__done === true', V.len + 3000);
  must(await g.ev(`return window.__done`), 'play() resolves at its end');
  const snd = await g.ev(`return window.__sounds.map((s) => ({id: s.id, at: Math.round(s.t - window.__t0)}))`);
  const bells = snd.filter((s) => s.id === 'bell');
  must(bells.length === 3 && V.sounds.every((s, i) => bells[i] && bells[i].at >= s.at - 20 && bells[i].at < s.at + 400), `three bells near ${J(V.sounds.map((s) => s.at))} ms (got ${J(bells)})`);
  const took = await g.ev(`return window.__t1 - window.__t0`);
  must(took >= V.len - 100 && took < V.len + 1500, `it lasts about ${V.len} ms (took ${took})`);
  must(!(await pic()), 'the picture is gone at the end');
  must(await g.ev(`return __main.engine.fx.isBlack()`), 'the screen is black at the end (the scene goes on from black)');
  must(await top() === 'walk', `back to walk (got ${await top()})`);
  // 4. A skips to the fade
  await g.ev(`window.__sounds = []; window.__done = false; window.__t0 = __main.engine.clock.now(); window.__V.play('storm-crypt').then(() => { window.__done = true; window.__t1 = __main.engine.clock.now(); }); return 1`);
  await g.wait(1200); await g.press('Space');
  await g.waitFor('window.__done === true', 4000);
  const skipped = await g.ev(`return window.__t1 - window.__t0`);
  must(await g.ev(`return window.__done`) && skipped < 1200 + V.fade_out + 800, `A skips it: it ends soon after (took ${skipped} ms)`);
  must((await g.ev(`return window.__sounds.filter((s) => s.id === 'bell').length`)) === 0, 'a skipped vista rings no bells it had not reached');
  // 5. an unknown id is an error
  must(await g.ev(`try { await window.__V.play('no-such-vista'); return false; } catch (e) { return /no-such-vista/.test(String(e.message)); }`), 'an unknown id throws, naming it');
} catch (x) { failed++; console.log(`FAIL step-911: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/vista.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
if (/setTimeout|setInterval|requestAnimationFrame|Phaser|document\.|export default/.test(src)) { failed++; console.log('FAIL step-911: systems/vista.js times with engine.clock and draws through engine.draw only (named exports)'); }
console.log(failed ? 'FAIL step-911' : 'PASS step-911'); process.exit(failed ? 1 : 0);
