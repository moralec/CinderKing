// Review 104 (engine audit G2, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): a key and the pad do not double.
// input.js pressed on the keydown and again in poll() when the pad showed the same button: where both paths are live (a launcher
// that maps the pad to keys and leaves the pad visible, Steam Input) every press counted twice. Now a press of an action that
// another source already made within 30 ms is dropped. The real game, a stand-in game pad, presses counted by a mode on top.
// Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r104-key-pad-once');
const g = await openReal();
try {
  await g.ev(`window.__pad = {id: 'r104', mapping: 'standard', buttons: Array.from({length: 17}, () => ({pressed: false})), axes: [0, 0, 0, 0]};
    navigator.getGamepads = () => [window.__pad];
    window.__r104 = []; window.__r104m = {name: 'r104', press(a) { window.__r104.push(a); }}; __main.engine.input.push(window.__r104m); return 1;`);
  await g.D.wait(200);
  // the same A by both: the key goes down, and the pad shows A in the same frame
  const aBtn = await g.ev(`const B = __main.engine.config.PAD.buttons; return Number(Object.keys(B).find((k) => B[k] === 'a'));`);
  await g.ev(`window.__pad.buttons[${aBtn}].pressed = true; return 1;`);
  await g.D.keyDown(g.page, 'Space');
  await g.D.wait(300);
  await g.D.keyUp(g.page, 'Space'); await g.ev(`window.__pad.buttons[${aBtn}].pressed = false; return 1;`);
  await g.D.wait(300);
  const both = await g.ev(`return window.__r104.filter((a) => a === 'a').length;`);
  // two presses far apart, one by each, both count
  await g.ev(`window.__r104.length = 0; return 1;`);
  await g.D.keyDown(g.page, 'Space'); await g.D.wait(80); await g.D.keyUp(g.page, 'Space');
  await g.D.wait(200);
  await g.ev(`window.__pad.buttons[${aBtn}].pressed = true; return 1;`); await g.D.wait(150); await g.ev(`window.__pad.buttons[${aBtn}].pressed = false; return 1;`);
  await g.D.wait(200);
  const apart = await g.ev(`const n = window.__r104.filter((a) => a === 'a').length; __main.engine.input.pop(window.__r104m); return n;`);
  T.must(both === 1, `A by the key and the pad at once counts once (${both})`);
  T.must(apart === 2, `A by the key, then by the pad 200 ms later, counts twice (${apart})`);
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
