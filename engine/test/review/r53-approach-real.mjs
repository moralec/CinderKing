// r53: people who spot Rowan and come to him (docs/designs/npc-approach/DESIGN.md, approved 2 Dec). Real game, headless Chromium, keys
// only for Rowan. Three: Orwyn (a `reach` trigger near the pond bench before the search: a "!" over him, he walks up beside Rowan and
// both face each other, his talk opens with no A, the search starts, and he walks to the water's edge, brindlemere#orwyn-shore); Pella
// (near the well while her mission waits: the same, then she walks to the Kettle's door and is gone from Brindlemere); Maren (an
// `enter` trigger: in the morning, into her cottage, she comes to the door and goes back to her desk). Each happens once.
// Run from engine/: node test/review/r53-approach-real.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r53-approach-real');
const dog = setTimeout(() => { console.log('FAIL review-r53-approach-real: no answer in 150 s'); process.exit(1); }, 150000);
const g = await openReal();
const where = (who) => g.ev(`const w = __main.engine.actors.where('${who}'); return w && {x: w.x, y: w.y, facing: w.facing};`);
const near = (a, b) => !!a && !!b && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
const facesAt = (a, b) => a.facing === (a.x < b.x ? 'right' : a.x > b.x ? 'left' : a.y < b.y ? 'down' : 'up');
const open = () => g.ev('return !!window.__game.dialogueOpen;');
// one arrow, then watch for the "!" over the person and the talk box opening by itself
async function spot(who, arrow) {
  await g.press(arrow);
  let bang = false;
  for (let i = 0; i < 60 && !(await open()); i++) {
    if (!bang) {
      bang = await g.ev(`return __main.engine.text.drawn().some((t) => t.layer === 'light' && t.text === '!');`);
      if (bang && process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-${who}-bang.png`);
    }
    await g.wait(50);
  }
  const talking = await open();
  if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-${who}-talk.png`);
  const p = await where(who), h = await where('rowan');
  return { bang, talking, p, h };
}
async function closeTalk() {
  for (let i = 0; i < 40 && (await open()); i++) { await g.press('Space'); await g.wait(250); }
  await g.idle(8000);
}
try {
  // 1. Orwyn: Rowan six steps north of the bench (10,26), then one step down: within 5
  await g.ev(`const e = __main.engine; e.actors.put('rowan', 10, 20, 'down'); return 1;`);
  let r = await spot('orwyn', 'ArrowDown');
  T.must(r.bang, 'Orwyn: a "!" shows over him first');
  T.must(r.talking, 'Orwyn: his talk opens with no A');
  T.must(near(r.p, r.h) && facesAt(r.p, r.h) && facesAt(r.h, r.p), `Orwyn walked up beside Rowan and they face each other (Orwyn ${JSON.stringify(r.p)}, Rowan ${JSON.stringify(r.h)})`);
  await closeTalk();
  const stage = await g.ev(`return (__main.engine.state.quests['lost-things'] || {}).stage;`);
  T.must(stage >= 1, `the talk was his hand-over: the search is on (stage ${stage})`);
  const shore = await g.ev(`const c = __main.engine.map.current().spots['orwyn-shore']; return c && {x: c.x, y: c.y};`);
  let o = await where('orwyn');
  T.must(o && shore && o.x === shore.x && o.y === shore.y, `afterwards he stands at the water's edge (at ${JSON.stringify(o)}, the spot ${JSON.stringify(shore)})`);
  await g.press('ArrowUp'); await g.wait(200); await g.idle(4000);
  await g.press('ArrowDown'); await g.wait(200); await g.idle(4000);
  T.must(!(await open()), 'Orwyn: once only (stepping near again opens nothing)');

  // 2. Pella: her mission waiting (stage 0), Rowan six steps south of the well spot (39,25), one step up
  await g.ev(`const e = __main.engine; e.state.quests['cellar-rats'] = {stage: 0}; await e.walk.refresh(); e.actors.put('rowan', 39, 31, 'up'); return 1;`);
  T.must(!!(await where('pella-thrushcombe')), 'Pella waits by the well while her mission is at stage 0');
  r = await spot('pella-thrushcombe', 'ArrowUp');
  T.must(r.bang && r.talking, `Pella: a "!" and her talk opens with no A (bang ${r.bang}, talking ${r.talking})`);
  T.must(near(r.p, r.h) && facesAt(r.p, r.h), `Pella walked up beside Rowan, facing him (${JSON.stringify(r.p)}, Rowan ${JSON.stringify(r.h)})`);
  await closeTalk();
  const ps = await g.ev(`return (__main.engine.state.quests['cellar-rats'] || {}).stage;`);
  T.must(ps >= 1, `her talk gave the mission (stage ${ps})`);
  T.must(!(await where('pella-thrushcombe')), 'then she walked off to the Kettle and is gone from Brindlemere');

  // 3. Maren: the morning, the crypt mission at stage 0; into her cottage
  await g.ev(`const e = __main.engine; if (!e.state.flags.includes('morning')) e.state.flags.push('morning'); e.state.quests['the-restless-crypt'] = {stage: 0};
    e.walk.enter('maren-cottage#door', 'brindlemere'); return 1;`);
  let bang = false;
  for (let i = 0; i < 100 && !(await open()); i++) {
    if (!bang) bang = await g.ev(`return __main.engine.text.drawn().some((t) => t.layer === 'light' && t.text === '!');`);
    await g.wait(50);
  }
  const m = await where('elder-maren'), h = await where('rowan');
  T.must(bang && (await open()), `Maren: a "!" and her talk opens as Rowan comes in (bang ${bang})`);
  T.must(near(m, h), `Maren came to Rowan at the door (${JSON.stringify(m)}, Rowan ${JSON.stringify(h)})`);
  await closeTalk();
  const desk = await g.ev(`const c = __main.engine.map.current().spots['maren-desk']; return c && {x: c.x, y: c.y};`);
  const m2 = await where('elder-maren');
  T.must(m2 && desk && m2.x === desk.x && m2.y === desk.y, `then she went back to her desk (at ${JSON.stringify(m2)}, desk ${JSON.stringify(desk)})`);
  T.must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
