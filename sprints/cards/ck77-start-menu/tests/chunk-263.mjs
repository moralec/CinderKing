// step 263 (a page on A): js/menupage.js - the cursor in the list shows no page (step 262), so A on Party, Quest or Map opens that
// entry's page over the screen (the panel 4,4 248x136: the character sheet with the hero's face, the quest journal, the map of the
// zones); the list and its bottom box are not drawn under it, the arrows change nothing, B goes back to the list with the cursor on
// the same entry, START closes the menu. Gear and Items keep their own pages; Exit still closes.
import { run } from './lib.mjs';
const near = (a, b, d = 30) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < d;
const CREAM = [0xf8, 0xf8, 0xe8];
run(263, { must: ['ui.menu.pages', 'ui.items.list', 'ui.layout.quest'], also: ['ui.status.values', 'ui.items.hint', 'ui.title.new'] }, async (t) => {
  t.newTag('menupage', 'menulook');
  await t.play();
  const page = { Party: [/^Rowan$/, /^STR \d+/, /^AC \d+/], Quest: [/^QUESTS$/], Map: [/^MAP$/, /\d+ of \d+ seen$/] };
  for (const [o, want] of Object.entries(page)) {
    await t.menu(o); await t.A(250);
    const tx = await t.texts(), ls = await t.lines(), where = `A on ${o}`;
    t.must((await t.state()).menu && !(await t.state()).dialogue, `${where}: the menu stays open and no dialogue opens`);
    const miss = want.filter((re) => !ls.some((l) => re.test(l.trim())));
    t.must(!miss.length, `${where}: its page is not drawn (no line like ${miss.map(String).join(', ')}; it shows ${JSON.stringify(ls.slice(0, 8))}): MenuPage.text shows Menu.text()`);
    t.must(!ls.some((l) => /^\s*>?\s*(Party|Gear|Items|Quest|Map|Save|Exit)$/.test(l)), `${where}: the list is still drawn over or under the page (${JSON.stringify(ls.filter((l) => /^\s*>?\s*(Party|Gear|Items|Quest|Map|Save|Exit)$/.test(l)))}): Menu.box hidden while a page is up`);
    t.must(!ls.some((l) => /^Your |^A map of |^Make camp|^Close your pack/.test(l)), `${where}: the bottom box's line is still drawn under the page`);
    t.must(tx.filter((x) => x.scene === 'UI' && x.y < 140).every((x) => x.x >= 8 && x.x + x.w <= 248 && x.y >= 8 && x.y + x.h <= 138), `${where}: the page's text runs outside its panel 4,4 248x136`);
    t.must(await t.share([8, 8, 240, 128], (q) => near(q, CREAM)) > 0.5, `${where}: no cream page is drawn over the map (panel 4,4 248x136)`);
    const r = await t.ev('({ over: T.overlaps(), off: T.offscreen(), spill: T.spills() })');
    t.must(!r.over.length && !r.off.length && !r.spill.length, `${where}: ${[...r.over, ...r.off, ...r.spill].slice(0, 3).join(' | ')}`);
    if (o === 'Party') t.must((await t.ev('T.sprites()')).some((s) => s.scene === 'UI' && s.key === 'dun' && s.w >= 24 && s.x > 150 && s.y < 60), 'A on Party: the hero\'s face is drawn at the top right of the page (sprite dun 88 at 220,28, scale 2)');
    if (o === 'Map') t.must(await t.share([16, 30, 136, 70], (q) => near(q, [0x20, 0x30, 0x20], 10)) > 0.3, 'A on Map: the zone grid is drawn on the page (Menu.grid visible while the Map page is up)');
    const before = ls.join('\n');
    await t.arrow('down', 200); await t.arrow('up', 200);
    t.must((await t.lines()).join('\n') === before, `${where}: the arrows change the page (they must do nothing while it is up)`);
    await t.B(250);
    t.must((await t.state()).menu && (await t.ev('T.marked()'))[0] === o, `${where}, then B: back to the list with the cursor on ${o} (cursor on ${JSON.stringify(await t.ev('T.marked()'))}, menu ${(await t.state()).menu})`);
    t.must(!(await t.lines()).some((l) => want.some((re) => re.test(l.trim())) && !/^\s*>?\s*(Party|Gear|Items|Quest|Map|Save|Exit)$/.test(l)), `${where}, then B: the page is still drawn beside the list`);
    if (o === 'Map') t.must(await t.share([16, 30, 136, 70], (q) => near(q, [0x20, 0x30, 0x20], 10)) < 0.3, 'B from the Map page: the zone grid is still drawn over the map');
  }
  // START on a page closes the menu; the next START opens the list, not the page
  await t.menu('Party'); await t.A(250); await t.START(250);
  t.must(!(await t.state()).menu && !(await t.lines()).some((l) => /^STR \d+/.test(l)), 'START on the Party page closes the menu and the page');
  await t.START(250);
  t.must((await t.state()).menu && (await t.ev('T.marked()'))[0] === 'Party' && !(await t.lines()).some((l) => /^STR \d+/.test(l)), 'START again opens the list (cursor on Party), not the page');
  // Gear and Items keep their own pages; Exit still closes
  await t.ev('(() => { window.__game.actions.addItem("dagger"); return 1; })()');   // a new hero carries nothing: the list needs a row
  await t.menu('Items'); await t.A(250);
  t.must((await t.ev('T.marked()')).length > 0 && !(await t.lines()).some((l) => /^STR \d+|^QUESTS$|^MAP$/.test(l)), 'A on Items opens the Items list, not a MenuPage');
  await t.B(250); await t.menu('Exit'); await t.A(250);
  t.must(!(await t.state()).menu && !(await t.state()).dialogue, 'A on Exit closes the menu');
});
