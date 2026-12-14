// touch.js: the controls drawn over the page on a phone (the author, 10 Dec: "make the web version work on mobile in landscape mode
// and control overlays"). A D-pad on the left and the handheld's diamond on the right (A right, B bottom, X top, Y left, as printed
// on the RG40XXV), with Start under it; they press through input.touchDown/touchUp, so a held arrow repeats and Y held runs exactly as
// a pad does. Shown only where the main pointer is a finger (pointer: coarse): a desktop, the handheld and the tests never see it.
// Upright (the author, 10 Dec: "keep the vertical gameboy style alignment") the picture fills the width at the top and the controls
// sit below it on a purple body after Delta's Game Boy Color skin (big A and B, small X and Y, Start only); held sideways they sit
// either side of it. gfx/screen.js places the
// picture on a page marked data-touch. It imports nothing: input and config are passed in.

const CSS = `
#tc { position: fixed; inset: 0; z-index: 10; font-family: ui-monospace, Menlo, Consolas, monospace; }
#tc { pointer-events: none; touch-action: none; }
#tc * { pointer-events: auto; touch-action: none; user-select: none; -webkit-user-select: none; box-sizing: border-box; }
#tc .pad { position: absolute; top: 50%; transform: translateY(-50%); width: var(--pad); height: var(--pad); border-radius: 50%;
  left: calc(env(safe-area-inset-left, 0px) + var(--edge)); }
#tc .pad i { position: absolute; background: rgba(255,255,255,.14); border: 2px solid rgba(255,255,255,.32); }
#tc .pad .h { left: 4%; right: 4%; top: 34%; bottom: 34%; border-radius: 10px; }
#tc .pad .v { top: 4%; bottom: 4%; left: 34%; right: 34%; border-radius: 10px; }
#tc .pad b { position: absolute; width: 0; height: 0; border: 9px solid transparent; opacity: .55; pointer-events: none; }
#tc .pad b.on { opacity: 1; }
#tc .pad .up { left: calc(50% - 9px); top: 9%; border-bottom-color: #fff; }
#tc .pad .down { left: calc(50% - 9px); bottom: 9%; border-top-color: #fff; }
#tc .pad .left { top: calc(50% - 9px); left: 9%; border-right-color: #fff; }
#tc .pad .right { top: calc(50% - 9px); right: 9%; border-left-color: #fff; }
#tc .face { position: absolute; top: 50%; transform: translateY(-50%); width: var(--pad); height: var(--pad);
  right: calc(env(safe-area-inset-right, 0px) + var(--edge)); }
#tc .btn { position: absolute; width: 36%; height: 36%; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  color: rgba(255,255,255,.85); font-size: calc(var(--pad) * .13); font-weight: bold;
  background: rgba(255,255,255,.14); border: 2px solid rgba(255,255,255,.32); }
#tc .btn.on, #tc .start.on { background: rgba(255,255,255,.4); }
#tc .a { right: 0; top: 32%; } #tc .b { bottom: 0; left: 32%; } #tc .x { top: 0; left: 32%; } #tc .y { left: 0; top: 32%; }
#tc .start { position: absolute; bottom: calc(env(safe-area-inset-bottom, 0px) + 10px); padding: 6px 14px; border-radius: 14px;
  right: calc(env(safe-area-inset-right, 0px) + var(--edge) + var(--pad) * .5 - 34px); width: 68px; text-align: center;
  color: rgba(255,255,255,.8); font-size: 11px; background: rgba(255,255,255,.12); border: 2px solid rgba(255,255,255,.28); }
#tc .body { display: none; }
#tc-safe-top { position: fixed; top: 0; left: 0; width: 0; height: env(safe-area-inset-top, 0px); visibility: hidden; }
@media (orientation: portrait) {
  /* Upright: Delta's Game Boy Color skin, in our own drawing (the author, 10 Dec: "copy the Delta GBC colours, big A and B and add
     the small X and Y ... remove the menu"): a purple body under the picture, near-black controls outlined in black, along the
     bottom where the thumbs rest. Sizes in vw follow Delta's skin on a 390 pt iPhone (pad 161 pt, A and B 78 pt). */
  #tc .body { display: block; position: absolute; left: 0; right: 0; top: var(--game-bottom, 60%); bottom: 0; pointer-events: none;
    background: linear-gradient(#8525F0, #6110C4); box-shadow: inset 0 7px 0 #7220CD; }
  /* one unit: 1vw, or less where the room under the picture is short (a tablet, an open foldable: engine audit G3), so the
     diamond's 54 units fit between the picture and the bottom row (screen.js sets --game-room) */
  #tc { --u: min(1vw, calc((var(--game-room, 100vh) - 84px - env(safe-area-inset-bottom, 0px)) / 54)); }
  #tc .pad { top: auto; transform: none; left: 3vw; bottom: calc(env(safe-area-inset-bottom, 0px) + 74px); width: calc(43 * var(--u)); height: calc(43 * var(--u)); }
  #tc .pad i { background: #1b1b1b; border: 3px solid #000; box-shadow: 0 3px 6px rgba(0,0,0,.35); }
  #tc .pad .h { left: 2%; right: 2%; top: 33%; bottom: 33%; border-radius: 14px; }
  #tc .pad .v { top: 2%; bottom: 2%; left: 33%; right: 33%; border-radius: 14px; }
  #tc .pad::after { content: ''; position: absolute; left: 41%; top: 41%; width: 18%; height: 18%; border-radius: 50%; background: #111;
    pointer-events: none; }
  #tc .pad b { opacity: 1; border-width: 11px; }
  #tc .pad .up { border-bottom-color: #0b0b0b; left: calc(50% - 11px); } #tc .pad .down { border-top-color: #0b0b0b; left: calc(50% - 11px); }
  #tc .pad .left { border-right-color: #0b0b0b; top: calc(50% - 11px); } #tc .pad .right { border-left-color: #0b0b0b; top: calc(50% - 11px); }
  #tc .pad .up.on { border-bottom-color: #5a5a5a; } #tc .pad .down.on { border-top-color: #5a5a5a; }
  #tc .pad .left.on { border-right-color: #5a5a5a; } #tc .pad .right.on { border-left-color: #5a5a5a; }
  #tc .face { top: auto; transform: none; right: 3vw; bottom: calc(env(safe-area-inset-bottom, 0px) + 74px); width: calc(50 * var(--u)); height: calc(54 * var(--u)); }
  #tc .btn { background: #1c1c1c; border: 3px solid #000; color: #6e6e6e; text-shadow: 0 -1px 0 #000; font-family: system-ui, sans-serif;
    font-weight: 800; box-shadow: 0 3px 6px rgba(0,0,0,.35); }
  #tc .btn.on { background: #3a3a3a; }
  #tc .a, #tc .b { width: calc(21 * var(--u)); height: calc(21 * var(--u)); font-size: calc(8 * var(--u)); }
  #tc .a { right: 0; top: calc(14 * var(--u)); left: auto; bottom: auto; }
  #tc .b { left: calc(8.5 * var(--u)); top: calc(32 * var(--u)); right: auto; bottom: auto; }
  #tc .x, #tc .y { width: calc(13 * var(--u)); height: calc(13 * var(--u)); font-size: calc(5 * var(--u)); }
  #tc .x { right: calc(4 * var(--u)); top: 0; left: auto; bottom: auto; }
  #tc .y { left: calc(12.5 * var(--u)); top: calc(17 * var(--u)); right: auto; bottom: auto; }
  #tc .start { right: auto; left: calc(50% - 6vw); width: 12vw; height: 22px; padding: 0; bottom: calc(env(safe-area-inset-bottom, 0px) + 40px);
    background: #1c1c1c; border: 3px solid #000; border-radius: 11px; color: transparent; font-size: 0; }
  #tc .start.on { background: #3a3a3a; }
  #tc .start::after { content: 'START'; position: absolute; top: 100%; left: -20px; right: -20px; margin-top: 4px; text-align: center;
    color: #000; font: 800 13px system-ui, sans-serif; pointer-events: none; }
}
`;

