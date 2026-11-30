// step 604 (gfx/fx.js): node plans/v2-talk-b/tests/step-604.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-604: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-604: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-b/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const {makeClock} = await load('core/clock.js');
const X = await load('gfx/fx.js');
const overlays = json('data/overlays.json');
const draw = F.fakeDraw(), hc = F.handClock(makeClock), screen = {w: 320, h: 240, scale: 1};
const fx = X.createFx(screen, draw, hc.clock);
must(typeof fx.overlay === 'function' && typeof fx.fade === 'function' && typeof fx.isBlack === 'function', 'createFx returns overlay() (and keeps fade, isBlack, fading)');
const light = () => draw.live().filter((h) => h.layer === 'light');
must(light().length === 0, 'no overlay at first: nothing on the light layer');
const r = fx.overlay(overlays.storm);
must(r === undefined, 'overlay(def) returns nothing');
let l = light();
must(l.length === 1 && l[0].kind === 'rect' && same([l[0].x, l[0].y, l[0].w, l[0].h], [0, 0, 320, 240]), `a tint is one rect over the whole screen (screen.w x screen.h) on the light layer (got ${JSON.stringify(l.map((h) => [h.kind, h.x, h.y, h.w, h.h]))})`);
must(l[0] && l[0].colour === 0x28324a && l[0].al === 0.45, `in the def's tint as a number, at its alpha (got ${l[0] && l[0].colour}, ${l[0] && l[0].al})`);
fx.overlay(overlays.night);
l = light();
must(l.length === 1 && l[0].colour === 0x101a40 && l[0].al === 0.6, `a new overlay replaces the old one: one rect, the new tint (got ${JSON.stringify(l.map((h) => [h.colour, h.al]))})`);
fx.overlay(null);
must(light().length === 0, 'overlay(null) takes it away');
fx.overlay(null);
must(light().length === 0, 'overlay(null) with none on is fine');
fx.overlay({rain: {drops: 60, angle: 20}});
must(light().length === 0, 'a def with no tint draws no tint (rain and flash come in part 3)');
fx.overlay({tint: '#ffffff'});
must(light().length === 1 && light()[0].al === 1, 'a tint with no alpha is drawn at alpha 1');
fx.overlay(null);
// fades still work, and the fade rect is not touched by overlay
let done = false; fx.fade('out', 100).then(() => { done = true; }); await hc.advance(150);
must(done && fx.isBlack() === true, 'fade (part 1) still works');
fx.overlay(overlays.storm);
must(draw.live().some((h) => h.layer === 'fade'), "overlay leaves the fade's own rect alone");
// in the browser: the tint blends over the map layers and stays under the HUD and the box
let st = null;
try {
  st = await B.openStage();
  await st.ev(`const e = __stage.engine; e.fx = (await __stage.use('gfx/fx.js')).createFx(e.screen, e.draw, e.clock);
    e.draw.rect('ground', 0, 0, 320, 240, 0xffffff); e.draw.rect('hud', 0, 0, 40, 40, 0xffffff); e.draw.rect('box', 280, 200, 40, 40, 0xffffff);
    e.fx.overlay(e.content.overlays.storm); return true;`);
  await st.wait(200);
  const shot = await st.shot(), a = 0.45, want = [0x28, 0x32, 0x4a].map((c) => Math.round(255 * (1 - a) + c * a));
  must(B.near(shot.at(160, 120), want, 10), `over the ground the storm tint blends: ${JSON.stringify(shot.at(160, 120).slice(0, 3))} near ${JSON.stringify(want)}`);
  must(B.near(shot.at(10, 10), [255, 255, 255], 6) && B.near(shot.at(300, 220), [255, 255, 255], 6), `the HUD and the box layers are drawn above the light: still white (${JSON.stringify(shot.at(10, 10).slice(0, 3))}, ${JSON.stringify(shot.at(300, 220).slice(0, 3))})`);
  await st.ev(`__stage.engine.fx.overlay(null); return true;`); await st.wait(150);
  const s2 = await st.shot();
  must(B.near(s2.at(160, 120), [255, 255, 255], 6), `overlay(null) clears it (${JSON.stringify(s2.at(160, 120).slice(0, 3))})`);
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (e) { must(false, 'browser: ' + (e && e.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-604: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'gfx/fx.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-604: gfx/fx.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-604' : 'PASS step-604'); process.exit(failed ? 1 : 0);
