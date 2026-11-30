// step 290 (the journal's pages): data/journal.json (a copy) and js/journal.js - Journal.chapter() is the chapter Rowan is in (the
// prologue first, then the chapter whose quest he began last; a finished chapter hands over to the next), Journal.list() the quests
// the journal shows (the chapter's quest, the quests begun, then the quests done), Journal.text(q) the page of a quest at its step.
import fs from 'node:fs';
import path from 'node:path';
import { run, ASSETS } from './lib.mjs';
import { playTo } from './book.mjs';
run(290, { also: ['ui.menu.pages', 'data.quests'] }, async (t) => {
  t.newTag('journal', 'cover');
  const want = JSON.parse(fs.readFileSync(path.join(ASSETS, 'journal.json'), 'utf8')), got = t.json('data/journal.json');
  t.must(JSON.stringify(got) === JSON.stringify(want), 'data/journal.json is not the copy of plans/ck80b-quest-journal/assets/journal.json: cp plans/ck80b-quest-journal/assets/journal.json data/journal.json');
  const W = t.json(), P = want.quests;
  const state = () => t.ev(`(() => { const c = Journal.chapter(); return { cover: c.cover, quest: c.quest && c.quest.id, label: c.label, title: c.title, list: Journal.list().map(q => q.id), text: Object.fromEntries(Journal.list().map(q => [q.id, Journal.text(q)])) }; })()`);
  const expect = (s, where, cover, label, title, list, pages) => {
    t.must(s.cover === cover && s.label === label && s.title === title, `${where}: Journal.chapter() is ${JSON.stringify([s.cover, s.label, s.title])}; wanted ${JSON.stringify([cover, label, title])} (the label and the title of its cover in data/covers.json)`);
    t.must(s.quest === list[0], `${where}: Journal.chapter().quest is ${s.quest}; wanted ${list[0]}`);
    t.must(JSON.stringify(s.list) === JSON.stringify(list), `${where}: Journal.list() is ${JSON.stringify(s.list)}; wanted ${JSON.stringify(list)} (the chapter's quest, then the quests begun, then the quests done, each in the order of the data)`);
    for (const [id, n] of Object.entries(pages)) t.must(s.text[id] === P[id][n], `${where}: Journal.text(${id}) is ${JSON.stringify(s.text[id])}; wanted page ${n} of quests["${id}"]: ${JSON.stringify(P[id][n])}`);
  };
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  t.must(await t.ev('typeof Journal === "object" && !!Journal.data && !!Journal.data.quests'), 'Journal.data is not loaded (wrap BootScene.prototype.preload: this.load.json("journal", "data/journal.json"); UI_BUILD: Journal.data = ui.cache.json.get("journal"))');
  // a new game: the prologue, Orwyn's quest, page 0
  expect(await state(), 'a new game', 'prologue', 'PROLOGUE', 'A Small Place', ['lost-things'], { 'lost-things': 0 });
  // Orwyn's quest begun (1 step): page 1; done: chapter 1 at page 0, Orwyn's quest at the end with its last page
  await playTo(t, W, 'lost-things', 1);
  expect(await state(), "Orwyn's quest begun", 'prologue', 'PROLOGUE', 'A Small Place', ['lost-things'], { 'lost-things': 1 });
  await playTo(t, W, 'lost-things', 5);
  expect(await state(), "Orwyn's quest done", 'ch1', 'CHAPTER 1', 'The Restless Crypt', ['the-restless-crypt', 'lost-things'], { 'the-restless-crypt': 0, 'lost-things': 5 });
  // chapter 1 two steps in, a side quest begun, another done
  await playTo(t, W, 'the-restless-crypt', 2); await playTo(t, W, 'cellar-rats', 1); await playTo(t, W, 'the-missing-shepherd', 3);
  expect(await state(), 'chapter 1 at step 2, the rats begun, the shepherd done', 'ch1', 'CHAPTER 1', 'The Restless Crypt',
    ['the-restless-crypt', 'cellar-rats', 'the-missing-shepherd', 'lost-things'], { 'the-restless-crypt': 2, 'cellar-rats': 1, 'the-missing-shepherd': 3 });
  // chapter 1 done: chapter 2 at page 0, chapter 1 among the done
  await playTo(t, W, 'the-restless-crypt', W.quests.main[0].steps.length);
  expect(await state(), 'chapter 1 done', 'ch2', 'CHAPTER 2', "The Bell's Maker",
    ['the-bells-maker', 'cellar-rats', 'the-restless-crypt', 'the-missing-shepherd', 'lost-things'], { 'the-bells-maker': 0, 'the-restless-crypt': W.quests.main[0].steps.length });
  // a quest the journal has no page for: the log of its step
  const fb = await t.ev(`(() => { const d = Journal.data; const q = Journal.quest('cellar-rats'); delete Journal.data.quests['cellar-rats']; const s = Journal.text(q); Journal.data = d; return s; })()`);
  t.must(fb === W.quests.side.find((q) => q.id === 'cellar-rats').steps[1].log, `a quest with no pages in data/journal.json: Journal.text gives the log of its current step (it gives ${JSON.stringify(fb)})`);
  // a game where chapter 1 is begun before Orwyn's quest: chapter 1, and Orwyn's quest is not in the journal
  await t.play(); await playTo(t, W, 'the-restless-crypt', 1);
  expect(await state(), 'chapter 1 begun before the prologue', 'ch1', 'CHAPTER 1', 'The Restless Crypt', ['the-restless-crypt'], { 'the-restless-crypt': 1 });
  // the Quest page of the Start menu is untouched: A on Quest still opens the menu's own page (js/menupage.js, CK77) with QUESTS
  await t.menu('Quest'); await t.A(250);
  t.must(await t.ev('MenuPage.on === "Quest"'), 'A on Quest in the Start menu no longer opens its page (MenuPage.on is not "Quest"): this step draws nothing and changes no menu');
  t.must((await t.lines()).some((l) => /^QUESTS$/.test(l.trim())), 'A on Quest in the Start menu: its page does not show QUESTS any more (js/pages.js and js/menupage.js stay as they are)');
  await t.B(200);
}, { limitMs: 120000 });
