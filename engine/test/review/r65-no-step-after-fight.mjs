// Review 65 (engine audit B2, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): no step of his own after a fight.
// walk.js keeps an arrow pressed mid-step in `pending` and replayed it at the end of press without looking at `fought`; in the tall
// grass nearly every step has one (the 150 ms repeat is shorter than the 180 ms step), so after a fight from that step Rowan took one
// more step himself, and could roll another fight. Same after a foe in sight came to him.
// The real game (_game.mjs): Rowan armed in Thornwood's tall grass (zone `wild`); the next encounter roll is made to come up (the
// world's dice: engine.rng.chance once true, a set-up), the arrow is held through the step (a repeat lands mid-step), the fight is
// won (the hook's winBattle), its pages read: he stands on the cell where the fight began, one step from where he started.
import { openReal } from './_game.mjs';
const g = await openReal();
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
await g.ev(`const e = __main.engine; e.state.flags.push('left-for-thornwood'); __game.actions.setQuest('the-restless-crypt', 2);
  __game.actions.addItem('rapier'); __game.actions.equip('rapier'); return 1;`);
const hero = async () => JSON.parse(await g.ev(`const e = __main.engine, h = e.actors.where(e.content.cast.hero.id); return JSON.stringify([h.x, h.y, e.map.current().id]);`));
const walkIdle = 'window.__game.mode === "walk" && window.__game.idle && !window.__game.dialogueOpen';
const settle = async () => { for (let i = 0; i < 30 && !(await g.ev('return ' + walkIdle + ';')); i++) {
  if (await g.ev('return !!(window.__game.battle && window.__game.battle.arena);')) await g.ev('__game.actions.winBattle(); return 1;');
  else await g.press((await g.ev('return !!window.__game.dialogueOpen || /^page:cover/.test(window.__game.mode || "");')) ? 'Space' : 'Escape');   // a cover closes on A only
  await g.wait(400); } };
// a cell of the tall grass with grass to its right that he can walk on
const cells = JSON.parse(await g.ev(`const e = __main.engine; await e.map.load('thornwood'); const out = [];
  for (const z of e.map.current().zones.wild || []) for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x + 2 <= z.x1; x++)
    if (!e.map.solid(x, y) && !e.map.solid(x + 1, y) && !e.map.solid(x + 2, y)) out.push([x, y]);
  return JSON.stringify(out);`));
let start = null;
for (const [x, y] of cells.slice(0, 6)) {
  await g.ev(`__main.engine.walk.encounters(false); __main.engine.walk.enter({map: 'thornwood', x: ${x}, y: ${y}, facing: 'right'}, null).catch(() => {}); return 1;`);
  await g.wait(1200); await settle();
  const p = await hero();
  if (p[2] !== 'thornwood' || p[0] !== x || p[1] !== y) continue;
  await g.press('ArrowRight', 60); await g.wait(500); await settle();
  const q = await hero();
  if (q[0] === x + 1 && q[1] === y) { await g.press('ArrowLeft', 60); await g.wait(500); await settle(); if ((await hero())[0] === x) { start = [x, y]; break; } }
}
must(start, 'a walkable cell of the tall grass with grass to its right');
if (start) {
  // the next roll comes up: the fight starts after the step (a set-up of the world's dice, once)
  await g.ev(`const e = __main.engine, c = e.rng.chance; e.rng.chance = function () { e.rng.chance = c; return true; }; e.walk.encounters(true); return 1;`);
  await g.D.keyDown(g.page, 'ArrowRight'); await g.wait(240); await g.D.keyUp(g.page, 'ArrowRight');   // a repeat at 150 ms, mid-step
  const fought = await g.waitFor('!!(window.__game.battle && window.__game.battle.arena)', 10000);
  must(fought, 'the fight starts after the step');
  await g.ev('__main.engine.walk.encounters(false); return 1;');
  // won once the fight is up (past its intro: the arena has stepped), then its pages read; the fight must be over before he is read
  await g.waitFor('!!(window.__game.battle && window.__game.battle.arena && window.__game.battle.arena.steps > 0)', 15000);
  await g.wait(500); await g.ev('__game.actions.winBattle(); return 1;');
  // the first fight's (i) help is a talk box: read with A
  for (let i = 0; i < 40 && (await g.ev('return !!window.__game.battle.active;')); i++) { if (await g.ev('return !!window.__game.dialogueOpen;')) await g.press('Space'); await g.wait(400); }
  const over = await g.ev('return !window.__game.battle.active;');
  must(over, 'the fight ends when won (' + await g.ev("const b = window.__game.battle; return JSON.stringify({mode: window.__game.mode, active: b.active, result: b.result, help: b.arena && b.arena.help, steps: b.arena && b.arena.steps, over: b.arena && b.arena.over});") + ')');
  await g.wait(800); await settle(); await g.wait(800);
  const end = await hero();
  must(end[0] === start[0] + 1 && end[1] === start[1], `after the fight he stands where it began, ${start[0] + 1},${start[1]} (at ${end[0]},${end[1]})`);
}
must(g.errors.length === 0, 'no page errors: ' + g.errors.join(' | '));
await g.close();
console.log(ok ? 'PASS r65-no-step-after-fight' : 'FAIL r65-no-step-after-fight');
process.exit(ok ? 0 : 1);
