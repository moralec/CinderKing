// step 332 (new file): js/maplands.js - a red outline round the lands Rowan can reach in this chapter: the areas joined to his by
// roads that are not closed (data/world.json "closed", card CK-71). In the Prologue only Brindlemere; once Chapter 1 has begun, all.
import { run } from './lib.mjs';
import { cell, CELL, RED, near, newGame, openMap, shutAll, share } from './atlas.mjs';
const red = (g, box) => share(g, box, (p) => near(p, RED, 60));
run(332, { must: ['ui.menu.pages'], also: ['ui.status.values', 'ui.title.new'] }, async (t) => {
  t.newTag('maplands', 'mapfog');
  await newGame(t);
  await openMap(t);
  let g = await t.grab();
  const [bx, by] = cell(1, 3), E = CELL;
  const sides = { north: [bx + 3, by - 1, E - 6, 2], south: [bx + 3, by + E - 1, E - 6, 2], west: [bx - 1, by + 3, 2, E - 6], east: [bx + E - 1, by + 3, 2, E - 6] };
  for (const [s, box] of Object.entries(sides)) t.must(red(g, box) > 0.6, `the Prologue: Brindlemere's ${s} edge is not outlined in red (${Math.round(red(g, box) * 100)}% red at ${box.join(',')}): its roads out are closed, so its cell is the chapter's land`);
  const [tx, ty] = cell(2, 3);
  t.must(red(g, [tx + E - 1, ty + 3, 2, E - 6]) < 0.2, 'the Prologue: Thornwood\'s east edge is outlined in red, but Thornwood cannot be reached yet');
  t.must(red(g, [43, 14, 2, 160]) < 0.2, 'the Prologue: the west edge of the whole map is outlined in red, but only Brindlemere is open');
  // Chapter 1 begins (Elder Maren gives her quest): every road is open, the outline goes round all 36 areas
  await shutAll(t);
  await t.ev('T.hookPlay("main", 0, 1)'); await shutAll(t);
  await openMap(t);
  g = await t.grab();
  const outer = { west: [43, 16, 2, 160], east: [211, 16, 2, 160], north: [48, 11, 160, 2], south: [48, 179, 160, 2] };
  for (const [s, box] of Object.entries(outer)) t.must(red(g, box) > 0.6, `Chapter 1 has begun: the ${s} edge of the whole grid is not outlined in red (${Math.round(red(g, box) * 100)}%): every road is open, so the outline goes round all 36 areas`);
  t.must(red(g, sides.east) < 0.2, 'Chapter 1 has begun: a red line is still drawn between Brindlemere and Thornwood (only the outer edge of the open lands is outlined)');
});
