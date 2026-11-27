// Review 3: gfx/fx.js. isBlack() turns false when the next fade starts (step 488); a fade time that could never end (negative, NaN,
// a word) throws naming it instead of leaving a promise that never resolves; a 0 ms fade ends at once. Run: node test/review/r10-fx.mjs
import {harness} from './_lib.mjs'; import {withBrowser, fixture, D} from './_browser.mjs';
const T = harness('review-r10-fx');
await withBrowser(T, async (ctx) => {
  const f = await fixture(ctx, 'use=draw,fx', {width: 640, height: 480});
  T.must(f.ok, `boot (${f.error})`); if (!f.ok) return;
  const ev = (js) => D.evaluate(f.page, `(async () => { const F = __t.fx; ${js} })()`);
  const during = await ev(`await F.fade('out', 50); const was = F.isBlack(); const p = F.fade('in', 200); const now = F.isBlack(); await p; return [was, now, F.isBlack()];`);
  T.must(JSON.stringify(during) === '[true,false,false]', `isBlack(): true after the fade out, false as soon as the fade in starts (got ${JSON.stringify(during)})`);
  for (const bad of ['-5', 'NaN', '"300"', 'Infinity']) {
    const r = await ev(`try { const p = F.fade('out', ${bad}); return await Promise.race([p.then(() => 'resolved, no error'), new Promise(r => setTimeout(() => r('no error and never resolves'), 700))]); } catch (e) { return 'threw: ' + e.message; }`);
    T.must(/^threw: unknown fade time/.test(r), `fade('out', ${bad}) throws naming the time (got ${r})`);
  }
  const z = await ev(`return await Promise.race([F.fade('out', 0).then(() => F.isBlack()), new Promise(r => setTimeout(() => r('hung'), 700))]);`);
  T.must(z === true, `fade('out', 0) ends at once, black (got ${z})`);
  T.must(f.page.errors.length === 0, `no page errors (${f.page.errors.slice(0, 2).join(' | ')})`);
});
T.end();
