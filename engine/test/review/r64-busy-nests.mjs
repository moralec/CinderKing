// Review 64 (engine audit B1, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the walk stays busy while a script
// it started is running, even when the script travels. walk.enter() set `_busy = false` in its finally; run inside a press's script
// (the rope down the Catacombs' shaft: fade out, travel to sunken-room#foot, fade in), it cleared the outer press's busy, so during
// the rest of the script and afterScript's fade-in a held arrow started steps, and the 150 ms repeats then started steps inside
// 180 ms steps for as long as the arrow was held (a jerky, faster walk; A and Start taken mid-step).
// The real game (_game.mjs): Rowan by the shaft with the rope, A, Yes, the arrow held down from then on; every frame, while the
// press's script runs, walk.busy() must be true; after it, the held arrow walks at no more than one cell per step time.
import { openReal } from './_game.mjs';
const g = await openReal();
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
await g.ev(`const e = __main.engine; e.state.flags.push('left-for-thornwood'); __game.actions.setQuest('the-restless-crypt', 4);
  __game.actions.addItem('rope-hempen-50-feet'); e.walk.encounters(false); return 1;`);
// a side of the shaft (catacombs#shaft) where A on it opens the rope's choice
const sides = [[0, 1, 'up'], [0, -1, 'down'], [1, 0, 'left'], [-1, 0, 'right']];
let found = null;
for (const [dx, dy, facing] of sides) {
  const r = await g.ev(`const e = __main.engine; await e.map.load('catacombs'); const s = e.map.current().spots.shaft;
    window.__r64enter = 'going'; e.walk.enter({map: 'catacombs', x: s.x + ${dx}, y: s.y + ${dy}, facing: '${facing}'}, null)
      .then(() => { window.__r64enter = 'ok'; }, (err) => { window.__r64enter = 'no: ' + err.message; });
    return 1;`);
  for (let i = 0; i < 20 && (await g.ev('return window.__r64enter;')) === 'going'; i++) { if (await g.ev('return !!window.__game.dialogueOpen;')) await g.press('Space'); await g.wait(400); }
  if ((await g.ev('return window.__r64enter;')) !== 'ok') continue;
  for (let i = 0; i < 10 && !(await g.ev('return window.__game.mode === "walk" && window.__game.idle && !window.__game.dialogueOpen;')); i++) { await g.press('Space'); await g.wait(400); }
  await g.press('Space'); await g.wait(700);
  if (await g.ev(`return __main.engine.text.drawn().some((t) => /Tie the rope/.test(t.text));`)) { found = [dx, dy, facing]; break; }
  for (let i = 0; i < 6 && (await g.ev('return !!window.__game.dialogueOpen;')); i++) { await g.press('Escape'); await g.wait(300); }
}
must(found, 'A by the shaft opens "Tie the rope and climb down?"');
if (found) {
  // watch every frame: the walk mode's busy while the runner runs (the press's script) or the screen is black
  await g.ev(`const e = __main.engine, G = e.screen.scene.game; window.__r64 = { bad: 0, frames: 0, on: true };
    G.events.on('postrender', () => { const w = window.__r64; if (!w.on) return; w.frames++;
      if ((e.runner.running() || e.fx.isBlack()) && !e.walk.busy()) w.bad++; }); return 1;`);
  await g.press('Space');                             // Yes (the first reply)
  await g.wait(120);
  await g.D.keyDown(g.page, 'ArrowDown');            // held from then on: the player keeps the arrow down through the climb
  // the arrival's thought (the enter trigger, queued while the rope's script ran, drained after it) is read with A, the arrow still held
  const arrived = '__main.engine.map.current().id === "sunken-room" && !__main.engine.runner.running() && !__main.engine.fx.isBlack() && !window.__game.dialogueOpen';
  for (let i = 0; i < 40 && !(await g.ev('return ' + arrived + ';')); i++) { if (await g.ev('return !!window.__game.dialogueOpen;')) await g.press('Space'); await g.wait(400); }
  const there = await g.ev('return ' + arrived + ';');
  must(there, 'the rope takes him down to the sunken room (' + await g.ev(`const e = __main.engine; return JSON.stringify({map: e.map.current().id, running: e.runner.running(), black: e.fx.isBlack(), mode: window.__game.mode, texts: e.text.drawn().map((t) => t.text).slice(0, 4)});`) + ')');
  const start = JSON.parse(await g.ev(`const h = __main.engine.actors.where(__main.engine.content.cast.hero.id); return JSON.stringify([h.x, h.y, performance.now()]);`));
  await g.wait(1500);
  const end = JSON.parse(await g.ev(`const h = __main.engine.actors.where(__main.engine.content.cast.hero.id); return JSON.stringify([h.x, h.y, performance.now()]);`));
  await g.D.keyUp(g.page, 'ArrowDown');
  const w = JSON.parse(await g.ev(`window.__r64.on = false; return JSON.stringify(window.__r64);`));
  must(w.frames > 30 && w.bad === 0, `the walk is busy on every frame of the press's script (${w.bad} of ${w.frames} frames not busy)`);
  const cells = Math.abs(end[0] - start[0]) + Math.abs(end[1] - start[1]), most = Math.floor((end[2] - start[2]) / 180) + 1;
  must(cells <= most, `the held arrow walks no faster than one cell a step (${cells} cells in ${Math.round(end[2] - start[2])} ms, at most ${most})`);
}
must(g.errors.length === 0, 'no page errors: ' + g.errors.join(' | '));
await g.close();
console.log(ok ? 'PASS r64-busy-nests' : 'FAIL r64-busy-nests');
process.exit(ok ? 0 : 1);
