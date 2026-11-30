// step 292 (the faces): js/journalfaces.js - across the top of the journal, the face of the person who gave each quest, in the order of
// Journal.list(): painted people (data/people.json) by the head of their standing frame, the others by their map sprite at 1.5x (with
// its tint); the chosen one framed in red; a quest done drawn faded. Eight at most: past the eighth the row moves with the cursor.
import { run } from './lib.mjs';
import { playTo, openBook, clean, near, PAPER, RED } from './book.mjs';
run(292, { must: ['ui.menu.pages'], also: ['ui.layout.quest', 'ui.items.list'] }, async (t) => {
  t.newTag('journalfaces', 'journalpage');
  const W = t.json(), people = t.json('data/people.json').sheets, N = Object.fromEntries(W.npcs.map((n) => [n.id, n]));
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  const faces = () => t.ev(`T.sprites().filter(s => s.scene === 'UI' && s.depth >= 12 && s.cy >= 10 && s.cy <= 30).sort((a, b) => a.cx - b.cx)`);
  const lum = (q) => 0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2];
  const row = async (where, ids, chosen) => {
    const f = await faces(), list = await t.ev('Journal.list().map(q => q.id)');
    const first = Math.max(0, chosen - 7), shown = list.slice(first, first + 8);
    t.must(JSON.stringify(list.slice(0, ids.length)) === JSON.stringify(ids) || ids.length === 0, `${where}: set-up: Journal.list() is ${JSON.stringify(list)}`);
    t.must(f.length === shown.length, `${where}: ${f.length} faces drawn across the top (sprites centred on rows 10..30); wanted ${shown.length}, one for each of ${JSON.stringify(shown)}`);
    for (let j = 0; j < shown.length; j++) {
      const q = [...W.quests.main, ...W.quests.side].find((x) => x.id === shown[j]), g = q.giver, x = 12 + 28 * j, s = f[j];
      const painted = !!people[g], sp = N[g] && N[g].sprite;
      const key = painted ? 'ppl-' + g : (sp.sheet === 'town' ? 'town' : 'dun'), frame = painted ? '1' : String(sp.frame);
      t.must(s.key === key && String(s.frame) === frame, `${where}: face ${j + 1} (${q.name}, given by ${g}) is ${s.key} ${s.frame}; wanted ${key} ${frame}`);
      const [cx, cy, sc] = painted ? [x - 12, 18, 1] : [x, 22, 1.5];
      t.must(Math.abs(s.cx - cx) <= 1 && Math.abs(s.cy - cy) <= 1 && Math.abs(s.scale - sc) < 0.02, `${where}: face ${j + 1} (${g}) is placed at ${s.cx},${s.cy} scale ${s.scale}; wanted ${cx},${cy} scale ${sc} (origin 0,0${painted ? ', cropped to 12,4,24,24' : ''})`);
      const g2 = await t.grab(); let dark = 255, ink = 0;
      for (let yy = 23; yy < 46; yy++) for (let xx = x + 1; xx < x + 23; xx++) { const p = g2.at(xx, yy); dark = Math.min(dark, lum(p)); if (!near(p, PAPER)) ink++; }
      const done = await t.ev(`Tales.status(Journal.quest(${JSON.stringify(shown[j])})) === 'done'`);
      t.must(ink > 60, `${where}: face ${j + 1} (${g}) cannot be seen in its square ${x}..${x + 24} x 22..46`);
      t.must(done ? dark > 70 : dark < 70, `${where}: face ${j + 1} (${q.name}${done ? ', done' : ''}) is ${done ? 'not faded (alpha 0.4)' : 'faded, but the quest is not done'} (darkest pixel ${Math.round(dark)})`);
      // nothing of a painted sheet shows outside its square (the crop)
      t.must(await t.share([x + 4, 50, 16, 1], (p) => near(p, PAPER)) > 0.9, `${where}: face ${j + 1} spills below its square (crop the painted frame to 12,4,24,24)`);
    }
    const fx = 12 + 28 * (chosen - first) - 2;
    t.must(await t.share([fx, 19, 26, 2], (q) => near(q, RED)) > 0.8 && await t.share([fx - 1, 22, 2, 24], (q) => near(q, RED)) > 0.8, `${where}: the chosen face (number ${chosen - first + 1}) has no red frame at ${fx},20 (28 x 28, 2 px)`);
    await clean(t, where);
  };
  await openBook(t);
  await row('a new game', ['lost-things'], 0);
  await t.START(200);
  await playTo(t, W, 'lost-things', 5); await playTo(t, W, 'the-restless-crypt', 2); await playTo(t, W, 'cellar-rats', 1); await playTo(t, W, 'the-missing-shepherd', 3);
  await openBook(t);
  const four = ['the-restless-crypt', 'cellar-rats', 'the-missing-shepherd', 'lost-things'];
  await row('chapter 1, the rats, the shepherd (done), Orwyn (done)', four, 0);
  await t.arrow('right'); await row('right: the rats chosen', four, 1);
  await t.arrow('right'); await t.arrow('right'); await row('right x3: Orwyn chosen', four, 3);
  await t.START(200);
  // every side quest begun: the row holds eight, and moves with the cursor
  for (let j = 0; j < W.quests.side.length; j++) if (W.quests.side[j].id !== 'lost-things') await t.ev(`T.hookPlay('side', ${j}, 1)`, 90000);
  await t.ev('T.shut()'); await t.ev('T.idle()');
  await openBook(t);
  const n = await t.ev('Journal.list().length');
  t.must(n > 9, `set-up: the journal lists ${n} quests`);
  await row('every side quest begun', [], 0);
  for (let k = 0; k < 10; k++) await t.arrow('right');
  await row('right x10: the row has moved on', [], 10);
  await t.START(200);
  t.must((await faces()).length === 0, 'START: the faces go with the journal');
}, { limitMs: 120000 });
