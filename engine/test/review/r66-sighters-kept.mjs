// Review 66 (engine audit B3, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"):
// (a) A foe in sight who never came is not used up. systems/triggers.js marked a `once` trigger used when it was queued; approach
//     returns early when the person is not there. Two acolytes see the cell (10,35) of the Catacombs on one step; the first fight is
//     lost, Rowan wakes at home, the second's approach finds nobody, and before the fix its trigger was spent for good (Chapter 1 has
//     13 such triggers). Now it is marked used only when it plays, with the person there.
// (b) No path beside Rowan does not lock the screen. walk.approach called actors.walkBeside with no try: "no path" was thrown through
//     the drain, afterScript and press, the trigger spent, refresh and fade-in skipped; on an `enter` approach (approach-maren) the
//     screen stayed black. Now the talk plays from where they stand. walkBeside is made to fail (a set-up: no map today lacks a path).
// The real game (_game.mjs).
import { openReal } from './_game.mjs';
const g = await openReal();
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const st = () => g.ev("const e=__main.engine; return JSON.stringify({top:e.input.top().name, map:e.map.current().id, black:e.fx.isBlack(), used:e.state.used||[], talk:!!window.__game.dialogueOpen})");

// (b)
let s;
await g.ev(`const e = __main.engine; e.state.flags = e.state.flags.filter((f) => f !== 'left-for-thornwood'); e.state.flags.push('morning');
  __game.actions.setQuest('the-restless-crypt', 0); e.state.used = (e.state.used || []).filter((id) => id !== 'approach-maren');
  const wb = e.actors.walkBeside; e.actors.walkBeside = async function () { window.__r66wb = true; e.actors.walkBeside = wb; throw new Error('no path beside rowan'); };
  window.__r66 = 'going'; e.walk.enter('maren-cottage#door', 'brindlemere').then(() => { window.__r66 = 'ok'; }, (x) => { window.__r66 = 'threw: ' + x.message; });
  return 1;`);
let talked = false;
for (let i = 0; i < 40; i++) {
  await g.wait(500);
  s = JSON.parse(await st());
  if (s.talk) { talked = true; await g.press('Space'); continue; }
  if (s.map === 'maren-cottage' && s.top === 'walk' && !s.black && (await g.ev('return window.__r66;')) !== 'going') break;
}
must(await g.ev('return !!window.__r66wb;'), 'her approach tried to walk up beside him (maren there: ' + (await g.ev(`return !!__main.engine.actors.where('elder-maren');`)) + ')');
must(talked, "Maren's talk plays though she cannot walk up beside him");
must((await g.ev('return window.__r66;')) === 'ok', 'entering the cottage ends without a throw (' + (await g.ev('return window.__r66;')) + ')');
s = JSON.parse(await st());
must(!s.black && s.top === 'walk', 'the screen is not left black and the walk is back (' + JSON.stringify({ black: s.black, top: s.top }) + ')');
must(s.used.includes('approach-maren'), 'her approach played, so it is used');

// (a)
await g.ev(`__main.engine.state.flags.push('left-for-thornwood'); __game.actions.setQuest('the-restless-crypt', 4); return 1;`);
await g.ev(`__main.engine.walk.enter({map: 'catacombs', x: 10, y: 37, facing: 'up'}, null); return 1;`);
await g.wait(2500);
for (let i = 0; i < 6; i++) { if (JSON.parse(await st()).top === 'walk') break; await g.press('Space'); await g.wait(700); }
const queued = await g.ev(`const e=__main.engine; const m=e.map.current(); e.triggers.fire('reach', {map: 'catacombs', x: 10, y: 35, cellOf: (n) => m.spots[n] || null}); return e.triggers.waiting();`);
must(queued === 2, 'both acolytes see the cell (queued ' + queued + ')');
await g.ev(`__game.actions.forceDefeat('hand'); __main.engine.triggers.drain(); return 1;`);
for (let i = 0; i < 60; i++) { await g.wait(800); s = JSON.parse(await st()); if (s.map === 'rowan-house' && s.top === 'walk' && i > 5) break; await g.press('Space'); }
must(s.map === 'rowan-house', 'he wakes at home');
const spent = s.used.filter((id) => /^cat-aco-[12]-sees$/.test(id));
must(spent.length === 1, 'only the acolyte who came is used up (used: ' + JSON.stringify(spent) + ')');
// back in the Catacombs, the one who never came sees him again
await g.ev(`__main.engine.walk.enter({map: 'catacombs', x: 10, y: 37, facing: 'up'}, null); return 1;`);
await g.wait(2500);
for (let i = 0; i < 6; i++) { if (JSON.parse(await st()).top === 'walk') break; await g.press('Space'); await g.wait(700); }
const again = await g.ev(`const e=__main.engine; const m=e.map.current(); e.triggers.fire('reach', {map: 'catacombs', x: 10, y: 35, cellOf: (n) => m.spots[n] || null}); const n = e.triggers.waiting(); return n;`);
must(again >= 1, 'back in the Catacombs the other acolyte sees him again (queued ' + again + ')');
await g.ev(`__game.actions.forceDefeat('hand'); __main.engine.triggers.drain(); return 1;`);
for (let i = 0; i < 60; i++) { await g.wait(800); s = JSON.parse(await st()); if (s.map === 'rowan-house' && s.top === 'walk' && i > 5) break; await g.press('Space'); }

must(g.errors.length === 0, 'no page errors: ' + g.errors.join(' | '));
await g.close();
console.log(ok ? 'PASS r66-sighters-kept' : 'FAIL r66-sighters-kept');
process.exit(ok ? 0 : 1);
