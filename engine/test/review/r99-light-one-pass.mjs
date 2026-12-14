// Review 99 (engine audit F8, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the light field in one pass. draw.js's
// lightfield paint cleared the field, filled it and stamped each light on its own, four framebuffer switches each time Rowan's
// lamp moved in the Catacombs. Now it fills (which covers all) and draws the lights in one call. The real game. Run from the build
// folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r99-light-one-pass');
const g = await openReal();
try {
  await g.ev(`const a = __game.actions; for (const f of ['left-for-thornwood', 'chapter-1', 'crypt-open', 'hale-lamp']) a.setFlag(f);
    a.setQuest('the-restless-crypt', 4); a.addItem('hales-lamp'); __main.engine.walk.encounters(false); a.travel('catacombs#up'); return 1;`);
  await g.wait(4000);
  for (let i = 0; i < 8; i++) { if (await g.ev(`return __game.mode === 'walk' && !__game.dialogueOpen;`)) break; await g.press('Space'); await g.wait(500); }
  await g.ev(`const P = Phaser.GameObjects.RenderTexture.prototype; window.__lc = {clear: 0, fill: 0, stamp: 0, draw: 0}; window.__lo = {};
    for (const k of Object.keys(window.__lc)) { const o = P[k]; window.__lo[k] = o; P[k] = function (...a) { if (this.blendMode === Phaser.BlendModes.MULTIPLY) window.__lc[k]++; return o.apply(this, a); }; }
    return 1;`);
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight']) { await g.press(k); await g.wait(300); }
  const c = await g.ev(`const P = Phaser.GameObjects.RenderTexture.prototype; for (const k of Object.keys(window.__lo)) P[k] = window.__lo[k]; return window.__lc;`);
  T.must(c.fill > 5, `the field was painted as Rowan walked (${JSON.stringify(c)})`);
  T.must(c.clear === 0, `no clear before the fill (${c.clear})`);
  T.must(c.stamp === 0 && c.draw <= c.fill, `the lights in one draw a paint, not a stamp each (${JSON.stringify(c)})`);
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
