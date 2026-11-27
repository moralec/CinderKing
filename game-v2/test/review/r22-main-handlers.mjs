// Review 5 (talk), r22: main.js's handler table in the real game (headless Chromium, game-v2's own data): Rowan placed, walked or
// turned by a script is where the state says he is (the night scene's bed and bedside); travel takes its facing from the step; the
// bookshelf's `open` is a placeholder until the pages come, not an "unknown command" error; and, the shield picked up, its cell is
// free. Run from the build folder: node test/review/r22-main-handlers.mjs
import {harness} from './_lib.mjs';
import {openReal} from './_game.mjs';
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
  // the bookshelf, with real keys: A, then A on the first book
  await g.ev(`const e = __main.engine; await e.walk.enter('rowan-house#door', null); await e.actors.put('rowan', 4, 3, 'up'); e.state.at = {map: 'rowan-house', x: 4, y: 3, facing: 'up'}; return 1;`);
  await g.idle();
  await g.press('Space'); await g.wait(400);
  const t = await g.texts();
  T.must(t.includes('Which book?'), `A on the bookshelf asks which book (texts ${JSON.stringify(t)})`);
  await g.press('Space'); await g.wait(500);
  T.must(await g.ev(`return __game.mode;`) === 'walk' && !g.errors.some((x) => /unknown command/.test(x)), `picking a book does not throw "unknown command: open" (errors ${JSON.stringify(g.errors)})`);
  // the shield picked up: its cell is free
  await g.ev(`const e = __main.engine; await e.walk.enter('brindlemere#rowan', null); await __game.actions.setQuest('lost-things', 1);
    await e.actors.put('rowan', 29, 30, 'up'); e.state.at = {map: 'brindlemere', x: 29, y: 30, facing: 'up'}; return 1;`);
  await g.idle();
  for (let i = 0; i < 5; i++) {
    await g.press('Space'); await g.wait(400);
    if (await g.ev(`return __main.engine.state.quests['lost-things'].stage === 2 && __game.mode === 'walk';`)) break;
  }
  T.must(await g.ev(`return __main.engine.state.quests['lost-things'].stage;`) === 2, 'A on the shield finds it (stage 2)');
  T.must(await g.ev(`return __game.blocked(29, 29);`) === false, 'and its cell is no longer blocked by a thing nobody can see');
  T.must(g.errors.length === 0, `no errors in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (e) { T.must(false, 'threw: ' + (e && e.message)); }
finally { if (g) await g.close(); clearTimeout(dog); }
T.end();
