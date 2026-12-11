// Every page and the battle on the REAL data: the real game (main.js start() on the engine's own data/ and assets/) in headless
// Chromium, then each page opened through its own open... function (and the battle through createBattle) on that engine, used with
// real keys and closed. Checks: no page error, the page draws while open, closing leaves the walk mode on top, nothing left drawn.
// Screenshots: dev/shots/pages-*.png. Run from engine/: node test/review/r31-pages-real.mjs   (about a minute)
import fs from 'node:fs';
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r31-pages-real');
const dog = setTimeout(() => { console.log('FAIL review-r31-pages-real: no answer in 150 s (a page froze?)'); process.exit(1); }, 150000);
const SHOTS = 'dev/shots';
fs.mkdirSync(SHOTS, { recursive: true });
const g = await openReal();
const shot = async (name) => { await g.wait(250); await g.D.screenshot(g.page, `${SHOTS}/pages-${name}.png`); };
const keys = async (...ks) => { for (const k of ks) { await g.press(k); await g.wait(120); } };
const count = () => g.ev(`const e = __main.engine; return {drawn: e.draw.drawn().length, texts: e.text.drawn().length, top: e.input.top() && e.input.top().name};`);
try {
  await g.ev(`const e = __main.engine;
    const P = {}; for (const f of ['title', 'menu', 'sheet', 'items', 'shop', 'reader']) Object.assign(P, await import('/pages/' + f + '.js'));
    P.parts = await import('/pages/parts.js');
    Object.assign(e.pages, P); window.__P = P;
    e.storage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); } };
    // the menu battle, which this test checks (the engine's default; CinderKing's game.json picks the arena since 7 Dec)
    e.content.game.battle = 'menu'; e.battle = (await import('/systems/battle.js')).createBattle(e);
    e.defeat = e.defeat || (await import('/systems/defeat.js')).createDefeat(e);
    // Rowan after the chest (Scene 4), hurt, with the Prologue's things
    const s = e.state; s.bag = {'healing-draught': 2, 'moonpetal-draught': 1, 'fathers-note': 1, rapier: 1, 'leather-armor': 1, shield: 1, dagger: 1};
    s.hero.worn = {}; s.hero.hp = 5; s.gold = 15.37;`);
  await g.wait(300);
  const base = await count();
  T.must(base.top === 'walk', `the game starts walking (top ${base.top})`);
  // open(js) -> run keys, with screenshots taken at the named points: steps = [key | ['shot', name]]
  const run = async (name, openJs, steps) => {
    const errs0 = g.errors.length;
    await g.ev(`window.__done = false; window.__res = undefined; ${openJs}.then((r) => { window.__res = r; window.__done = true; }, (e) => { window.__done = 'threw ' + (e && e.stack || e); });`);
    await g.wait(700);
    const during = await count();
    T.must(during.top !== 'walk', `${name}: its mode is on top while open (top ${during.top})`);
    T.must(during.texts > 0, `${name}: writes on the screen while open (${during.texts} texts)`);
    for (const s of steps) { if (typeof s === 'number') await g.wait(s); else if (Array.isArray(s)) await shot(s[1]); else await keys(s); }
    await g.wait(400);
    const done = await g.ev('return window.__done'), after = await count();
    T.must(done === true, `${name}: closes with the keys (got ${done}; top ${after.top})`);
    T.must(after.top === 'walk', `${name}: the walk mode is on top again (got ${after.top})`);
    T.must(after.drawn === base.drawn && after.texts === base.texts, `${name}: nothing left drawn (drawn ${base.drawn} -> ${after.drawn}, texts ${base.texts} -> ${after.texts})`);
    T.must(g.errors.length === errs0, `${name}: no page error (${g.errors.slice(errs0).join('; ')})`);
    return g.ev('return window.__res');
  };
  // the title (Continue too: a save is written by the menu below, so the title runs again at the end), and the credits
  const pick = await run('title', '__P.openTitle(__main.engine)',
    [['shot', 'title'], 'ArrowDown', 'Space', ['shot', 'credits'], 'ArrowDown', 'ArrowDown', 'Escape', 'ArrowUp', 'Space']);
  T.must(pick === 'new', `the title resolves to 'new' (got ${pick})`);
  // the menu, and every entry from it: sheet (Party), gear, bag (My bag since card V2OP, 29 Nov), journal, save
  const entries = await g.ev('return __main.engine.content.layouts.menu.entries');
  T.must(JSON.stringify(entries) === '["sheet","gear","bag","journal","save"]', `the menu's entries in ref-menu.png's order (got ${entries})`);
  await run('menu and every entry', '__P.openMenu(__main.engine)', [
    ['shot', 'menu'],
    'Space', ['shot', 'menu-sheet'], 'Escape',
    // since card V2IC A on a row opens the item card, and A on the card does the thing (Escape on the card goes back)
    'ArrowDown', 'Space', ['shot', 'menu-gear'], 'ArrowDown', 'Space', ['shot', 'menu-gear-card'], 'Space', ['shot', 'menu-gear-worn'], 'Escape',
    // My bag (card V2OP): A would use the thing, so only its picture, then B back to the menu
    'ArrowDown', 'Space', ['shot', 'menu-bag'], 'Escape',
    'ArrowDown', 'Space', ['shot', 'menu-journal'], 'Escape',
    'ArrowDown', 'Space', ['shot', 'menu-save'], 'Space',
    'Escape']);
  const save = await g.ev(`return __main.engine.storage.getItem('cinderking.save')`);
  T.must(!!save && JSON.parse(save).gold === 15.37, `the menu's Save wrote the save, gold to the hundredth (got ${save && JSON.parse(save).gold})`);
  // the sheet on its own
  await run('sheet', '__P.openSheet(__main.engine)', [['shot', 'sheet'], 'Escape']);
  // Mabel's shop: the second ware's card, buy it, the Sell list, the first thing's card, sell it, back, leave
  await run("shop (Mabel's)", `__P.openShop(__main.engine, {shop: 'fenn-store'})`,
    [['shot', 'shop'], 'ArrowDown', 'Space', ['shot', 'shop-card'], 'Space', 'ArrowRight', ['shot', 'shop-sell'], 'Space', ['shot', 'shop-sell-card'], 'Space', 'ArrowLeft', 'Escape']);
  // every book (card V2BR): the shelf page, each book opened, every spread turned to the end, B back to the shelf; B closes the shelf
  const books = await g.ev(`const e = __main.engine, {paginate} = await import('/core/bookpages.js'); return Object.entries(e.content.pack.texts).filter(([, b]) => b && b.chapters).map(([id, b]) => [id, paginate(b, e.content.layouts.book).length])`);
  T.must(books.length >= 3, `the pack holds the three books (and Orwyn's since 28 Nov) (got ${books.map((b) => b[0])})`);
  const steps = [['shot', 'book-shelf']];
  books.slice(0, 3).forEach(([id, n], bi) => { if (bi) steps.push('ArrowDown'); steps.push('Space', 400, ['shot', `book-${id}`]);
    for (let i = 0; i < Math.ceil(n / 2) - 1; i++) { steps.push('ArrowRight', 450); if (i === 0) steps.push(['shot', `book-${id}-1`]); }
    steps.push(800, 'Escape', 800); });   // book 2's 12 pictures (28 Nov): a key pressed while a picture loads was lost
  steps.push('Escape');
  await run('books', `__P.openBook(__main.engine, {shelf: ${JSON.stringify(books.slice(0, 3).map((b) => b[0]))}})`, steps);   // Rowan's shelf of three (the others are on Orwyn's and Maren's)
  // the Prologue's cover and chronicle
  // since card V2CH the chronicle packs its sentences onto as few pages as fit (pages/reader.js): one A for the cover, one a page;
  // a press too many reached the map under it (A there started a script)
  const pages = await g.ev(`const e = __main.engine, C = e.content.layouts.cover.chronicle, {rows} = await import('/core/textfit.js');
    let n = 0, y = C.text[1], on = 0;
    for (const s of e.content.covers.covers.find((c) => c.id === 'prologue').chronicle) {
      const h = rows(s, C.cols, C.cols, 0).length * C.row;
      if (on && y + h > C.bottom) { n++; on = 0; y = C.text[1]; }
      on++; y += h + C.gap;
    }
    return n + (on ? 1 : 0);`);
  await run('cover prologue', `__P.openCover(__main.engine, {id: 'prologue'})`, [['shot', 'cover'], ...Array(pages + 1).fill('Space')]);
  // a battle against the rat (the Prologue's one foe, in the wheat): Item opens the potions and B shuts them, then Attack until won
  await g.ev(`window.__done = false; __main.engine.battle.fight('rat', {backdrop: 'plains'}).then((r) => { window.__res = r; window.__done = true; }, (e) => { window.__done = 'threw ' + (e && e.stack || e); });`);
  await g.wait(800);
  const errs0 = g.errors.length;
  T.must((await count()).top === 'battle', 'the battle mode is on top');
  await shot('battle');
  await keys('ArrowDown', 'Space'); await shot('battle-items'); await keys('Escape', 'ArrowUp');
  let n = 0;
  while ((await g.ev('return window.__done')) === false && n++ < 40) {
    await keys('Space'); await g.wait(500);
    if (n === 1) await shot('battle-attack');
    if (await g.ev('return __main.engine.battle.view().result')) { await shot('battle-end'); await keys('Space'); await g.wait(500); }
    // a lost fight: the defeat's talk pages
    if ((await count()).top === 'talk') await keys('Space');
  }
  // the win's pop-ups (card V2GS: XP and gold float over Rowan for a moment) go by themselves: wait them out before counting
  for (let i = 0; i < 40 && (await g.ev('return __main.engine.gains ? __main.engine.gains.count() : 0')); i++) await g.wait(150);
  const res = await g.ev('return window.__res'), after = await count();
  T.must(['won', 'lost', 'fled'].includes(res), `the battle ends (got ${res}; done ${await g.ev('return window.__done')})`);
  T.must(after.top === 'walk' && after.drawn === base.drawn, `the battle closes back to walking, nothing left (top ${after.top}, drawn ${base.drawn} -> ${after.drawn})`);
  T.must(g.errors.length === errs0, `the battle: no page error (${g.errors.slice(errs0).join('; ')})`);
  console.log(`  battle: ${res} after ${n} presses; log: ${JSON.stringify(await g.ev('return __main.engine.battle.view().log'))}`);
  // the title again, now with a save: Continue first
  const pick2 = await run('title with a save', '__P.openTitle(__main.engine)', [['shot', 'title-continue'], 'Space']);
  T.must(pick2 === 'continue', `with a save the title offers Continue first (got ${pick2})`);
  T.must(g.errors.length === 0, `no error anywhere (${g.errors.join('; ')})`);
} catch (e) { T.must(false, 'threw: ' + (e && e.stack || e)); }
finally { await g.close(); clearTimeout(dog); }
T.end();
