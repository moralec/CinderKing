// Review 6: pages/sheet.js, pages/title.js, pages/menu.js on Node stand-ins (the cards' fakes, real core files).
// Sheet: a B while the portrait loads is ignored (it closed the page and the rest was drawn after, for good); the right column's words
// are texts.sheet's rows; a negative attack reads "-1". Title: a key while the art loads does not throw. Menu: keys that reach it while
// a page it opened is still opening do nothing; a page that fails leaves the menu drawn; the journal cuts long notes into rows.
// Run from the build folder: node test/review/r28-sheet-title-menu.mjs
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; import {load, harness} from './_lib.mjs';
const T = harness('review-r28-sheet-title-menu');
const E = await import(pathToFileURL(path.resolve('test/fixtures/v2-pages-b/tests/engine.mjs')).href); const F = E.F;
const FA = await import(pathToFileURL(path.resolve('test/fixtures/v2-pages-a/tests/fakes.mjs')).href);
const Sh = await load('pages/sheet.js'), Ti = await load('pages/title.js'), Me = await load('pages/menu.js'), {makeClock} = await load('core/clock.js');
const settle = async () => { for (let i = 0; i < 6; i++) await F.flush(); };
const gate = (screen) => { const waits = []; const orig = screen.loadImage.bind(screen);
  screen.loadImage = (k, u) => new Promise((r) => waits.push(() => orig(k, u).then(r))); return () => { while (waits.length) waits.shift()(); }; };

// card V2IP: the sheet inline reads layouts.character and texts.sheet (labels, speed_value, strip), which the card's stand-in game
// predates: they come from the build's own data
const REAL = {L: JSON.parse(fs.readFileSync('data/layouts.json', 'utf8')).character, T: JSON.parse(fs.readFileSync('data/texts.json', 'utf8')).sheet};
const realSheet = (e) => { e.content.layouts.character = REAL.L; e.content.texts.sheet = JSON.parse(JSON.stringify(REAL.T)); return e; };
// --- sheet: B while the portrait loads
let e = realSheet(await E.mkEngine()); let open = gate(e.screen);
let closed = false; const p = Sh.openSheet(e).then(() => { closed = true; });
await settle(); let threw = null; try { e.input.press('b'); } catch (x) { threw = x.message; }
open(); await settle(); open(); await settle();
T.must(threw === null, `B during the load does not throw (got ${threw})`);
T.must(!closed && e.input.top().name === 'page:sheet', `B before the sheet is drawn is ignored: the sheet stays open (top ${e.input.top() && e.input.top().name})`);
e.input.press('b'); await p;
T.must(e.text.live().length === 0 && e.draw.live().length === 0, `and nothing of the sheet is left on the screen after it closes (left ${e.text.live().length} texts, ${e.draw.live().length} drawings: ${JSON.stringify(e.text.live().map((h) => h.str).slice(0, 4))})`);

// --- sheet: the right column from texts.sheet; a negative attack
e = realSheet(await E.mkEngine());
e.content.texts.sheet.labels = {attack: 'Hit', damage: 'Dmg', ac: 'AC', speed: 'Move'};   // card V2IP: each row a label and its value
e.state.hero.stats = {...e.state.hero.stats, str: 3, dex: 3};      // -4 + 2 = -2
const p2 = Sh.openSheet(e); await settle();
const words = E.texts(e).map((t) => t.str);
T.must(words.includes('Hit') && words.includes('-2'), `the attack row is texts.sheet.labels.attack and the attack, signed: "Hit" "-2" (got ${JSON.stringify(words.slice(-10))})`);
T.must(words.includes('Dmg') && words.includes('AC') && words.includes('Move') && words.some((w) => /^\d+ ft$/.test(w)), `damage, AC and speed labels come from texts.sheet (got ${JSON.stringify(words.slice(-10))})`);
e.input.press('b'); await p2;

// --- sheet and title: a picture that fails to load rejects and leaves no mode behind (it took every key for good)
e = realSheet(await E.mkEngine()); e.screen.loadImage = () => Promise.reject(new Error('404'));
let why = null; await Sh.openSheet(e).catch((x) => { why = x.message; });
T.must(why && e.input.top().name === 'walk' && e.text.live().length === 0 && e.draw.live().length === 0, `a sheet whose portrait fails rejects, pops its mode and frees what it drew (got ${why}, top ${e.input.top().name})`);

