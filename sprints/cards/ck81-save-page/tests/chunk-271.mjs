// step 271 (the Save page): js/savepage.js - A on Save closes the Start menu and shows, over the map, a box (4,4 152x88) with what
// will be recorded: the place, a rule under it, then ROWAN Level N / CHAPTER Prologue (or Chapter N) / QUESTS N done / PLAYED h:mm,
// labels pale at the left, values at the right; the bottom box (4,146 248x42) asks "Record your journey here?" over "A: yes     B: no",
// and the status bar is not drawn. B: nothing saved, back to the Start menu with the cursor on Save. A: saved (no dialogue), the
// bottom box says "Your journey is recorded."; then A (or B) goes back to the map.
import { run } from './lib.mjs';
const near = (a, b, d = 30) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < d;
const CREAM = [0xf8, 0xf8, 0xe8];
run(271, { must: ['ui.menu.pages', 'ui.title.continue', 'ui.status.values'], also: ['ui.title.new', 'ui.layout.quest', 'ui.items.list'] }, async (t) => {
  t.newTag('savepage', 'playtime');
  await t.play();
  const place = await t.ev('Hud.place()');
  await t.ev('(() => { G.played = 2530; localStorage.removeItem("brindlemere"); return 1; })()');
  const clean = async (where) => { const r = await t.ev('({ over: T.overlaps(), off: T.offscreen(), spill: T.spills() })');
    t.must(!r.over.length && !r.off.length && !r.spill.length, `${where}: ${[...r.over, ...r.off, ...r.spill].slice(0, 3).join(' | ')}`); };
  const page = async (where, say) => {
    const tx = (await t.texts()).filter((x) => x.scene === 'UI'), ls = await t.lines();
    const at = (s) => tx.find((x) => x.text.trim() === s);
    t.must(!(await t.state()).menu && !(await t.state()).dialogue, `${where}: the Start menu is closed and no dialogue is open (menu ${(await t.state()).menu}, dialogue ${JSON.stringify((await t.state()).page)})`);
    const top = at(place);
    t.must(top && top.x >= 8 && top.y >= 8 && top.y < 24, `${where}: the box's first row names the place, "${place}" (it shows ${JSON.stringify(ls.slice(0, 3))})`);
    const want = [['ROWAN', 'Level 1'], ['CHAPTER', 'Prologue'], ['QUESTS', '0 done'], ['PLAYED', '0:42']];
    let y = top.y;
    for (const [l, v] of want) {
      const L = at(l), V = at(v);
      t.must(L && V, `${where}: the row ${l} ... ${v} is not drawn (it shows ${JSON.stringify(ls)})`);
      t.must(L.y > y && Math.abs(L.y - V.y) <= 1 && L.x < V.x && L.x + L.w + 8 <= V.x, `${where}: ${l} and ${v} are not one row (label at the left, value at the right, under the row before): ${JSON.stringify([L.x, L.y, V.x, V.y])}`);
      t.must(V.x + V.w <= 152 && V.x + V.w >= 140 && L.x >= 8 && L.y + L.h <= 90, `${where}: the row ${l} runs outside its box 4,4 152x88 (the values end at x 148)`);
      y = L.y;
    }
    t.must(await t.share([8, 8, 144, 80], (q) => near(q, CREAM)) > 0.5, `${where}: no cream box at 4,4 152x88`);
    t.must(await t.share([12, 24, 136, 1], (q) => q[0] + q[1] + q[2] < 240) > 0.8, `${where}: no dark rule under the place (12,24 136x1)`);
    const lab = await t.grab(); let pale = 0, dark = 0;
    for (let x = 12; x < 52; x++) for (let yy = 32; yy < 40; yy++) { const q = lab.at(x, yy); if (q[0] < 200 && q[0] > 90) pale++; if (q[0] < 70) dark++; }
    t.must(pale > dark, `${where}: the labels (ROWAN ...) are drawn pale, not in the dark ink of the values (pale ${pale}, dark ${dark} pixels)`);
    const foot = tx.filter((x) => x.y >= 144).map((x) => x.text.trim());
    t.must(JSON.stringify(foot) === JSON.stringify(say), `${where}: the bottom box says ${JSON.stringify(foot)}, wanted ${JSON.stringify(say)} (and nothing of the status bar)`);
    t.must(await t.share([8, 150, 240, 34], (q) => near(q, CREAM)) > 0.6, `${where}: no cream bottom box at 4,146 248x42`);
    t.must(!ls.some((l) => /\d+\s*gp\b|START:\s*menu|^HP \d/.test(l)), `${where}: the status bar is drawn (wrap Hud.on: not while SavePage.on)`);
    t.must(!ls.some((l) => /^\s*>?\s*(Party|Gear|Items|Quest|Map|Save|Exit)$/.test(l)), `${where}: the Start menu's list is still drawn`);
    await clean(where);
  };
  // A on Save: the page and the question
  await t.menu('Save'); await t.A(250);
  await page('A on Save', ['Record your journey here?', 'A: yes     B: no']);
  for (const d of ['down', 'left']) await t.arrow(d, 150);
  t.must(!(await t.state()).menu && (await t.lines()).includes('Record your journey here?'), 'the arrows change nothing on the Save page');
  // B: nothing saved, back to the menu on Save
  await t.B(250);
  t.must(!(await t.ev('localStorage.getItem("brindlemere")')), 'B on the question saved the game: B saves nothing');
  t.must((await t.state()).menu && (await t.ev('T.marked()'))[0] === 'Save' && !(await t.lines()).includes('Record your journey here?'), `B on the question: back to the Start menu with the cursor on Save (cursor on ${JSON.stringify(await t.ev('T.marked()'))})`);
  // A, A: saved, "Your journey is recorded."
  await t.A(250); await t.A(250);
  const s = await t.ev('JSON.parse(localStorage.getItem("brindlemere"))');
  t.must(s && s.map && s.hero && s.played >= 2530 && s.played < 2560, `A on the question records the journey (Save.save(): the save in localStorage, with "played"; it holds ${JSON.stringify(s && { map: s.map, played: s.played })})`);
  await page('A on the question', ['Your journey is recorded.']);
  t.must(!(await t.state()).dialogue && (await t.state()).page !== 'Game saved.', 'no "Game saved." dialogue: the page says it in its bottom box');
  await t.A(250);
  let st = await t.state(), ls = await t.lines();
  t.must(!st.menu && !st.dialogue && st.idle && !ls.includes('Your journey is recorded.') && ls.some((l) => /\d+\s*gp\b/.test(l)), `A on "Your journey is recorded.": back on the map, its status bar drawn again (${JSON.stringify(ls.slice(0, 6))})`);
  // B also leaves the recorded page
  await t.menu('Save'); await t.A(250); await t.A(250); await t.B(250);
  st = await t.state();
  t.must(!st.menu && st.idle && !(await t.lines()).includes('Your journey is recorded.'), 'B on "Your journey is recorded." goes back to the map too');
  // the chapter follows the story
  await t.ev('(() => { G.quest.stage = DB.world.quests.main[0].steps.length; return 1; })()');
  t.must((await t.ev('SavePage.chapter()')) === 'Chapter ' + (await t.ev('DB.world.quests.main[1].chapter')), `with the first main quest done, CHAPTER says "Chapter 2" (it says ${JSON.stringify(await t.ev('SavePage.chapter()'))})`);
  await t.ev('(() => { G.quest.stage = 1; return 1; })()');
  t.must((await t.ev('SavePage.chapter()')) === 'Chapter 1', `with the first main quest begun, CHAPTER says "Chapter 1" (it says ${JSON.stringify(await t.ev('SavePage.chapter()'))})`);
});
