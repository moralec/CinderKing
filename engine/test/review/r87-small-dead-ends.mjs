// Review 87 (engine audit E3, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the small dead ends. pages/title.js
// set `active = true` again only in Credits' and Controls' .then: a page that failed to open left A dead on the title for good.
// pages/menu.js: Down on a journal with no page read sorted[sel] of an empty list and threw. pages/reader.js: a cover with no
// chronicle threw on `for (const s of cover.chronicle)` before its own no-chronicle branch. Node, the cards' stand-ins (as r28, r29).
// Run from the build folder.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; import {load, harness} from './_lib.mjs';
const T = harness('r87-small-dead-ends');
const E = await import(pathToFileURL(path.resolve('test/fixtures/v2-pages-b/tests/engine.mjs')).href); const F = E.F;
const FA = await import(pathToFileURL(path.resolve('test/fixtures/v2-pages-a/tests/fakes.mjs')).href);
const Ti = await load('pages/title.js'), Me = await load('pages/menu.js'), R = await load('pages/reader.js'), {makeClock} = await load('core/clock.js');
const settle = async () => { for (let i = 0; i < 8; i++) await F.flush(); };
const contentA = FA.loadGame(path.resolve('test/fixtures/v2-pages-a/assets/game'));
const J778 = JSON.parse(fs.readFileSync(path.resolve('test/fixtures/v2-journal-faces/assets/data-778.json'), 'utf8'));
contentA.layouts.journal = J778['layouts.journal']; contentA.texts.journal = {...contentA.texts.journal, ...J778['texts.journal+']};
const mkA = () => { const input = FA.fakeInput(); input.push({name: 'walk', press() {}}); const clk = FA.handClock(makeClock);
  return {config: {SCREEN: {W: 320, H: 240}}, content: contentA, screen: FA.fakeScreen(path.resolve('test/fixtures/v2-pages-a/assets/game')), draw: FA.fakeDraw(),
    text: FA.fakeText(), input, hud: FA.fakeHud(), clock: clk.clock, storage: FA.fakeStorage(), pages: {}, talk: FA.fakeTalk(), clk}; };
const errs = []; const onErr = (x) => errs.push(x && x.message); process.on('unhandledRejection', onErr);
// (a) the title: Credits fails to open, A still answers
{
  const a = mkA();
  a.pages.openCredits = async () => { throw new Error('credits did not open'); };
  const pt = Ti.openTitle(a); await settle();
  const credits = contentA.texts.title.credits;
  for (let i = 0; i < 8 && !FA.screenText(a.text).includes(contentA.layouts.parts.cursor + credits); i++) { a.input.press('down'); await settle(); }
  T.must(FA.screenText(a.text).includes(contentA.layouts.parts.cursor + credits), 'set-up: the cursor on Credits');
  a.input.press('a'); await settle(); await new Promise((r) => setTimeout(r, 10)); await settle();
  T.must(FA.screenText(a.text).includes(contentA.layouts.parts.cursor + credits), 'after Credits failed the title is drawn again, its cursor on Credits');
  const newGame = contentA.texts.title.new;
  for (let i = 0; i < 8 && !FA.screenText(a.text).includes(contentA.layouts.parts.cursor + newGame); i++) { a.input.press('up'); await settle(); }
  a.input.press('a'); await settle();
  const picked = await Promise.race([pt, new Promise((r) => setTimeout(() => r('(nothing)'), 100))]);
  T.must(picked === 'new', `and A on New game still picks it (got ${picked})`);
}
// (b) the journal with no page: Down does nothing, B closes
{
  const a = mkA();
  a.state = {flags: [], quests: {}, notes: {}, used: [], at: {map: 'brindlemere'}, seen: {covers: [], lines: {}}};
  let threw = null;
  const pj = Me.openJournal(a).catch((x) => { threw = x.message; }); await settle();
  try { a.input.press('down'); await settle(); a.input.press('up'); await settle(); } catch (x) { threw = x.message; }
  await new Promise((r) => setTimeout(r, 10));
  T.must(threw === null && errs.length === 0, `Down on an empty journal neither throws nor rejects (got ${threw || errs.join('; ')})`);
  a.input.press('b'); await pj;
}
// (c) a cover with no chronicle: opens and closes with A
{
  const E2 = await import(pathToFileURL(path.resolve('test/fixtures/v2-items-card/tests/engine.mjs')).href);
  const e = await E2.mkEngine();
  const c0 = e.content.covers.covers[0];
  e.content.covers.covers.push({...c0, id: 'r87-bare', chronicle: undefined, voice: undefined});
  let threw = null;
  const p = R.openCover(e, {id: 'r87-bare'}).catch((x) => { threw = x.message; });
  for (let i = 0; i < 12; i++) await E2.F.flush();
  for (let i = 0; i < 6 && e.input.top().name === 'page:cover'; i++) { e.input.press('a'); for (let k = 0; k < 12; k++) await E2.F.flush(); }
  await Promise.race([p, new Promise((r) => setTimeout(r, 100))]);
  T.must(threw === null && e.input.top().name === 'walk', `a cover with no chronicle opens and A closes it (got ${threw}, top ${e.input.top().name})`);
}
process.off('unhandledRejection', onErr);
T.end();
