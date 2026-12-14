// Review 9 (card V2JF, the journal with faces): the real game (main.js on the engine's own data and assets) in headless Chromium, the
// journal opened from the menu with real keys (Enter, Down x3, Space) and read with Left/Right/Up/Down, closed with Escape.
// Checks: a row of faces (each quest's giver; Rowan for his own page), the chosen one framed, done quests last; the journal opens on
// the quest in hand; "Where I am" (Rowan's own page) only when the line for now is no quest's words; no line printed twice (the
// author's journal-twice.png); every row inside the panel; keys while the faces load are ignored (a second draw left the first one
// on the screen, and Escape during it threw or closed under a page still being drawn); closing leaves nothing drawn.
// Screenshots: dev/shots/journal-*.png. Run from engine/ (or the build folder): node test/review/r46-journal-faces-real.mjs
import fs from 'node:fs';
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r46-journal-faces-real');
const dog = setTimeout(() => { console.log('FAIL review-r46-journal-faces-real: no answer in 120 s (a page froze?)'); process.exit(1); }, 120000);
const SHOTS = 'dev/shots';
fs.mkdirSync(SHOTS, { recursive: true });
const g = await openReal();
const keys = async (...ks) => { for (const k of ks) { await g.press(k); await g.wait(200); } };
const shot = async (name) => { await g.wait(200); await g.D.screenshot(g.page, `${SHOTS}/journal-${name}.png`); };
const top = () => g.ev('return __main.engine.input.top() && __main.engine.input.top().name');
const drawn = () => g.ev('return __main.engine.text.drawn().map((t) => ({s: t.text, x: t.x, y: t.y, w: t.w}));');
const texts = async () => (await drawn()).map((t) => t.s);
const pics = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.kind === 'image' || d.kind === 'box').map((d) => ({kind: d.kind, id: d.id, x: d.x, y: d.y, w: d.w}));`);
const count = () => g.ev('const e = __main.engine; return {drawn: e.draw.drawn().length, texts: e.text.drawn().length};');
const openJournal = async () => { await keys('Enter'); await g.wait(300); await keys('ArrowDown', 'ArrowDown', 'ArrowDown', 'Space'); await g.wait(800); };
const closeAll = async () => { for (let i = 0; i < 4 && (await top()) !== 'walk'; i++) await keys('Escape'); await g.wait(300); };
try {
  const L = await g.ev('return __main.engine.content.layouts.journal;'), TX = await g.ev('return __main.engine.content.texts.journal;');
  const P = await g.ev('return __main.engine.content.pack;');
  const quest = (id) => P.quests[id];
  const textOf = (id, when) => P.journal.find((j) => j.quest === id && j.when === when).text;
  const morning = P.journal.find((j) => j.when === 'morning').text;
  const heading = async () => { const t = (await drawn()).find((d) => d.x === L.heading.at[0] && d.y === L.heading.at[1]); return t ? t.s : null; };
  const faces = async () => (await pics()).filter((d) => d.kind === 'image' && d.y === L.faces.y).sort((a, b) => a.x - b.x).map((d) => d.id.split(':')[1]);
  const framedAt = async () => { const b = (await pics()).filter((d) => d.kind === 'box' && d.y === L.faces.y - L.faces.pad); return b.length ? b[0].x + L.faces.pad : null; };
  // what the map and the HUD draw depends on the state set below (people, the HUD's words): each check counts against the map as it is
  // after the menu was opened and closed once with that state
  let base;
  const settle = async () => { await keys('Enter'); await g.wait(300); await closeAll(); base = await count(); };

  // 1. The morning after the storm, the rats' quest in hand (stage 1), Orwyn's Lost Things done: the line for now is no quest's words,
  //    so Rowan's own page comes first; the journal opens on the rats; the done quest is last.
  await g.ev(`const s = __main.engine.state; s.flags = ['morning']; s.quests = {'cellar-rats': {stage: 1, done: false}, 'lost-things': {stage: 4, done: true}}; s.notes = {};`);
  await settle();
  await openJournal();
  T.must(await top() === 'page:journal', `Enter, Down x3, Space opens the journal (top ${await top()})`);
  const hero = await g.ev('return __main.engine.content.cast.hero.id');
  const want = [hero, quest('cellar-rats').giver, quest('lost-things').giver];
  T.must(JSON.stringify(await faces()) === JSON.stringify(want), `the row of faces: Rowan's own page, the rats (Pella), Lost Things done last (want ${want}, got ${await faces()})`);
  T.must(await heading() === quest('cellar-rats').name, `it opens on the quest in hand, "${quest('cellar-rats').name}" (got "${await heading()}")`);
  T.must(await framedAt() === L.faces.x + L.faces.step, `the chosen face (the second) is framed (frame at ${await framedAt()})`);
  let tx = await texts();
  T.must(tx.includes(TX.title) && !tx.includes(''), `the title "${TX.title}" is there, and no empty back-key label (engine audit H5b)`);
  const rats1 = textOf('cellar-rats', 'stage:cellar-rats:1');
  T.must(tx.join(' ').includes(rats1.split(' ').slice(0, 5).join(' ')), `the rats' page says the quest in Rowan's words (${JSON.stringify(tx)})`);
  const out = (await drawn()).filter((t) => t.x < L.panel[0] || t.x + t.w > L.panel[0] + L.panel[2] - 2 || t.y + 8 > L.panel[1] + L.panel[3]);
  T.must(out.length === 0, `every word inside the panel (out: ${JSON.stringify(out.map((t) => [t.s, t.x + t.w, t.y]))})`);
  await shot('rats');
  // Left: Rowan's own page, "Where I am", the morning line
  await keys('ArrowLeft'); tx = await texts();
  T.must(await heading() === TX.now && tx.join(' ').includes(morning.split(' ').slice(0, 5).join(' ')), `Left: "${TX.now}" with the morning line (got "${await heading()}", ${JSON.stringify(tx)})`);
  T.must(await framedAt() === L.faces.x, `and the frame moves to the first face (frame at ${await framedAt()})`);
  await shot('where-i-am');
  await keys('ArrowLeft');
  T.must(await heading() === TX.now, 'Left on the first page stays there (no wrapping)');
  // Right, Right: Lost Things, done, last; Right again stays
  await keys('ArrowRight', 'ArrowRight');
  T.must(await heading() === quest('lost-things').name, `Right, Right: "${quest('lost-things').name}", the done quest, last (got "${await heading()}")`);
  T.must((await texts()).join(' ').includes(textOf('lost-things', 'done:lost-things').split(' ').slice(0, 5).join(' ')), 'with its last words');
  await shot('done');
  await keys('ArrowRight');
  T.must(await heading() === quest('lost-things').name, 'Right on the last page stays there');
  await closeAll();
  let after = await count();
  T.must(await top() === 'walk' && after.drawn === base.drawn && after.texts === base.texts, `Escape, Escape: back to walking, nothing left drawn (top ${await top()}, drawn ${base.drawn} -> ${after.drawn}, texts ${base.texts} -> ${after.texts})`);

  // 2. No line twice: the crypt's quest in hand, its words ARE the line for now: no "Where I am" page, and the words once on the screen
  await g.ev(`const s = __main.engine.state; s.flags = ['morning']; s.quests = {'the-restless-crypt': {stage: 1, done: false}, 'lost-things': {stage: 4, done: true}}; s.notes = {};`);
  await openJournal();
  const crypt = textOf('the-restless-crypt', 'stage:the-restless-crypt:1');
  const first = crypt.split(' ').slice(0, 4).join(' ');
  tx = await texts();
  T.must(tx.filter((t) => t.startsWith(first)).length === 1, `the crypt's words are on the screen once (rows starting "${first}": ${tx.filter((t) => t.startsWith(first)).length})`);
  T.must(JSON.stringify(await faces()) === JSON.stringify([quest('the-restless-crypt').giver, quest('lost-things').giver]) && await heading() === quest('the-restless-crypt').name,
    `no "Where I am" page: the faces are the crypt's giver and Orwyn, on the crypt (got ${await faces()}, "${await heading()}")`);
  await shot('crypt');
  await closeAll();

  // 3. Keys while the faces load are ignored: with slow pictures, Right, Right and Escape pressed at once leave one page drawn, and
  //    Escape afterwards closes it with nothing left behind.
  await g.ev(`const s = __main.engine.state; s.flags = ['morning']; s.quests = {'cellar-rats': {stage: 1, done: false}, 'lost-things': {stage: 4, done: true}}; s.notes = {};`);
  await settle();
  await keys('Enter'); await g.waitFor('__main.engine.input.top().name === "page:menu"', 3000);
  await keys('ArrowDown', 'ArrowDown', 'ArrowDown');
  await g.ev(`const e = __main.engine; const load0 = e.screen.loadImage.bind(e.screen); window.__load0 = load0;
    e.screen.loadImage = (k, u) => new Promise((r) => setTimeout(r, 250)).then(() => load0(k, u));`);
  await keys('Space'); await g.waitFor('__main.engine.input.top().name === "page:journal"', 3000); await g.wait(2000);
  for (const k of ['ArrowRight', 'ArrowRight', 'Escape']) await g.press(k);
  await g.wait(1500);
  T.must(await top() === 'page:journal', `keys pressed while the page draws are ignored: the journal is still open (top ${await top()})`);
  const heads = (await drawn()).filter((d) => d.x === L.heading.at[0] && d.y === L.heading.at[1]);
  T.must(heads.length === 1, `one page on the screen, not two drawn over each other (headings ${JSON.stringify(heads.map((h) => h.s))})`);
  await g.ev('__main.engine.screen.loadImage = window.__load0;');
  await closeAll(); await g.wait(500);
  after = await count();
  T.must(await top() === 'walk' && after.drawn === base.drawn && after.texts === base.texts, `closed afterwards: nothing left drawn (drawn ${base.drawn} -> ${after.drawn}, texts ${base.texts} -> ${after.texts})`);
  T.must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (e) { T.must(false, 'threw: ' + (e && e.stack || e)); }
finally { await g.close(); clearTimeout(dog); }
T.end();
