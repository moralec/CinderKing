// Review 6: every page on the real drawing layer in headless Chromium (the card's stage of v2-pages-b, with the layouts and words of
// v2-pages-a added so the menu, journal and title can open too), driven with real keys. Each page is opened, used and closed, and
// afterwards the page layer holds exactly what it held before (no drawing left behind: memory), the walk mode is on top and the page
// threw nothing. Then the two freezes/crashes of the original: Space on the Moonpetal Draught, and Gear with nothing to wear.
// Updated for cards V2IC and V2JF (27 Nov): their words and numbers are added to the stage, and A on a row opens the item card.
// Run from the build folder: node test/review/r30-pages-browser.mjs   (about 30 s)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; import {harness} from './_lib.mjs';
const T = harness('review-r30-pages-browser');
const dog = setTimeout(() => { console.log('FAIL review-r30-pages-browser: the page froze (no answer in 90 s)'); process.exit(1); }, 90000);
const B = await import(pathToFileURL(path.resolve('plans/v2-pages-b/tests/browser.mjs')).href);
const st = await B.openStage();
const count = () => st.ev(`const L = __stage.engine.screen.layer('page'); return {page: (L.list || L.getChildren()).length, all: __stage.engine.screen.scene.children.list.length,
  drawn: __stage.engine.draw.drawn().length, texts: __stage.engine.text.drawn().length, top: __stage.top()};`);
