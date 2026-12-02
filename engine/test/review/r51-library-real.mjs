// r51: Orwyn's house, the library, and the deeper talks (the author, 28 Nov: "Big library at his home, an area we should create and
// wired with more books"; "[Tell me about my father] ... then that changes to 'I am curious about the Wardens'"; wired, to review).
// Real game, headless Chromium, keys only where Rowan walks. Run from game-v2/: node test/review/r51-library-real.mjs
// 1. the arrow into Brindlemere's orwyn door leads into orwyn-house at 8,9; Rowan walks to the west shelf: A opens the shelf page with
//    "The Night Watch of Highmarrow" and "Herbs of the Greenway", A opens the first book, B back, B closed; then to the oak shield: A
//    draws its words (story/drafts/ORWYN-HOUSE.md, from the pack).
// 2. after Lost Things, with "Tell me about my father" asked: Orwyn's answers offer "I'm curious about the Wardens".
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r51-library-real');
const dog = setTimeout(() => { console.log('FAIL review-r51-library-real: no answer in 150 s'); process.exit(1); }, 150000);
const g = await openReal();
const where = () => g.ev('return {...window.__game.player};');
const key = async (k) => { await g.press(k); await g.wait(60); await g.idle(4000); };
const squash = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const ARROW = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const walk = async (steps) => { for (const [d, n] of steps) for (let i = 0; i < n; i++) await key(ARROW[d]); return where(); };
try {
  const dir = await g.ev(`const e = __main.engine; await e.walk.enter('brindlemere#orwyn', null);
    const d = e.map.current().doors['orwyn']; return d.y < d.out.y ? 'up' : d.y > d.out.y ? 'down' : d.x < d.out.x ? 'left' : 'right';`);
  await key(ARROW[dir]);
  await g.waitFor(`window.__game.player && window.__game.player.map === 'orwyn-house' && window.__game.idle`, 6000);
  let p = await where();
  T.must(p.map === 'orwyn-house' && p.x === 8 && p.y === 9, `the arrow ${dir} into Brindlemere's orwyn door leads into orwyn-house at 8,9 (at ${JSON.stringify(p)})`);
  if (p.map === 'orwyn-house') {
    p = await walk([['left', 6], ['up', 5]]); await key('ArrowUp'); p = await where();
    T.must(p.x === 2 && p.y === 4 && p.facing === 'up', `Rowan at the west shelf, 2,4 facing up (at ${JSON.stringify(p)})`);
    await g.press('Space'); await g.wait(500);
    const t = (await g.texts()).join(' ');
    T.must(await g.ev('return __game.mode;') === 'page:book' && t.includes('The Night Watch of Highmarrow') && t.includes('Herbs of the Greenway'),
      `A on the west shelf opens the shelf page with its two books (mode ${await g.ev('return __game.mode;')}, texts ${JSON.stringify(t.slice(0, 200))})`);
    await g.press('Space'); await g.wait(500);
    { const bk = await g.texts(); const SHELF = await g.ev('return __main.engine.content.texts.book.shelf;');   // card V2IP: no keys line
      T.must(!bk.includes(SHELF) && bk.some((x) => /Night Watch/.test(x)) && !bk.some((x) => /B: close/.test(x)), `A opens the first book (texts ${JSON.stringify(bk.slice(0, 4))})`); }
    if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-book.png`);
    await g.press('Escape'); await g.wait(500); await g.press('Escape'); await g.wait(500); await g.idle(4000);
    await g.waitFor(`window.__game.mode === 'walk' && window.__game.idle`, 4000);
    T.must(await g.ev('return __game.mode;') === 'walk', `B, B: back on the map (mode ${await g.ev('return __game.mode;')})`);
    p = await walk([['down', 4], ['right', 6], ['up', 5], ['left', 2]]); await key('ArrowUp'); p = await where();
    T.must(p.x === 6 && p.y === 3 && p.facing === 'up', `Rowan under the oak shield, 6,3 facing up (at ${JSON.stringify(p)})`);
    const want = await g.ev(`const t = __main.engine.content.pack.things.find((x) => x.id === 'orwyn-shield'); const pg = t && (t.says[0].pages ? t.says[0].pages[0] : t.says[0].do.find((d) => d.say).say[0]); return pg && (pg.text || pg);`);
    await g.press('Space'); await g.wait(500);
    const box = await g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'box').map((t) => t.text).join(' ');`);
    T.must(!!want && squash(box).includes(squash(want).slice(0, 24)), `A at the shield draws its words (box: ${JSON.stringify(box.slice(0, 120))})`);
    if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-shield.png`);
    for (let i = 0; i < 8 && (await g.ev('return !!window.__game.dialogueOpen;')); i++) { await g.press('Space'); await g.wait(200); }
    await g.idle(4000);
  }
  // 2. the chain: after Lost Things, father asked -> the Wardens are on offer
  const ok = await g.ev(`const e = __main.engine; await e.walk.enter('brindlemere#pond-bench', null).catch(() => null);
    await __game.actions.setQuest('lost-things', 'done'); if (!e.state.flags.includes('asked-father')) e.state.flags.push('asked-father');
    await e.walk.refresh(); const o = e.actors.where('orwyn'); if (!o) return null;
    for (const [dx, dy, f] of [[0, 1, 'up'], [1, 0, 'left'], [-1, 0, 'right'], [0, -1, 'down']]) { const x = o.x + dx, y = o.y + dy;
      if (!e.map.solid(x, y) && !e.actors.at(x, y)) { await e.actors.put('rowan', x, y, f); e.state.at = {map: e.map.current().id, x, y, facing: f}; return {x, y}; } }
    return null;`);
  T.must(!!ok, 'set-up: Rowan beside Orwyn, Lost Things done, father asked');
  if (ok) {
    await g.idle(); let seen = '';
    for (let i = 0; i < 8; i++) { await g.press('Space'); await g.wait(350); seen += ' ' + (await g.texts()).join(' '); if (/curious about the Wardens/.test(seen)) break; }
    T.must(/curious about the Wardens/.test(seen), `Orwyn's answers offer "I'm curious about the Wardens" (seen ${JSON.stringify(seen.slice(-240))})`);
    if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-wardens.png`);
  }
  T.must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
