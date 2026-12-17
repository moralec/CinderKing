// Review 93 (engine audit F2, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): rounded boxes drawn once. Phaser 3.90 builds a
// rounded shape's arcs again on every frame (fillRoundedRect, strokeRoundedRect), and the HUD panels, the talk box and the page
// panels are rounded. A rounded box is now drawn once into a texture shared by every box of its size, radius and colours, and shown
// as a picture; the texture goes with the last box using it. drawn() is unchanged. The real game. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r93-boxes-baked');
const g = await openReal();
try {
  const r = await g.ev(`const e = __main.engine, d = e.draw, scene = e.screen ? e.screen.scene : null;
    const lay = (n) => { try { return e.screen.layer(n); } catch (x) { return null; } };
    // the rounded boxes on screen now (the HUD): what kind of object draws each
    const all = [];
    for (const n of ['hud', 'page', 'talk', 'ui', 'top']) { const l = lay(n); if (l) for (const o of l.list) if (o._item && o._item.kind === 'box') all.push(o); }
    const round = all.filter((o) => o._item.radius > 0);
    // two boxes alike share one texture, which goes with the second
    const a = d.box('page', 10, 10, 40, 20, {fill: 0x223344, edge: 0xffffff, radius: 3});
    const b = d.box('page', 60, 10, 40, 20, {fill: 0x223344, edge: 0xffffff, radius: 3});
    const shown = d.drawn().filter((x) => x.kind === 'box' && x.w === 40 && x.h === 20).map((x) => [x.x, x.y]);
    const keys = () => e.screen.scene.textures.getTextureKeys().filter((k) => k.startsWith('__box:') && k.includes('40x20'));
    const both = keys().length;
    a.destroy(); const one = keys().length;
    b.destroy(); const none = keys().length;
    return {round: round.length, kinds: round.map((o) => o.type), shown, both, one, none};`);
  T.must(r.round > 0, `there are rounded boxes on the walk's screen (${r.round})`);
  T.must(r.kinds.length > 0 && r.kinds.every((k) => k === 'Image'), `each is drawn from a texture, not built every frame (${r.kinds.join(',')})`);
  T.must(JSON.stringify(r.shown) === '[[10,10],[60,10]]', `drawn() lists both boxes where they are (${JSON.stringify(r.shown)})`);
  T.must(r.both === 1 && r.one === 1 && r.none === 0, `two boxes alike share one texture, kept while one is left, gone with the last (${r.both}, ${r.one}, ${r.none})`);
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
