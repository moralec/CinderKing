// Review 3: gfx/draw.js. The alpha given to rect() is applied once; a box's 1 px edge is exactly the outer ring of pixels in the
// canvas renderer too (the device's fall-back); a bad layer leaves no object behind; a bad colour or frame throws naming it; two
// drawers do not share one list. Run: node test/review/r9-draw.mjs
import {harness} from './_lib.mjs'; import {withBrowser, fixture, D, grab, frames, near, hex} from './_browser.mjs';
const T = harness('review-r9-draw');
await withBrowser(T, async (ctx) => {
  for (const r of ['webgl', 'canvas']) {
    const f = await fixture(ctx, 'use=draw&renderer=' + r, {width: 640, height: 480});
    T.must(f.ok, `${r}: boot (${f.error})`); if (!f.ok) continue;
    const ev = (js) => D.evaluate(f.page, `(async () => { const G = __t.draw; ${js} })()`);
    await ev(`G.rect('hud', 10, 10, 10, 10, 0xffffff, 0.5); window.m = G.rect('hud', 30, 10, 10, 10, 0xffffff, 0.5); m.move(30, 30);
      G.box('box', 100, 100, 40, 20, {fill: 0x0000ff, edge: 0xffff00}); G.box('box', 160, 100, 40, 20, {fill: 0x0000ff, edge: 0xffff00, alpha: 0.5});`);
    await frames(f.page, 3); const g = await grab(f.page);
    const is = (x, y, rgb, what, tol = 24) => T.must(near(g.at(x, y), rgb, tol), `${r}: ${what}: pixel ${x},${y} should be ${rgb} (got ${g.at(x, y)})`);
    is(15, 15, [128, 128, 128], 'rect(..., 0xffffff, 0.5) over black is half grey (alpha applied once, not squared)');
    is(35, 35, [128, 128, 128], 'and stays the same grey after move()');
    for (const [x, y] of [[100, 100], [120, 100], [139, 119], [100, 110], [139, 110], [120, 119]]) is(x, y, hex(0xffff00), 'box edge on the outer ring');
    for (const [x, y] of [[120, 99], [99, 110], [140, 110], [120, 120]]) is(x, y, [0, 0, 0], 'nothing outside the box');
    for (const [x, y] of [[101, 101], [120, 101], [138, 118]]) is(x, y, hex(0x0000ff), 'box fill just inside the edge');
    is(161, 110, [0, 0, 128], 'a see-through box (alpha 0.5): the fill does not overlap the edge (no yellow showing through)');
    const n0 = await ev(`return __t.screen.scene.children.list.length`);
    const e1 = await ev(`try { G.rect('roof', 0, 0, 5, 5, 0xff0000); return 'no error'; } catch (e) { return e.message; }`);
    const n1 = await ev(`return __t.screen.scene.children.list.length`);
    T.must(/roof/.test(e1) && n1 === n0, `${r}: an unknown layer throws naming it and leaves no object in the scene (${n0} -> ${n1})`);
    const e2 = await ev(`try { G.rect('hud', 0, 0, 5, 5, 'red'); return 'no error'; } catch (e) { return e.message; }`);
    T.must(/"red"/.test(e2), `${r}: a colour that is not a number throws naming it (got ${e2})`);
    const e3 = await ev(`try { G.box('hud', 0, 0, 5, 5, {edge: '#fff'}); return 'no error'; } catch (e) { return e.message; }`);
    T.must(/#fff/.test(e3), `${r}: a box edge that is not a number throws naming it (got ${e3})`);
    const e4 = await ev(`await __t.screen.loadSheet('sh', 'plans/v2-base-b/assets/pictures/test-sheet.png', 16, 16);
      const out = []; try { G.sprite('hud', 'sh', 99, 0, 0); out.push('no error'); } catch (e) { out.push(e.message); }
      const s = G.sprite('hud', 'sh', 1, 0, 0); try { s.frame(42); out.push('no error'); } catch (e) { out.push(e.message); } return out;`);
    T.must(/99/.test(e4[0]) && /sh/.test(e4[0]), `${r}: a sprite of a frame the sheet does not have throws naming it (got ${e4[0]})`);
    T.must(/42/.test(e4[1]), `${r}: frame(n) of a frame the sheet does not have throws naming it (got ${e4[1]})`);
    const two = await ev(`const {createDraw} = await import(new URL('../../../gfx/draw.js', location.href).href);
      const a = G.drawn().length, other = createDraw(__t.screen); return [a, other.drawn().length];`);
    T.must(two[0] > 0 && two[1] === 0, `${r}: a second drawer starts with an empty list (got ${JSON.stringify(two)})`);
    T.must(f.page.errors.length === 0, `${r}: no page errors (${f.page.errors.slice(0, 2).join(' | ')})`);
  }
});
T.end();
