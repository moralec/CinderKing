// Review 3: gfx/text.js. An ink must colour the text under the Canvas renderer too (DESIGN 7.1's fall-back on the handheld): Phaser's
// Canvas renderer ignores bitmap-text tints, so inked text came out white. Run: node test/review/r14-text-ink.mjs
import {harness} from './_lib.mjs'; import {withBrowser, fixture, D, grab, frames} from './_browser.mjs';
const T = harness('review-r14-text-ink');
const {litBox} = await import(new URL('../../plans/v2-base-b/tests/browser.mjs', import.meta.url).href);
await withBrowser(T, async (ctx) => {
  for (const r of ['webgl', 'canvas']) {
    const f = await fixture(ctx, 'use=text&renderer=' + r, {width: 640, height: 480});
    T.must(f.ok, `${r}: boot (${f.error})`); if (!f.ok) continue;
    await D.evaluate(f.page, `(() => { __t.text.write('hud', 10, 10, 'HHHH', {ink: 0xff0000}); __t.text.write('hud', 10, 30, 'HHHH');
      const h = __t.text.write('hud', 10, 50, 'HH', {ink: '#00ff00'}); h.set('HHHH'); __t.text.write('hud', 10, 70, 'HHHH', {ink: 0xff0000}); })()`);
    await frames(f.page, 3); const g = await grab(f.page);
    const box = (test, y0, y1) => litBox(g, test, 0, y0, 80, y1);
    const red = (c) => c[0] > 200 && c[1] < 60 && c[2] < 60, green = (c) => c[1] > 200 && c[0] < 60 && c[2] < 60, white = (c) => c[0] > 200 && c[1] > 200 && c[2] > 200;
    const want = (b, what) => T.must(b && b.x0 === 10 && b.x1 === 40 && b.n > 50, `${r}: ${what} (got ${JSON.stringify(b)})`);
    want(box(red, 0, 25), 'ink 0xff0000 draws red letters');
    T.must(!box(white, 0, 25), `${r}: and no white letters there`);
    want(box(white, 25, 45), 'no ink: white letters');
    want(box(green, 45, 65), "ink '#00ff00' stays green after set()");
    want(box(red, 65, 85), 'a second text in the same ink');
    T.must(f.page.errors.length === 0, `${r}: no page errors (${f.page.errors.slice(0, 2).join(' | ')})`);
  }
});
T.end();
