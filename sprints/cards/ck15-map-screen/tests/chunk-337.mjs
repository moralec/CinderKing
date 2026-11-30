// step 337 (new file): js/mapblurb.js - the area's one line (zones[].blurb of data/world.json) in a box at the bottom, wrapped inside
// it; when the cursor is on the two bottom rows the box is drawn at the top (under the tab), so the cursor's cell is never covered.
import { run } from './lib.mjs';
import { cell, CREAM, YELLOW, near, newGame, openMap, share, cursorCells } from './atlas.mjs';
const flat = (s) => s.replace(/\s+/g, ' ').trim();
run(337, { must: ['ui.menu.pages'], also: ['ui.status.values', 'ui.title.new'] }, async (t) => {
  t.newTag('mapblurb', 'maptab');
  await newGame(t);
  const W = t.json(), zoneAt = (x, y) => W.zones.find((z) => z.x === x && z.y === y);
  await openMap(t);
  const check = async (x, y, where) => {
    const z = zoneAt(x, y), tx = await t.texts(), box = tx.find((a) => flat(a.rows.join(' ')) === flat(z.blurb));
    t.must(box, `${where}: the box does not read ${z.name}'s line "${z.blurb}" (data/world.json zones[].blurb); texts drawn: ${JSON.stringify(tx.map((a) => a.text.slice(0, 40)))}`);
    const top = y >= 4, y0 = top ? 16 : 148;
    t.must(box.x >= 8 && box.x + box.w <= 248 && box.y >= y0 + 2 && box.y + box.h <= y0 + 42, `${where}: ${z.name}'s line must be inside the box ${top ? 'at the top (4, 16, 248 x 42: the cursor is on a bottom row)' : 'at the bottom (4, 148, 248 x 42)'}, wrapped at 236 px; it is drawn at ${box.x},${box.y} size ${box.w}x${box.h}`);
    t.must(box.rows.length <= 3, `${where}: ${z.name}'s line takes ${box.rows.length} rows (wrap it at 236 px: three rows at most)`);
    const g = await t.grab(), cream = share(g, [8, y0 + 3, 240, 36], (p) => near(p, CREAM, 40) || near(p, [0x20, 0x30, 0x20], 40));
    t.must(cream > 0.9, `${where}: no cream box (panel 4, ${y0}, 248, 42) behind ${z.name}'s line: ${Math.round(cream * 100)}% of it is paper or ink`);
    const c = cursorCells(g).map((q) => q.join(','));
    t.must(c.length === 1 && c[0] === x + ',' + y, `${where}: the cursor on ${x},${y} must stay in sight (not under the box); it is seen on ${JSON.stringify(c)}`);
    const r = await t.ev('({ over: T.overlaps(), off: T.offscreen() })');
    t.must(!r.over.length && !r.off.length, `${where}: ${[...r.over, ...r.off].slice(0, 3).join(' | ')}`);
  };
  await check(1, 3, 'A on Map (Rowan in Brindlemere)');
  let x = 1, y = 3;
  const go = async (d) => { await t.arrow(d, 210); const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d]; x = Math.max(0, Math.min(5, x + dx)); y = Math.max(0, Math.min(5, y + dy)); await check(x, y, `the cursor moved ${d} to ${x},${y}`); };
  for (let i = 0; i < 3; i++) await go('up');
  await go('left');
  for (let row = 0; row < 6; row++) { for (let i = 0; i < 5; i++) await go(row % 2 ? 'left' : 'right'); if (row < 5) await go('down'); }
  await t.B(300);
  t.must(!(await t.lines()).some((l) => W.zones.some((z) => flat(z.blurb).startsWith(flat(l)) && l.trim().length > 12)), 'B on the map: the area\'s line is still drawn over the list');
  await t.START(300);
  t.must(!(await t.state()).menu, 'START closes the menu');
});