const keys = async (...ks) => { for (const k of ks) { if (typeof k === 'number') { await st.wait(k); continue; } await st.press(k); await st.wait(90); } };
try {
  await st.ev(`const j = async (p) => (await fetch('/plans/v2-pages-a/assets/game/data/' + p)).json();
    const c = __stage.engine.content, la = await j('layouts.json'), tx = await j('texts.json');
    for (const k of ['menu', 'journal', 'title', 'credits']) c.layouts[k] = la[k];
    for (const k of ['menu_help', 'journal', 'save', 'saved', 'title', 'credits']) c.texts[k] = tx[k];
    // the sheet inline (card V2IP) reads layouts.character and texts.sheet, which the stage predates: the build's own data
    const bl = await (await fetch('/data/layouts.json')).json(), bt = await (await fetch('/data/texts.json')).json();
    c.layouts.character = bl.character; c.texts.sheet = bt.sheet;
    // the item card's (card V2IC, step 770) and the journal's (card V2JF, step 778) words and numbers, which the stage predates
    const d770 = await (await fetch('/plans/v2-items-card/assets/data-770.json')).json(), d778 = await (await fetch('/plans/v2-journal-faces/assets/data-778.json')).json();
    c.texts.card = d770['texts.card']; c.layouts.card = d770['layouts.card'];
    Object.assign(c.texts.items, d770['texts.items+']); Object.assign(c.layouts.items, d770['layouts.items+']);
    c.layouts.journal = d778['layouts.journal']; Object.assign(c.texts.journal, d778['texts.journal+']);
    // and the chronicle's (card V2CH, step 781): its look, the "Continue..." word and each cover's heading
    const d781 = await (await fetch('/plans/v2-chronicle/assets/data-781.json')).json();
    c.layouts.cover.chronicle = d781['layouts.cover.chronicle']; Object.assign(c.texts.cover, d781['texts.cover+']);
    for (const cv of c.covers.covers) if (d781['covers headings'][cv.id]) cv.heading = d781['covers headings'][cv.id];
    // the stage's little game has no item pictures: the card and the list take them from the build folder's own assets/ui
    const scr = __stage.engine.screen, load0 = scr.loadImage.bind(scr);
    scr.loadImage = (k, u) => load0(k, (u.startsWith('assets/ui/') || u.startsWith('assets/books/')) ? '/' + u : u);
    c.pack.journal = c.pack.journal || {}; c.pack.quests = c.pack.quests || {};
    const P = {}; for (const f of ['sheet', 'items', 'shop', 'reader', 'menu', 'title']) Object.assign(P, await __stage.use('pages/' + f + '.js'));
    Object.assign(__stage.engine.pages, P); window.__P = P; __stage.engine.storage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); } };
    // the save's name (engine rework card V2NS): the stage's little game takes CinderKing's
    __stage.engine.content.game.save_key = 'cinderking.save';
    const s = __stage.engine.state; s.bag = {'potion-of-healing': 2, 'leather-armor': 1, dagger: 1, 'fathers-note': 1}; s.hero.hp = 4; s.gold = 15.37;`);
  await st.wait(200);
  const base = await count();
  const run = async (name, openJs, ks) => {
    await st.ev(`window.__done = false; ${openJs}.then(() => { window.__done = true; }, (e) => { window.__done = 'threw ' + e.message; });`);
    await st.wait(400); const during = await count();
    await keys(...ks); await st.wait(300);
    const done = await st.ev('return window.__done'), after = await count();
    T.must(done === true, `${name}: closes with the keys (got ${done}; top ${after.top})`);
    T.must(during.page > base.page, `${name}: draws on the page layer while open (${during.page} objects)`);
    T.must(after.page === base.page && after.all === base.all && after.drawn === 0 && after.texts === 0,
      `${name}: closing leaves nothing behind (page layer ${base.page} -> ${after.page}, scene ${base.all} -> ${after.all}, drawn ${after.drawn}, texts ${after.texts})`);
    T.must(after.top === 'walk', `${name}: the walk mode is on top again (got ${after.top})`);
  };
  await run('sheet', '__P.openSheet(__stage.engine)', ['Escape']);
  // since card V2IC A opens the item card (Escape on it goes back), and A on the card does the thing
  await run('items', '__P.openItems(__stage.engine)', ['ArrowDown', 'ArrowDown', 'Space', 'Space', 'ArrowUp', 'Space', 'Escape', 'Escape']);
  await run('gear', '__P.openGear(__stage.engine)', ['ArrowDown', 'Space', 'Space', 'Space', 'Space', 'Escape']);
  await run('shop', `__P.openShop(__stage.engine, {shop: 'fenn-store'})`, ['ArrowDown', 'Space', 'Space', 'ArrowRight', 'Space', 'Escape', 'ArrowLeft', 'Escape']);
  // the reader of card V2BR reads the build's own books and book layout (the stage's are the old shape)
  const rd = (f) => JSON.parse(fs.readFileSync(path.resolve(f), 'utf8'));
  const bk = {texts: Object.fromEntries(Object.entries(rd('data/story/P.json').texts).filter(([, b]) => b && b.chapters)), layout: rd('data/layouts.json').book, words: rd('data/texts.json').book};
  await st.ev(`const c = __stage.engine.content, d = ${JSON.stringify(bk)}; Object.assign(c.pack.texts, d.texts); c.layouts.book = d.layout; c.texts.book = d.words; return 1;`);
  await run('book', `__P.openBook(__stage.engine, {shelf: ${JSON.stringify(Object.keys(bk.texts))}})`, ['ArrowDown', 'ArrowDown', 'Space', 'ArrowRight', 500, 'ArrowLeft', 500, 'Escape', 'Escape']);
  await run('cover', `__P.openCover(__stage.engine, {id: 'prologue'})`, Array(8).fill('Space'));
  await run('menu and every page from it', '__P.openMenu(__stage.engine)',
    ['Space', 'Escape', 'ArrowDown', 'Space', 'Escape', 'ArrowDown', 'Space', 'Escape', 'ArrowDown', 'Space', 'Escape', 'ArrowDown', 'Space', 'Space', 'Escape']);
  const save = await st.ev(`return __stage.engine.storage.getItem('cinderking.save')`);
  const g = await st.ev('return __stage.engine.state.gold');
  T.must(save && JSON.parse(save).gold === g && !Number.isInteger(g), `the menu's Save wrote the save with the gold to the hundredth (saved ${save && JSON.parse(save).gold}, state ${g})`);
  await st.ev(`await __stage.engine.screen.loadImage('ui:title', '/plans/v2-pages-a/assets/game/assets/ui/title.png');`);
  await run('title and credits', '__P.openTitle(__stage.engine)', ['ArrowDown', 'Space', 'ArrowDown', 'Escape', 'ArrowUp', 'Space']);
  // the Moonpetal Draught (a quest thing of kind potion with no effect): Space must not throw
  await st.ev(`const c = __stage.engine.content; c.items['moonpetal-draught'] = {id: 'moonpetal-draught', name: 'Moonpetal Draught', kind: 'potion', icon: 'ui:bottle'};
    const s = __stage.engine.state; s.hero.worn = {}; s.bag = {'moonpetal-draught': 1, 'fathers-note': 1};`);
  const errs0 = st.errors.length;
  await run('items with the Moonpetal Draught', '__P.openItems(__stage.engine)', ['ArrowDown', 'Space', 'Space', 'Escape', 'Escape']);
  T.must(st.errors.length === errs0 && (await st.ev(`return __stage.engine.state.bag['moonpetal-draught']`)) === 1, `Space on the Moonpetal Draught throws nothing and keeps it (errors: ${st.errors.slice(errs0).join('; ')})`);
  // last, as it froze the original: Gear with nothing that can be worn
  await run('gear with nothing to wear', '__P.openGear(__stage.engine)', ['ArrowDown', 'Space', 'Escape']);
  T.must(st.errors.length === 0, `no error in the page (got ${st.errors.join('; ')})`);
} catch (e) { T.must(false, 'threw: ' + (e && e.message)); }
finally { await st.close(); clearTimeout(dog); }
T.end();