// Which direction a point on the pad means: none inside the dead middle, else the axis pushed furthest.
export function padDirection(dx, dy, radius, dead) {
  if (Math.hypot(dx, dy) < radius * dead) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

// Is this a phone or tablet (the main pointer a finger)? Asked once, at start.
export function wantsTouch(win = globalThis.window) {
  return !!(win && typeof win.matchMedia === 'function' && win.matchMedia('(pointer: coarse)').matches);
}

export function createTouch(input, config, doc = globalThis.document) {
  const T = config.TOUCH;
  const style = doc.createElement('style');
  style.textContent = CSS;
  doc.head.appendChild(style);

  const root = doc.createElement('div');
  root.id = 'tc';
  // The pad's size: as large as the thumb wants, never taller than the screen allows.
  root.style.setProperty('--pad', `min(${T.PAD_PX}px, ${T.PAD_VH}vh)`);
  root.style.setProperty('--edge', `${T.EDGE_PX}px`);
  root.innerHTML = `<div class="body"></div><div class="pad"><i class="h"></i><i class="v"></i><b class="up"></b><b class="down"></b><b class="left"></b><b class="right"></b></div>
<div class="face"><div class="btn x" data-a="map">X</div><div class="btn y" data-a="y">Y</div><div class="btn a" data-a="a">A</div><div class="btn b" data-a="b">B</div></div>
<div class="start" data-a="start">START</div>`;
  doc.body.appendChild(root);

  // the notch's height, read by gfx/screen.js to start the picture below it when upright
  const safeTop = doc.createElement('div');
  safeTop.id = 'tc-safe-top';
  doc.body.appendChild(safeTop);
  // gfx/screen.js places the picture for the controls on a page marked so
  doc.documentElement.setAttribute('data-touch', '');

  // The first touch anywhere asks for the whole screen; browsers that refuse (iPhone Safari) carry on as they are.
  let askedFull = false;
  doc.addEventListener('pointerdown', () => {
    if (askedFull) return;
    askedFull = true;
    const el = doc.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) {
      Promise.resolve(req.call(el, {navigationUI: 'hide'})).catch(() => {});
    }
  }, {capture: true});

  // The D-pad: one finger at a time; sliding the thumb moves from one direction to the next without lifting.
  const pad = root.querySelector('.pad');
  const arrows = {};
  for (const d of ['up', 'down', 'left', 'right']) arrows[d] = pad.querySelector('.' + d);
  let padFinger = null, padDir = null;
  function setDir(d) {
    if (d === padDir) return;
    if (padDir) { input.touchUp(padDir); arrows[padDir].classList.remove('on'); }
    padDir = d;
    if (d) { arrows[d].classList.add('on'); input.touchDown(d); }
  }
  function padAt(e) {
    const r = pad.getBoundingClientRect();
    setDir(padDirection(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2), r.width / 2, T.DEAD));
  }
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (padFinger !== null) return;
    padFinger = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    padAt(e);
  });
  // a finger still down after the window was left (its state let go on blur) takes the pad again as it moves
  pad.addEventListener('pointermove', (e) => {
    if (padFinger === null && (e.buttons > 0 || e.pressure > 0)) padFinger = e.pointerId;
    if (e.pointerId === padFinger) padAt(e);
  });
  const padEnd = (e) => { if (e.pointerId !== padFinger) return; padFinger = null; setDir(null); };
  pad.addEventListener('pointerup', padEnd);
  pad.addEventListener('pointercancel', padEnd);
  pad.addEventListener('lostpointercapture', padEnd);

  // The buttons: each held while its finger stays down.
  const resets = [];
  for (const el of root.querySelectorAll('[data-a]')) {
    const action = el.dataset.a;
    let finger = null;
    resets.push(() => { finger = null; el.classList.remove('on'); });
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (finger !== null) return;
      finger = e.pointerId;
      el.setPointerCapture(e.pointerId);
      el.classList.add('on');
      input.touchDown(action);
    });
    const end = (e) => { if (e.pointerId !== finger) return; finger = null; el.classList.remove('on'); input.touchUp(action); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
  }

  // Leaving the window lets go of every touch in input (touchClear); touch.js lets go of its own too, so a thumb still on a
  // direction presses it again as it moves, and the pad or a button is not kept by a finger whose lift was never seen (engine
  // audit G3, 14 Dec).
  function letGo() {
    padFinger = null;
    if (padDir) { arrows[padDir].classList.remove('on'); padDir = null; }
    for (const r of resets) r();
  }
  const win = doc.defaultView;
  if (win) win.addEventListener('blur', letGo);
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) letGo(); });

  // No long-press menu, no double-tap zoom, no page scroll anywhere on the page.
  doc.addEventListener('contextmenu', (e) => e.preventDefault());
  doc.addEventListener('touchmove', (e) => e.preventDefault(), {passive: false});
  doc.addEventListener('dblclick', (e) => e.preventDefault());

  return {root};
}
