// Review 6: every page on the real drawing layer in headless Chromium (the card's stage of v2-pages-b, with the layouts and words of
// v2-pages-a added so the menu, journal and title can open too), driven with real keys. Each page is opened, used and closed, and
// afterwards the page layer holds exactly what it held before (no drawing left behind: memory), the walk mode is on top and the page
// threw nothing. Then the two freezes/crashes of the original: Space on the Moonpetal Draught, and Gear with nothing to wear.
// Run from the build folder: node test/review/r30-pages-browser.mjs   (about 30 s)
import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {harness} from './_lib.mjs';
const T = harness('review-r30-pages-browser');
const dog = setTimeout(() => { console.log('FAIL review-r30-pages-browser: the page froze (no answer in 90 s)'); process.exit(1); }, 90000);
const B = await import(pathToFileURL(path.resolve('plans/v2-pages-b/tests/browser.mjs')).href);
const st = await B.openStage();
const count = () => st.ev(`const L = __stage.engine.screen.layer('page'); return {page: (L.list || L.getChildren()).length, all: __stage.engine.screen.scene.children.list.length,
  drawn: __stage.engine.draw.drawn().length, texts: __stage.engine.text.drawn().length, top: __stage.top()};`);
const keys = async (...ks) => { for (const k of ks) { await st.press(k); await st.wait(90); } };
try {
  await st.ev(`const j = async (p) => (await fetch('/plans/v2-pages-a/assets/game/data/' + p)).json();
    const c = __stage.engine.content, la = await j('layouts.json'), tx = await j('texts.json');
    for (const k of ['menu', 'journal', 'title', 'credits']) c.layouts[k] = la[k];
    for (const k of ['menu_help', 'journal', 'save', 'saved', 'title', 'credits']) c.texts[k] = tx[k];
    c.pack.journal = c.pack.journal || {}; c.pack.quests = c.pack.quests || {};
    const P = {}; for (const f of ['sheet', 'items', 'shop', 'reader', 'menu', 'title']) Object.assign(P, await __stage.use('pages/' + f + '.js'));
    Object.assign(__stage.engine.pages, P); window.__P = P; __stage.engine.storage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); } };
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
  await run('items', '__P.openItems(__stage.engine)', ['ArrowDown', 'ArrowDown', 'Space', 'ArrowUp', 'Space', 'Escape']);
  await run('gear', '__P.openGear(__stage.engine)', ['ArrowDown', 'Space', 'Space', 'Escape']);
  await run('shop', `__P.openShop(__stage.engine, {shop: 'fenn-store'})`, ['ArrowDown', 'Space', 'Space', 'ArrowRight', 'Space', 'ArrowLeft', 'Escape']);
  const book = await st.ev('return Object.keys(__stage.engine.content.pack.texts)[0]');
  await run('book', `__P.openBook(__stage.engine, {text: '${book}'})`, ['Space', 'Space', 'Space', 'ArrowDown', 'Space', 'Escape', 'Escape']);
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
  await run('items with the Moonpetal Draught', '__P.openItems(__stage.engine)', ['ArrowDown', 'Space', 'Escape']);
  T.must(st.errors.length === errs0 && (await st.ev(`return __stage.engine.state.bag['moonpetal-draught']`)) === 1, `Space on the Moonpetal Draught throws nothing and keeps it (errors: ${st.errors.slice(errs0).join('; ')})`);
  // last, as it froze the original: Gear with nothing that can be worn
  await run('gear with nothing to wear', '__P.openGear(__stage.engine)', ['ArrowDown', 'Space', 'Escape']);
  T.must(st.errors.length === 0, `no error in the page (got ${st.errors.join('; ')})`);
} catch (e) { T.must(false, 'threw: ' + (e && e.message)); }
finally { await st.close(); clearTimeout(dog); }
T.end();
