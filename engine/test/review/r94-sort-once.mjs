// Review 94 (engine audit F3, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): a layer is sorted once a frame. draw.js's
// depth() sorted the whole layer on every call, and actors.repositionAll calls it for every person and thing on each frame of a
// step, animals.draw for every animal every frame. Now a depth that does not change does nothing, and a changed one marks its
// layer to be sorted once, before the frame is drawn. The real game. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r94-sort-once');
const g = await openReal();
try {
  // count Array.prototype.sort calls on layer lists while Rowan takes steps in Brindlemere (its people, things and animals)
  await g.ev(`__main.engine.walk.encounters(false); __game.actions.travel('brindlemere#well'); return 1;`);
  await g.wait(3000);
  await g.ev(`const lists = new Set(); for (const n of __main.engine.screen.layers ? [] : []) {}
    const sc = __main.engine.screen.scene; window.__sorts = 0; window.__frames = 0;
    const L = sc.children.list.filter((o) => o.type === 'Layer').map((o) => o.list);
    const orig = Array.prototype.sort;
    Array.prototype.sort = function (...a) { if (L.includes(this)) window.__sorts++; return orig.apply(this, a); };
    window.__unsort = () => { Array.prototype.sort = orig; };
    sc.sys.game.events.on('postrender', () => { window.__frames++; });
    return L.length;`);
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp']) { await g.press(k); await g.wait(250); }
  const r = await g.ev(`window.__unsort(); return {sorts: window.__sorts, frames: window.__frames};`);
  T.must(r.frames > 20, `frames were drawn (${r.frames})`);
  T.must(r.sorts <= r.frames * 2, `at most one sort a frame on the walk's two busy layers (${r.sorts} sorts in ${r.frames} frames)`);
  // a depth change still orders the layer by the next frame drawn
  const o = await g.ev(`const d = __main.engine.draw;
    const a = d.rect('page', 0, 0, 4, 4, 0xff0000), b = d.rect('page', 0, 0, 4, 4, 0x00ff00);
    a.depth(5); b.depth(1);
    await new Promise((res) => __main.engine.screen.scene.sys.game.events.once('postrender', res));
    const list = __main.engine.screen.layer('page').list.filter((x) => x._item && x._item.kind === 'rect' && x._item.w === 4);
    const order = list.map((x) => x._item.colour);
    a.destroy(); b.destroy(); return order;`);
  T.must(JSON.stringify(o) === JSON.stringify([0x00ff00, 0xff0000]), `the lower depth draws first by the next frame (${JSON.stringify(o)})`);
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
