// step 291 (the journal's page): js/journalpage.js - A on Quest opens the journal over the whole screen: "JOURNAL" and "B: back" at the
// top; on the chapter's quest a dark band with the chapter's label and title, then a red square and "Where I am", then the page in
// Rowan's words; on any other quest the red square and the quest's name, then its page (a quest done in the soft colour). Left and
// right change quest (they stop at the ends); B goes back to the menu; START closes everything. Every page of the data fits.
import { run } from './lib.mjs';
import { playTo, openBook, clean, placed, body, textAt, near, PAPER, INK, SOFT, RED } from './book.mjs';
run(291, { must: ['ui.menu.pages', 'ui.layout.quest'], also: ['ui.status.values', 'ui.items.list'] }, async (t) => {
  t.newTag('journalpage', 'journal');
  const W = t.json(), J = t.json('data/journal.json'), P = J.quests, zone = W.zones.find((z) => z.id === W.meta.start.zone).name;
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  const page = async (where, { main, head, label, title, text, done = false }) => {
    const lines = (await t.lines()).map((l) => l.trim());
    t.must(!lines.some((l) => /^>?\s*(Party|Gear|Items|Map|Credits|Save|Load|Close|Exit)$/.test(l)), `${where}: the Start menu's entries are still drawn over the journal (hide Menu.box while it is on)`);
    t.must(!lines.includes('START: menu') && !lines.includes(zone), `${where}: the status bar is drawn under the journal (wrap Hud.on: old() && !JournalPage.on)`);
    await placed(t, 'JOURNAL', 12, 10, where);
    const b = await textAt(t, 'B: back'); t.must(b && Math.abs(b.x + b.w - 244) <= 2 && Math.abs(b.y - 10) <= 2, `${where}: "B: back" ends at x 244 on row 10 (it is at ${b && b.x},${b && b.y})`);
    const y = main ? 88 : 58;
    if (main) { await placed(t, label, 84, 60, where); await placed(t, title, 84, 71, where);
      t.must(await t.share([200, 57, 40, 4], (q) => near(q, INK)) > 0.8, `${where}: no dark band is drawn at 12..244 x 56..82 behind "${label}" and "${title}"`); }
    else t.must(!lines.includes('Where I am') && !(await t.ev('T.texts().some(a => a.x >= 80 && a.y >= 56 && a.y <= 74 && /^(CHAPTER|PROLOGUE)/.test(a.text))')), `${where}: the chapter band is drawn on a quest that is not the chapter's`);
    await placed(t, head, 22, y, where);
    t.must(await t.share([12, y + 1, 6, 6], (q) => near(q, RED)) > 0.8, `${where}: no red square at 12..18 x ${y + 1}..${y + 7} before "${head}"`);
    const a = await body(t, text);
    t.must(a, `${where}: the page ${JSON.stringify(text)} is not drawn (lines: ${JSON.stringify(lines.slice(-10))})`);
    t.must(Math.abs(a.x - 12) <= 2 && Math.abs(a.y - (y + 12)) <= 2 && a.x + a.w <= 244, `${where}: the page is drawn at ${a.x},${a.y}, ${a.w} wide; it starts at 12,${y + 12} and wraps at 232 px`);
    const box = [a.x, a.y, Math.min(a.w, 120), 8];
    t.must(await t.share(box, (q) => near(q, done ? SOFT : INK, 30)) > 0.04 && await t.share(box, (q) => near(q, done ? INK : SOFT, 20)) < 0.02, `${where}: the page is drawn in ${done ? 'the soft colour #587058 (a quest done)' : 'ink #203020'}`);
    await clean(t, where);
  };
  const ch1 = W.quests.main[0];
  // a new game: the prologue
  await openBook(t);
  t.must(await t.ev('typeof JournalPage === "object" && JournalPage.on === true'), 'A on Quest does not open the journal (JournalPage.on is not true)');
  t.must(await t.ev('typeof MenuPage === "undefined" || !MenuPage.on'), 'A on Quest opened the menu\'s small page as well (MenuPage.on is set): wrap Menu.select and return before old() on Quest');
  t.must(!(await t.lines()).some((l) => l.trim() === 'QUESTS'), 'the menu\'s small Quest page (QUESTS) is drawn with the journal');
  await page('a new game', { main: true, head: 'Where I am', label: 'PROLOGUE', title: 'A Small Place', text: P['lost-things'][0] });
  await t.arrow('right'); await t.arrow('up');
  await page('a new game, right and up (one quest: nothing changes)', { main: true, head: 'Where I am', label: 'PROLOGUE', title: 'A Small Place', text: P['lost-things'][0] });
  await t.B(200);
  t.must(!(await t.ev('JournalPage.on')) && (await t.state()).menu && (await t.ev('T.marked()')).some((l) => /Quest/.test(l)) && !(await t.lines()).some((l) => l.trim() === 'QUESTS'), 'B on the journal: back to the Start menu\'s list with the cursor on Quest (no page under it)');
  await t.B(200);
  // the prologue done, chapter 1 two steps in, the rats begun, the shepherd done
  await playTo(t, W, 'lost-things', 5); await playTo(t, W, 'the-restless-crypt', 2); await playTo(t, W, 'cellar-rats', 1); await playTo(t, W, 'the-missing-shepherd', 3);
  await openBook(t);
  await page('chapter 1 at step 2', { main: true, head: 'Where I am', label: 'CHAPTER 1', title: ch1.name, text: P['the-restless-crypt'][2] });
  await t.arrow('right'); await page('right: the rats', { main: false, head: 'Rats in the Kettle', text: P['cellar-rats'][1] });
  await t.arrow('right'); await page('right: the shepherd, done', { main: false, head: 'The Missing Shepherd', text: P['the-missing-shepherd'][3], done: true });
  await t.arrow('right'); await page("right: Orwyn's quest, done", { main: false, head: 'Lost Things', text: P['lost-things'][5], done: true });
  await t.arrow('right'); await page('right at the last quest (it stops)', { main: false, head: 'Lost Things', text: P['lost-things'][5], done: true });
  await t.arrow('left'); await t.arrow('left'); await t.arrow('left');
  await page('left x3: back to the chapter', { main: true, head: 'Where I am', label: 'CHAPTER 1', title: ch1.name, text: P['the-restless-crypt'][2] });
  // every page of the data fits its place (the real text object, every page set in turn)
  const fit = await t.ev(`(() => { const b = JournalPage.t.body, chap = new Set(Journal.data.chapters.map(c => c.quest)), bad = [];
    for (const [id, pages] of Object.entries(Journal.data.quests)) pages.forEach((s, n) => { const y = chap.has(id) ? 100 : 70; b.setText(s).setPosition(12, y);
      const r = b.getBounds(); if (r.bottom > 187 || r.right > 245) bad.push(id + ' page ' + n + ' ends at ' + Math.round(r.right) + ',' + Math.round(r.bottom)); });
    JournalPage.draw(); return bad; })()`);
  t.must(!fit.length, `pages that run out of the journal (a chapter's page starts at row 100, another quest's at row 70; the paper ends at 188): ${fit.slice(0, 4).join('; ')}`);
  // START: everything closes
  await t.START(200);
  t.must(!(await t.ev('JournalPage.on')) && !(await t.state()).menu && !(await t.lines()).includes('JOURNAL'), 'START on the journal closes the journal and the menu');
  await t.menu('Gear'); await t.A(250);
  t.must(!(await t.lines()).includes('JOURNAL') && (await t.lines()).some((l) => l.trim() === 'GEAR'), 'A on Gear opens the Gear page, and the journal stays shut');
  await t.START(200); await t.menu('Party'); await t.A(250);
  t.must(!(await t.ev('JournalPage.on')) && !(await t.lines()).includes('JOURNAL'), 'A on Party opens the Party page, and the journal stays shut');
});
