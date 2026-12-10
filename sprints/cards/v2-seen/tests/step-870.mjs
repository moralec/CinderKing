// step 870 (pages/reader.js, systems/battle.js: a chapter read and a fight ended go in state.seen.ids): node plans/v2-seen/tests/step-870.mjs
// Design systems-before-ch1, piece 5a (approved 29 Nov). The real game: the Hearth Book opened and turned to the end; a chapter
// counts as read only once its last page is on screen. A fight won through the test hook, and one with an id, are recorded.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-870: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-870: no answer in 150 s'); process.exit(1); }, 150000);
const g = await openReal();
const ids = async () => JSON.parse(await g.ev('return JSON.stringify(__main.engine.state.seen.ids || [])'));
const press = (k) => g.ev(`__main.engine.input.top().press('${k}'); return 1`);
try {
  await g.ev(`__main.engine.walk.encounters(false); return 1`);
  const book = 'book-hearth';
  // the book's pages, as the reader lays them out: the last page of each chapter
  const last = JSON.parse(await g.ev(`const m = await import('/core/bookpages.js'); const e = __main.engine;
    const pages = m.paginate(e.content.pack.texts['${book}'], e.content.layouts.book);
    const last = {}; pages.forEach((p, i) => { if (p.ch !== null) last[p.ch] = i; }); return JSON.stringify({last, total: pages.length});`));
  const nCh = Object.keys(last.last).length;
  must(nCh >= 2, `set-up: the Hearth Book has chapters (${nCh})`);
  await g.ev(`const e = __main.engine; window.__book = e.pages.openBook(e, {text: '${book}'}); return 1`);
  await g.wait(1200);
  must(String(await g.ev('return __main.engine.input.top().name')).length > 0, 'the book is open');
  let seen = await ids();
  must(!seen.some((x) => x.startsWith('book:')), `the first spread (endpaper and title): no chapter read yet (got ${JSON.stringify(seen)})`);
  // turn to the end, checking after each spread exactly the chapters whose last page has been on screen
  let page = 0;
  for (let t = 0; t < 40 && page + 2 < last.total; t++) {
    await press('right'); await g.wait(900); page += 2;
    const want = Object.entries(last.last).filter(([, i]) => i <= page + 1).map(([c]) => `book:${book}.${Number(c) + 1}`);
    seen = (await ids()).filter((x) => x.startsWith('book:'));
    must(JSON.stringify(seen) === JSON.stringify(want), `at pages ${page + 1}-${page + 2}: read ${JSON.stringify(want)} (got ${JSON.stringify(seen)})`);
  }
  must(seen.length === nCh, `at the end every chapter is read, 1 to ${nCh} (got ${seen.length})`);
  // back through the book and to the end again: no id twice
  for (let t = 0; t < 40 && page > 0; t++) { await press('left'); await g.wait(900); page -= 2; }
  for (let t = 0; t < 40 && page + 2 < last.total; t++) { await press('right'); await g.wait(900); page += 2; }
  const all = await ids();
  must(all.length === new Set(all).size, `read again: no id twice (${JSON.stringify(all)})`);
  await press('b'); await g.wait(600);
  must(await g.ev('return __main.engine.input.top().name') === 'walk', 'B closes the book');
  // a fight: ends through the test hook's win (the same close as every ending)
  // set-up (9 Dec): the arena's (i) help, shown on the first arena fight, is not what this test is about: marked seen, as the review
  // helper marks Rowan's tips said (while it is open the hook's win cannot end the fight)
  await g.ev(`const s = __main.engine.state.seen; s.ids = s.ids || []; if (!s.ids.includes('help:arena')) s.ids.push('help:arena'); return 1`);
  await g.ev(`window.__fight = __main.engine.battle.fight('rat', {}); return 1`); await g.wait(1500);
  must(await g.ev('return __main.engine.battle.active()') === true, 'set-up: a fight with a rat is open');
  must(!(await ids()).includes('fight:rat'), 'not recorded while the fight is on');
  await g.ev('return window.__game.actions.winBattle()'); await g.wait(800);
  must((await ids()).includes('fight:rat'), `the fight that closed is recorded as fight:rat (got ${JSON.stringify(await ids())})`);
  await g.ev(`window.__fight = __main.engine.battle.fight('rat', {id: 'wheat-rats'}); return 1`); await g.wait(1500);
  await g.ev('return window.__game.actions.winBattle()'); await g.wait(800);
  must((await ids()).includes('fight:wheat-rats'), 'a fight given an id is recorded by it (fight:wheat-rats)');
  must((await ids()).filter((x) => x === 'fight:rat').length === 1, 'fight:rat is still there once');
  must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { failed++; console.log(`FAIL step-870: ${x && x.stack || x}`); }
clearTimeout(dog); await g.close();
console.log(failed ? 'FAIL step-870' : 'PASS step-870'); process.exit(failed ? 1 : 0);
