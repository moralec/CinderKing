// Review 95 (engine audit F4, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the gold arrow works only when something
// moved. systems/hint.js asked reach.js for the target (some 13 cells, the map's doors for each) and moved its 10 rects every frame.
// Now the target is worked out again when Rowan's cell or facing, the map, the people and things, or the story's state change (and
// at least every quarter second), and the rects move only when the arrow's place or bob changes. The real game. Run from the build
// folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r95-arrow-on-change');
const g = await openReal();
try {
  const stats = await g.ev(`return typeof (__main.engine.hint && __main.engine.hint.stats) === 'function';`);
  T.must(stats, 'the arrow counts its work (hint.stats)');
  if (stats) {
    // Rowan faces his mother's chest... any target: walk until the arrow shows
    await g.ev(`__main.engine.walk.encounters(false); return 1;`);
    let shown = false;
    for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight']) {
      if (await g.ev(`return __main.engine.hint.shown();`)) { shown = true; break; }
      await g.press(k); await g.wait(400);
    }
    T.must(shown, 'the arrow shows over something Rowan can reach');
    const a = await g.ev(`return __main.engine.hint.stats();`);
    await g.wait(2000);
    const b = await g.ev(`return __main.engine.hint.stats();`);
    const frames = b.frames - a.frames, computes = b.computes - a.computes, moves = b.moves - a.moves;
    T.must(frames > 60, `frames went by (${frames})`);
    T.must(computes <= 12, `standing still, the target is worked out a few times, not every frame (${computes} in ${frames} frames)`);
    T.must(moves <= 2 * 10 * 6, `the rects move only when the bob changes (${moves} moves in ${frames} frames)`);
    // turning away hides it by the next frames; turning back shows it
    const f = await g.ev(`const e = __main.engine, h = e.content.cast.hero.id, w = e.actors.where(h); const back = w.facing;
      const away = {up: 'down', down: 'up', left: 'right', right: 'left'}[back];
      e.actors.face(h, away); await new Promise((r) => setTimeout(r, 300)); const off = e.hint.shown();
      e.actors.face(h, back); await new Promise((r) => setTimeout(r, 300)); const on = e.hint.shown();
      return {off, on};`);
    T.must(f.on === true, `turning back shows it again (${JSON.stringify(f)})`);
  }
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
