// Review 3: input.js. A held arrow stops when the window loses focus (no keyup ever comes after alt-tab, and the arrow repeated for
// ever); a pad without the standard layout is named once in the log; poll() in a place with no navigator at all (older Node) does not
// throw. Run: node test/review/r12-input.mjs
import {harness, load} from './_lib.mjs'; import {withBrowser, fixture, D} from './_browser.mjs';
import * as C from '../../config.js';
const T = harness('review-r12-input');
// Node, no navigator at all
{
  const I = await load('input.js'); const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  delete globalThis.navigator;
  const inp = I.createInput(C); const got = []; inp.push({name: 'n', press: a => got.push(a)});
  let err = null; try { inp.poll(); inp.poll(); } catch (e) { err = e.message; }
  if (saved) Object.defineProperty(globalThis, 'navigator', saved);
  T.must(err === null && got.length === 0, `poll() with no navigator does nothing and does not throw (got ${err})`);
}
await withBrowser(T, async (ctx) => {
  const f = await fixture(ctx, 'use=input', {width: 640, height: 480});
  T.must(f.ok, `boot (${f.error})`); if (!f.ok) return;
  const p = f.page, ev = (js) => D.evaluate(p, `(async () => { const I = __t.input; ${js} })()`);
  const got = () => ev(`const g = __t.got.slice(); __t.got.length = 0; return g`);
  await ev(`__t.got = []; I.push({name: 'rec', press: a => __t.got.push(a)})`);
  await D.keyDown(p, 'ArrowRight'); await D.wait(200);
  await ev(`window.dispatchEvent(new Event('blur'))`); await got(); await D.wait(500);
  const after = await got(); await D.keyUp(p, 'ArrowRight'); await D.wait(50); await got();
  T.must(after.length === 0, `after the window loses focus a held arrow stops repeating (got ${JSON.stringify(after)})`);
  await D.press(p, 'ArrowUp', 40); await D.wait(80);
  T.must(JSON.stringify(await got()) === '["up"]', 'keys still work after the blur');
  // a pad that is not 'standard': one warning naming it, then it is read like any other
  await ev(`__t.warns = []; const w0 = console.warn; console.warn = (...a) => { __t.warns.push(a.join(' ')); w0.apply(console, a); };
    __t.pad = {id: 'Odd Pad (Vendor: 1234)', index: 0, connected: true, mapping: '', axes: [0, 0], buttons: Array.from({length: 17}, () => ({pressed: false, value: 0}))};
    Object.defineProperty(navigator, 'getGamepads', {configurable: true, value: () => [__t.pad]});`);
  await D.wait(200);
  const warns = await ev(`return __t.warns.slice()`);
  T.must(warns.length === 1 && /Odd Pad/.test(warns[0]), `a pad with no standard mapping is named once in the log (got ${JSON.stringify(warns)})`);
  await ev(`__t.pad.buttons[0] = {pressed: true, value: 1}`); await D.wait(80); await ev(`__t.pad.buttons[0] = {pressed: false, value: 0}`); await D.wait(80);
  T.must(JSON.stringify(await got()) === '["a"]', 'and it is still read');
  T.must(p.errors.length === 0, `no page errors (${p.errors.slice(0, 2).join(' | ')})`);
});
T.end();
