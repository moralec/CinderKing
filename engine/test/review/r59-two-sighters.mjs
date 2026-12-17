// Review 59 (12 Dec): two foes in sight queued on one step, and the first fight lost. Before the fix walk.approach ended with
// afterScript(), which drained the trigger queue from inside the drain playing it: it awaited itself, so Rowan woke at home on a black
// screen with the second approach still queued and the keys dead (found by a code review, reproduced, fixed in walk.js and defeat.js).
// The real game in headless Chromium (_game.mjs): the Catacombs' acolytes aco-1 (9,33) and aco-2 (11,33) both see the cell (10,35).
import { openReal } from './_game.mjs';
const g = await openReal();
const st = () => g.ev("const e=__main.engine; const h=e.actors.where(e.content.cast.hero.id); return JSON.stringify({top:e.input.top().name, map:e.map.current().id, at:h&&[h.x,h.y], black:e.fx.isBlack(), waiting:e.triggers.waiting()})");
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
await g.ev(`__main.engine.state.flags.push('left-for-thornwood'); __game.actions.setQuest('the-restless-crypt', 4); return 1;`);
await g.ev(`__main.engine.walk.enter({map: 'catacombs', x: 10, y: 37, facing: 'up'}, null); return 1;`);
await g.wait(2500);
for (let i = 0; i < 6; i++) { if (JSON.parse(await st()).top === 'walk') break; await g.press('Space'); await g.wait(700); }
const queued = await g.ev(`const e=__main.engine; const m=e.map.current(); e.triggers.fire('reach', {map: 'catacombs', x: 10, y: 35, cellOf: (n) => m.spots[n] || null}); return e.triggers.waiting();`);
must(queued === 2, 'both acolytes see the cell (queued ' + queued + ')');
await g.ev(`__game.actions.forceDefeat('hand'); __main.engine.triggers.drain(); return 1;`);
let s;
for (let i = 0; i < 60; i++) { await g.wait(800); s = JSON.parse(await st()); if (s.map === 'rowan-house' && s.top === 'walk' && i > 5) break; await g.press('Space'); }
must(s.map === 'rowan-house', 'he wakes at home');
must(!s.black, 'the screen is not black at home');
must(s.waiting === 0, 'nothing is left queued (the second acolyte is on another map)');
for (const k of ['ArrowDown', 'ArrowDown']) { await g.press(k); await g.wait(600); }
const after = JSON.parse(await st());
must(after.at[0] !== 3 || after.at[1] !== 4, 'the keys move him');
must(g.errors.length === 0, 'no page errors: ' + g.errors.join(' | '));
await g.close();
console.log(ok ? 'PASS r59-two-sighters' : 'FAIL r59-two-sighters');
process.exit(ok ? 0 : 1);
