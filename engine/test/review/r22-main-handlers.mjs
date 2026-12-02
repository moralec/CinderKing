// Review 5 (talk), r22: main.js's handler table in the real game (headless Chromium, the engine's own data): Rowan placed, walked or
// turned by a script is where the state says he is (the night scene's bed and bedside); travel takes its facing from the step; the
// bookshelf's `open` is a placeholder until the pages come, not an "unknown command" error; and, the shield picked up, its cell is
// free. Run from the build folder: node test/review/r22-main-handlers.mjs
import {harness} from './_lib.mjs';
import {openReal} from './_game.mjs';
import fs from 'node:fs';
// the shield's cell: the `reeds` spot of Brindlemere's map file (it moves when the map is redone), and a walkable cell beside it to
// stand on, facing it (27 Nov: the spot moved 29,29 -> 28,30 so the over layer's reeds no longer hide the shield)
const BM = JSON.parse(fs.readFileSync(new URL('../../data/maps/brindlemere.tmj', import.meta.url), 'utf8'));
const SPOT = BM.layers.find((l) => l.name === 'places').objects.find((o) => o.type === 'spot' && o.name === 'reeds');
const SX = Math.floor(SPOT.x / BM.tilewidth), SY = Math.floor(SPOT.y / BM.tileheight);
const WALK = BM.layers.find((l) => l.name === 'walk').data;
const [STX, STY, SDIR] = [[0, 1, 'up'], [-1, 0, 'right'], [1, 0, 'left'], [0, -1, 'down']]
  .map(([dx, dy, d]) => [SX + dx, SY + dy, d]).find(([x, y]) => WALK[y * BM.width + x] === 1);
const T = harness('r22-main-handlers');
const dog = setTimeout(() => { console.log('FAIL r22-main-handlers: took too long'); process.exit(1); }, 90000);
let g = null;
try {
  g = await openReal();
  await g.idle(10000);
  const sameAt = (r) => r.p.x === r.w.x && r.p.y === r.w.y && r.p.facing === r.w.facing && r.p.map === r.map;
  const where = `return {p: __game.player, w: __main.engine.actors.where('rowan'), map: __main.engine.map.current().id};`;
  let r = await g.ev(`const e = __main.engine; await e.walk.enter('rowan-house#door', null);
    await e.runner.run([{place: 'rowan', at: 'rowan-house#bedside', facing: 'down'}]); ${where}`);
  T.must(sameAt(r) && r.w.x === 3 && r.w.y === 4, `place moves Rowan in the state too (player ${JSON.stringify(r.p)}, sprite ${JSON.stringify(r.w)})`);
  r = await g.ev(`await __main.engine.runner.run([{move: 'rowan', path: ['right']}, {face: 'rowan', dir: 'up'}]); ${where}`);
  T.must(sameAt(r) && r.w.x === 4 && r.w.facing === 'up', `move and face do too (player ${JSON.stringify(r.p)}, sprite ${JSON.stringify(r.w)})`);
  r = await g.ev(`await __main.engine.runner.run([{travel: 'brindlemere#rowan', facing: 'left'}]); ${where}`);
  T.must(sameAt(r) && r.map === 'brindlemere' && r.w.facing === 'left', `travel turns Rowan to the step's facing (player ${JSON.stringify(r.p)}, sprite ${JSON.stringify(r.w)})`);
  // the bookshelf, with real keys: A opens the shelf page (card V2BR: no "Which book?" box), A the first book, B back to the shelf, B
  await g.ev(`const e = __main.engine; await e.walk.enter('rowan-house#door', null); await e.actors.put('rowan', 4, 3, 'up'); e.state.at = {map: 'rowan-house', x: 4, y: 3, facing: 'up'}; return 1;`);
  await g.idle();
  await g.press('Space'); await g.wait(400);
  const t = await g.texts();
  // card V2IP: the shelf inline, its title THE BOOKSHELF (texts.book.shelf); an open book shows its pages, no shelf title, no keys line
  const SHELF = await g.ev(`return __main.engine.content.texts.book.shelf;`);
  T.must(t.includes(SHELF) && await g.ev(`return __game.mode;`) === 'page:book', `A on the bookshelf opens the shelf page (texts ${JSON.stringify(t)})`);
  await g.press('Space'); await g.wait(500);
  const bk = await g.texts();
  const CUR = await g.ev(`return __main.engine.content.texts.book.cursor;`);
  T.must(!bk.includes(SHELF) && !bk.includes(CUR) && bk.some((x) => /Child's History/.test(x)) && !bk.some((x) => /B: close|B back/.test(x)), `A on the shelf opens the first book (texts ${JSON.stringify(bk.slice(0, 6))})`);
  // since card v2-m4-a (step 699) `open` is the real page: the book opens, and B closes it back to the map
  T.must(await g.ev(`return __game.mode;`) === 'page:book' && !g.errors.some((x) => /unknown command/.test(x)), `picking a book opens it, no "unknown command: open" (mode ${await g.ev(`return __game.mode;`)}, errors ${JSON.stringify(g.errors)})`);
  await g.press('Escape'); await g.wait(500);
  T.must((await g.texts()).includes(SHELF), 'B closes the book back to the shelf');
  await g.press('Escape'); await g.wait(500);
  T.must(await g.ev(`return __game.mode;`) === 'walk', `B on the shelf closes it, back on the map (mode ${await g.ev(`return __game.mode;`)})`);
  // the shield picked up: its cell is free
  await g.ev(`const e = __main.engine; await e.walk.enter('brindlemere#rowan', null); await __game.actions.setQuest('lost-things', 1);
    await e.actors.put('rowan', ${STX}, ${STY}, '${SDIR}'); e.state.at = {map: 'brindlemere', x: ${STX}, y: ${STY}, facing: '${SDIR}'}; return 1;`);
  await g.idle();
  for (let i = 0; i < 5; i++) {
    await g.press('Space'); await g.wait(400);
    if (await g.ev(`return __main.engine.state.quests['lost-things'].stage === 2 && __game.mode === 'walk';`)) break;
  }
  T.must(await g.ev(`return __main.engine.state.quests['lost-things'].stage;`) === 2, 'A on the shield finds it (stage 2)');
  T.must(await g.ev(`return __game.blocked(${SX}, ${SY});`) === false, 'and its cell is no longer blocked by a thing nobody can see');
  T.must(g.errors.length === 0, `no errors in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (e) { T.must(false, 'threw: ' + (e && e.message)); }
finally { if (g) await g.close(); clearTimeout(dog); }
T.end();
