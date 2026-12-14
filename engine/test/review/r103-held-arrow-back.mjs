// Review 103 (engine audit G1, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): an earlier held arrow repeats again.
// input.js hold() made the newest arrow the only one that repeats and nothing gave the turn back: hold Down, tap Up, and Down,
// still held, stopped repeating in the menus. Now letting go of the newest gives the repeat back to the most recent still held.
// The real game, keys held through the browser, presses counted by a mode on top. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r103-held-arrow-back');
const g = await openReal();
try {
  await g.ev(`window.__r103 = []; window.__r103m = {name: 'r103', press(a) { window.__r103.push(a); }}; __main.engine.input.push(window.__r103m); return 1;`);
  await g.D.keyDown(g.page, 'ArrowDown'); await g.D.wait(150);
  await g.D.keyDown(g.page, 'ArrowUp'); await g.D.wait(100); await g.D.keyUp(g.page, 'ArrowUp');
  await g.ev(`window.__r103.length = 0; return 1;`);
  await g.D.wait(1500);
  const after = await g.ev(`return window.__r103.slice();`);
  await g.D.keyUp(g.page, 'ArrowDown'); await g.D.wait(100);
  await g.D.wait(600);
  const late = await g.ev(`const n = window.__r103.length; __main.engine.input.pop(window.__r103m); return n;`);
  const downs = after.filter((a) => a === 'down').length;
  T.must(downs >= 2, `Down, still held after Up was tapped, repeats again (${downs} downs in 1.5 s: ${JSON.stringify(after)})`);
  T.must(!after.includes('up'), 'Up, let go, does not repeat');
  T.must(late === after.length, `nothing repeats once Down is let go (${late} vs ${after.length})`);
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