// --- title: a key while the art loads
const contentA = FA.loadGame(path.resolve('test/fixtures/v2-pages-a/assets/game'));
const mkA = () => { const input = FA.fakeInput(); input.push({name: 'walk', press() {}}); const clk = FA.handClock(makeClock);
  return {config: {SCREEN: {W: 320, H: 240}}, content: contentA, screen: FA.fakeScreen(path.resolve('test/fixtures/v2-pages-a/assets/game')), draw: FA.fakeDraw(),
    text: FA.fakeText(), input, hud: FA.fakeHud(), clock: clk.clock, storage: FA.fakeStorage(), pages: {}, talk: FA.fakeTalk(), clk}; };
let a = mkA(); open = gate(a.screen);
const pt = Ti.openTitle(a); await settle();
threw = null; try { a.input.press('down'); a.input.press('a'); } catch (x) { threw = x.message; }
T.must(threw === null, `a key while the title's art loads does not throw (got ${threw})`);
open(); await settle();
a.input.press('a'); const picked = await pt;
T.must(picked === 'new', `after drawing, A picks New game (got ${picked})`);
a = mkA(); a.screen.loadImage = () => Promise.reject(new Error('404'));
why = null; await Ti.openTitle(a).catch((x) => { why = x.message; });
T.must(why && a.input.top().name === 'walk' && a.draw.live().length === 0, `a title whose art fails rejects and pops its mode (got ${why}, top ${a.input.top().name})`);

// --- menu: a page that pushes its mode only after an await (as openCover did); keys meanwhile reach the menu
a = mkA(); const opened = []; let finish = null;
const slowPage = (name) => async (eng) => { opened.push(name); await new Promise((r) => setTimeout(r, 20)); const mode = {name: 'page:' + name, press() {}};
  eng.input.push(mode); await new Promise((r) => { finish = () => { eng.input.pop(mode); r(); }; }); };
for (const k of ['Sheet', 'Gear', 'Items', 'Journal', 'Save']) a.pages['open' + k] = slowPage(k.toLowerCase());
const pm = Me.openMenu(a); await settle();
const errs = []; const onErr = (x) => errs.push(x && x.message); process.on('unhandledRejection', onErr);
threw = null; try { a.input.press('a'); await settle(); a.input.press('a'); a.input.press('b'); await settle(); } catch (x) { threw = x.message; }
await new Promise((r) => setTimeout(r, 40)); await settle();
T.must(threw === null && errs.length === 0, `keys while the page opens neither throw nor reject (got ${threw || errs.join('; ')})`);
T.must(opened.length === 1, `one A opened one page (opened ${JSON.stringify(opened)})`);
T.must(a.input.top() && a.input.top().name === 'page:sheet', `the page is on top, the menu under it (stack ${JSON.stringify(a.input.names())})`);
if (finish) finish(); await settle();
T.must(a.input.top() && a.input.top().name === 'page:menu' && FA.screenText(a.text).includes('>Party'), 'when the page closes the menu is back, cursor on Party');
// a page that fails: the menu is drawn again and still answers
a.pages.openSheet = async () => { throw new Error('boom'); };
a.input.press('a'); await settle(); await new Promise((r) => setTimeout(r, 10));
T.must(FA.screenText(a.text).includes('>Party'), `after a page fails the menu is drawn again (got ${JSON.stringify(FA.screenText(a.text))})`);
a.input.press('b'); await pm; process.off('unhandledRejection', onErr);

// --- journal: a note longer than a row is cut into rows
// the journal's words and numbers of card V2JF (step 778), which the fixture predates
const J778 = JSON.parse(fs.readFileSync(path.resolve('test/fixtures/v2-journal-faces/assets/data-778.json'), 'utf8'));
contentA.layouts.journal = J778['layouts.journal']; contentA.texts.journal = {...contentA.texts.journal, ...J778['texts.journal+']};
a = mkA(); const J = contentA.layouts.journal;
// (card V2JF: a quest's page shows the face of its giver, and a giver the cast does not know is refused; the fixture's cast has no
// Orwyn, so the note goes on a quest whose giver it has)
const q = Object.keys(contentA.pack.quests).find((k) => contentA.cast.people[contentA.pack.quests[k].giver]);
a.state = {flags: [], quests: {[q]: {stage: 1, done: false}}, notes: {[q]: ['I found my father\'s old oak shield lying in the long grass behind the Brass Kettle, wet with rain.']}, used: [], at: {map: 'brindlemere'}, seen: {covers: [], lines: {}}};
const pj = Me.openJournal(a); await settle();
const long = a.text.live().filter((h) => h.str.length > J.cols);
T.must(long.length === 0, `every journal row fits ${J.cols} letters (too long: ${JSON.stringify(long.map((h) => h.str))})`);
T.must(a.text.live().some((h) => /oak shield/.test(h.str)), 'and the note is there');
a.input.press('b'); await pj;
T.end();
