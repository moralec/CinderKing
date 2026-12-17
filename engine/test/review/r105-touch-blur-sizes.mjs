// Review 105 (engine audit G3, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): touch after a blur, and squarish screens.
// (a) Leaving the window let go of the touch presses in input.js but touch.js kept its own: a thumb still on the pad's same
// direction did nothing until it moved to another. Now touch.js lets go too, and a finger still down takes the pad again as it
// moves. (b) Upright, the pad (43vw) and the diamond (54vw tall) sat partly over the picture on a 768x1024 tablet and more on an
// open foldable; now they are capped by the room under the picture, and a phone's are as before. The real game in Chromium with
// a finger as the main pointer (matchMedia), the mouse as the finger. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r105-touch-blur-sizes');
const preload = `{ const mm = window.matchMedia.bind(window); window.matchMedia = (q) => /pointer:\\s*coarse/.test(q) ? {matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}} : mm(q); }`;
const g = await openReal({width: 375, height: 667, newGame: false, preload});
const mouse = (type, x, y, buttons) => g.page.send('Input.dispatchMouseEvent', {type, x, y, button: 'left', buttons, clickCount: 1});
try {
  await g.waitFor('window.__game && window.__game.mode === "title" && window.__game.idle', 20000);
  T.must(await g.ev(`return !!document.getElementById('tc');`), 'set-up: the touch controls are shown');
  await g.ev(`window.__r105m = {name: 'r105', press() {}}; __main.engine.input.push(window.__r105m); return 1;`);
  // (a) a thumb on the pad's right, the window left and come back to, the thumb moves a little, still right
  const r = await g.ev(`const b = document.querySelector('#tc .pad').getBoundingClientRect(); return {x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width};`);
  const x = r.x + r.w * 0.35, y = r.y;
  await mouse('mouseMoved', x, y, 0); await mouse('mousePressed', x, y, 1); await g.wait(80);
  const before = await g.ev(`return __main.engine.input.down('right');`);
  await g.ev(`window.dispatchEvent(new Event('blur')); return 1;`); await g.wait(50);
  const blurred = await g.ev(`return __main.engine.input.down('right');`);
  await mouse('mouseMoved', x + 3, y + 2, 1); await g.wait(80);
  const again = await g.ev(`return __main.engine.input.down('right');`);
  await mouse('mouseReleased', x + 3, y + 2, 0); await g.wait(80);
  const after = await g.ev(`return __main.engine.input.down('right');`);
  T.must(before && !blurred, `set-up: the thumb pressed right, and leaving the window let go of it (${before}, ${blurred})`);
  T.must(again, 'the thumb, still on right, presses it again as it moves');
  T.must(!after, 'and lifting it lets go');
  // (b) upright sizes: the controls under the picture, and a phone's as wide as before
  for (const [w, h] of [[375, 667], [375, 548], [768, 1024], [768, 884]]) {
    await g.D.resize(g.page, w, h); await g.wait(400);
    const m = await g.ev(`const q = (s) => document.querySelector(s).getBoundingClientRect();
      const bottom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--game-bottom'));
      const p = q('#tc .pad'), f = q('#tc .face'); return {bottom, pad: [Math.round(p.top), Math.round(p.width)], face: [Math.round(f.top), Math.round(f.height)]};`);
    T.must(m.pad[0] >= m.bottom - 1 && m.face[0] >= m.bottom - 1, `${w}x${h}: the pad and the diamond sit under the picture (picture ends ${m.bottom}, pad top ${m.pad[0]}, diamond top ${m.face[0]})`);
    if (w === 375 && h === 667) T.must(Math.abs(m.pad[1] - 0.43 * w) < 1.5, `375x667: the pad as wide as before, 43% of the width (${m.pad[1]})`);
  }
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
