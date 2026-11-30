// step 336 (new file): js/maptab.js - the name of the area under the cursor in a tab at the top left (a cream panel, the game's ink)
import { run } from './lib.mjs';
import { CREAM, near, newGame, openMap, share } from './atlas.mjs';
run(336, { must: ['ui.menu.pages'], also: ['ui.status.values', 'ui.title.new'] }, async (t) => {
  t.newTag('maptab', 'mapcursor');
  await newGame(t);
  const W = t.json(), zoneAt = (x, y) => W.zones.find((z) => z.x === x && z.y === y);
  await openMap(t);
  const check = async (x, y, where) => {
    const name = zoneAt(x, y).name, tx = await t.texts(), tab = tx.find((a) => a.text === name);
    t.must(tab, `${where}: the tab at the top does not read "${name}" (the area under the cursor, ${x},${y}); texts drawn: ${JSON.stringify(tx.map((a) => a.text.slice(0, 30)))}`);
    t.must(tab.x >= 6 && tab.x <= 12 && tab.y >= 0 && tab.y <= 4 && tab.y + tab.h <= 12, `${where}: the name "${name}" must be in the tab at the top left (text at 8, 2); it is drawn at ${tab.x},${tab.y} size ${tab.w}x${tab.h}`);
    const others = tx.filter((a) => a !== tab && a.y < 12);
    t.must(!others.length, `${where}: other words are drawn in the tab's row: ${JSON.stringify(others.map((a) => a.text.slice(0, 30)))}`);
    const g = await t.grab(), cream = share(g, [tab.x - 2, 1, tab.w + 4, 10], (p) => near(p, CREAM, 40));
    t.must(cream > 0.35, `${where}: the name "${name}" has no cream tab behind it (panel 4, 0, the name's width + 8, 12): ${Math.round(cream * 100)}% cream`);
    const r = await t.ev('({ over: T.overlaps(), off: T.offscreen() })');
    t.must(!r.over.length && !r.off.length, `${where}: ${[...r.over, ...r.off].slice(0, 3).join(' | ')}`);
  };
  await check(1, 3, 'A on Map (Rowan in Brindlemere)');
  // every cell, row by row (a snake), the tab follows the cursor
  let x = 1, y = 3;
  const go = async (d) => { await t.arrow(d, 210); const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d]; x = Math.max(0, Math.min(5, x + dx)); y = Math.max(0, Math.min(5, y + dy)); await check(x, y, `the cursor moved ${d} to ${x},${y}`); };
  for (let i = 0; i < 3; i++) await go('up');
  await go('left');
  for (let row = 0; row < 6; row++) { for (let i = 0; i < 5; i++) await go(row % 2 ? 'left' : 'right'); if (row < 5) await go('down'); }
  await t.B(300);
  t.must(!(await t.lines()).some((l) => W.zones.some((z) => z.name === l.trim())), 'B on the map: the tab with the area\'s name is still drawn over the list');
});
