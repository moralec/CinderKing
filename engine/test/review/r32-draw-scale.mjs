// Review 7 (battle): gfx/draw.js honours opts.scale on sprite() and image() (D33; the battle draws Rowan and the foe at 2x, as
// ref-battle.png shows). Before: the scale was ignored, so both came out at 1x and Rowan, placed for 2x, was cut off at the left.
// Also: a bad scale throws naming it; a crop of a scaled picture is listed scaled. Run: node test/review/r32-draw-scale.mjs
import {harness} from './_lib.mjs'; import {withBrowser, fixture, D, frames, grab} from './_browser.mjs';
const T = harness('review-r32-draw-scale');
await withBrowser(T, async (ctx) => {
  for (const r of ['webgl', 'canvas']) {
    const f = await fixture(ctx, 'use=draw&renderer=' + r, {width: 640, height: 480});
    T.must(f.ok, `${r}: boot (${f.error})`); if (!f.ok) continue;
    const ev = (js) => D.evaluate(f.page, `(async () => { const G = __t.draw; ${js} })()`);
    const got = await ev(`await __t.screen.loadSheet('sh', 'test/fixtures/v2-base-b/assets/pictures/test-sheet.png', 16, 16);
      const a = G.sprite('hud', 'sh', 1, 10, 10);
      const b = G.sprite('hud', 'sh', 1, 40, 10, {scale: 2});
      const c = G.sprite('hud', 'sh', 1, 80, 10, {scale: 2, crop: {x: 0, y: 0, w: 8, h: 8}});
      const list = G.drawn().filter((p) => p.id === 'sh').map((p) => [p.x, p.y, p.w, p.h]);
      const errs = []; for (const s of [0, -1, '2', NaN]) { try { G.sprite('hud', 'sh', 1, 0, 0, {scale: s}); errs.push('no error'); } catch (e) { errs.push(e.message); } }
      return {list, errs};`);
    T.must(JSON.stringify(got.list[0]) === '[10,10,16,16]', `${r}: no scale: the frame's own size (got ${JSON.stringify(got.list[0])})`);
    T.must(JSON.stringify(got.list[1]) === '[40,10,32,32]', `${r}: {scale: 2}: twice the frame's size (got ${JSON.stringify(got.list[1])})`);
    T.must(JSON.stringify(got.list[2]) === '[80,10,16,16]', `${r}: {scale: 2} cropped to 8x8 of the frame: 16x16 on the screen (got ${JSON.stringify(got.list[2])})`);
    T.must(got.errs.every((m) => /unknown scale/.test(m)), `${r}: a scale that is not a number above 0 throws naming it (got ${JSON.stringify(got.errs)})`);
    // on the screen: the 2x sprite paints pixels beyond the 1x frame's size (its right half), the 1x one does not
    await frames(f.page, 3); const g = await grab(f.page);
    const lit = (x0, y0, w, h) => { let n = 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const p = g.at(x, y); if (p[0] + p[1] + p[2] > 30) n++; } return n; };
    T.must(lit(40 + 16, 10, 16, 32) > 0, `${r}: the 2x sprite paints past x+16 (pixels lit: ${lit(56, 10, 16, 32)})`);
    T.must(lit(10 + 17, 10, 11, 16) === 0, `${r}: the 1x sprite paints nothing past x+17 (pixels lit: ${lit(27, 10, 11, 16)})`);
    T.must(f.page.errors.length === 0, `${r}: no page errors (${f.page.errors.slice(0, 2).join(' | ')})`);
  }
});
T.end();
