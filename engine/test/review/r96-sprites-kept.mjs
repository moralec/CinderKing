// Review 96 (engine audit F5, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): sprites kept between refreshes. actors.js
// destroyed and made again every person's sprite and every thing's picture on each walk.refresh (after every talk, look and chest:
// some 11 sprites and up to 27 pictures in the Catacombs). Now a person whose sheet is the same keeps their sprite and a thing
// whose cell and picture are the same keeps its picture; only what changed is made. The real game. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r96-sprites-kept');
const g = await openReal();
try {
  await g.ev(`__main.engine.walk.encounters(false); __game.actions.travel('brindlemere#well'); return 1;`);
  await g.wait(3500);
  const r = await g.ev(`const e = __main.engine, d = e.draw;
    let made = 0;
    const sp = d.sprite, im = d.image;
    d.sprite = (...a) => { made++; return sp(...a); }; d.image = (...a) => { made++; return im(...a); };
    const objs = () => e.screen.layer('actors').list.slice();
    const before = objs();
    await e.walk.refresh();
    const after = objs();
    d.sprite = sp; d.image = im;
    const kept = after.filter((o) => before.includes(o)).length;
    // the hero's position and picture after the refresh: where he was
    const h = e.actors.where(e.content.cast.hero.id);
    return {made, kept, n: after.length, before: before.length, hero: [h.x, h.y]};`);
  T.must(r.n > 3, `Brindlemere has people and things on the actors layer (${r.n})`);
  T.must(r.made === 0, `a refresh with nothing changed makes no sprite or picture (${r.made} made)`);
  T.must(r.kept === r.n && r.n === r.before, `every sprite and picture is kept (${r.kept} of ${r.n}, ${r.before} before)`);
  // a thing that goes away goes, one that comes is made: hide every thing by moving to a map and back keeps working
  const w = await g.ev(`const e = __main.engine; const before = e.screen.layer('actors').list.length;
    await __game.actions.travel('rowan-house#door'); await new Promise((r) => setTimeout(r, 2500));
    const inside = e.screen.layer('actors').list.length;
    await __game.actions.travel('brindlemere#well'); await new Promise((r) => setTimeout(r, 2500));
    return {before, inside, back: e.screen.layer('actors').list.length};`);
  T.must(w.back === w.before, `leaving and coming back leaves the same number of parts (${JSON.stringify(w)})`);
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
