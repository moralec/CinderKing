// Review 100 (engine audit F9, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): fight effects without churn. systems/arena.js
// destroyed and made again the red tint over Rowan on every step of a blink (even when the tint is see-through), the bars' chip on
// every step of a hit and the panels' flash; gains.update worked every frame with nothing to show; a frame was set again unchanged.
// The fight's opening bars were made again on every frame of the intro too. Now those rectangles are made once and moved, resized or
// hidden. The real game. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r100-fight-no-churn');
const g = await openReal();
try {
  await g.ev(`__main.engine.walk.encounters(false); __main.engine.state.hero.hp = 999; return 1;`);
  const r = await g.ev(`const e = __main.engine, d = e.draw; let made = 0, frames = 0;
    const rc = d.rect; d.rect = (...a) => { made++; return rc(...a); };
    const ev = e.screen.scene.sys.game.events, tick = () => { frames++; }; ev.on('postrender', tick);
    __game.actions.startBattle('giant-rat', {});
    // the fight's intro, then A pressed now and then for 8 s: hits on both sides
    const t0 = performance.now();
    while (performance.now() - t0 < 9000) { e.input.press('a'); await new Promise((res) => setTimeout(res, 120)); }
    d.rect = rc; ev.off('postrender', tick);
    return {made, frames};`);
  T.must(r.frames > 200, `the fight ran (${r.frames} frames)`);
  T.must(r.made < r.frames / 8, `few rectangles made while it ran, not one a frame per effect (${r.made} made in ${r.frames} frames)`);
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
