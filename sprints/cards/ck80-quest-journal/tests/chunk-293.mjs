// step 293 (the chapter's picture): js/journalstrip.js - on the chapter's page, the chapter's painted cover (data/covers.json, the
// texture 'cover-<id>' loaded by js/cover.js), a quarter size and cut to a strip, at the left of the dark band (12..76 x 56..82), beside
// the chapter's label and title; not on another quest's page; nothing of it outside the band.
import { run } from './lib.mjs';
import { playTo, openBook, clean, near, PAPER, INK } from './book.mjs';
run(293, { must: ['ui.menu.pages'], also: ['ui.layout.quest', 'ui.intro'] }, async (t) => {
  t.newTag('journalstrip', 'journalfaces');
  const W = t.json();
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  const covers = () => t.ev(`T.sprites().filter(s => s.scene === 'UI' && s.depth >= 12 && /^cover-/.test(s.key))`);
  const strip = async (where, id) => {
    const c = await covers();
    t.must(c.length === 1 && c[0].key === 'cover-' + id, `${where}: the band shows ${JSON.stringify(c.map((s) => s.key))}; wanted the cover 'cover-${id}'`);
    t.must(Math.abs(c[0].cx - 12) <= 1 && Math.abs(c[0].cy - 44) <= 1 && Math.abs(c[0].scale - 0.25) < 0.01, `${where}: the cover is at ${c[0].cx},${c[0].cy} scale ${c[0].scale}; wanted 12,44 scale 0.25 (origin 0,0), cropped to 0,48,256,104`);
    const art = await t.share([14, 58, 60, 22], (q) => !near(q, INK, 30) && !near(q, PAPER, 30));
    t.must(art > 0.5, `${where}: the cover's picture cannot be seen at 12..76 x 56..82 (${Math.round(art * 100)} % of it is neither band nor paper)`);
    t.must(await t.share([14, 53, 60, 2], (q) => near(q, PAPER)) > 0.9 && await t.share([14, 83, 60, 3], (q) => near(q, PAPER)) > 0.9, `${where}: the cover shows outside the band (above row 56 or below row 82): crop it to 0, 48, 256, 104`);
    await clean(t, where);
  };
  await openBook(t);
  await strip('a new game', 'prologue');
  await t.START(200);
  await playTo(t, W, 'lost-things', 5); await playTo(t, W, 'cellar-rats', 1);
  await openBook(t);
  await strip("Orwyn's quest done: chapter 1", 'ch1');
  await t.arrow('right');
  t.must((await covers()).length === 0, 'on a side quest\'s page no cover is drawn');
  t.must(await t.share([14, 58, 60, 22], (q) => near(q, PAPER)) > 0.6, 'on a side quest\'s page the band\'s place is paper (the page starts higher)');
  await t.arrow('left'); await strip('left: back to chapter 1', 'ch1');
  await t.START(200);
  t.must((await covers()).length === 0, 'START: the cover goes with the journal');
  await playTo(t, W, 'the-restless-crypt', W.quests.main[0].steps.length);
  await openBook(t); await strip('chapter 1 done: chapter 2', 'ch2');
}, { limitMs: 120000 });
