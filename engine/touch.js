// touch.js: the controls drawn over the page on a phone (the author, 10 Dec: "make the web version work on mobile in landscape mode
// and control overlays"). A D-pad on the left and the handheld's diamond on the right (A right, B bottom, X top, Y left, as printed
// on the RG40XXV), with Start under it; they press through input.touchDown/touchUp, so a held arrow repeats and Y held runs exactly as
// a pad does. Shown only where the main pointer is a finger (pointer: coarse): a desktop, the handheld and the tests never see it.
// Upright (the author, 10 Dec: "keep the vertical gameboy style alignment") the picture fills the width at the top and the controls
// sit below it, as an emulator's portrait skin (Delta, vaporBoy); held sideways they sit either side of it. gfx/screen.js places the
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
#tc-safe-top { position: fixed; top: 0; left: 0; width: 0; height: env(safe-area-inset-top, 0px); visibility: hidden; }
@media (orientation: portrait) {
  #tc { --pad: min(var(--pad-px), var(--pad-vw)); }
  #tc .pad, #tc .face { top: calc(var(--game-bottom, 60%) / 2 + 50% - 20px); }
  #tc .start { right: auto; left: calc(50% - 34px); bottom: calc(env(safe-area-inset-bottom, 0px) + 22px); }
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
  root.style.setProperty('--pad-px', `${T.PAD_PX}px`);
  root.style.setProperty('--pad-vw', `${T.PAD_VW}vw`);
  root.style.setProperty('--edge', `${T.EDGE_PX}px`);
  root.innerHTML = `<div class="pad"><i class="h"></i><i class="v"></i><b class="up"></b><b class="down"></b><b class="left"></b><b class="right"></b></div>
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
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padFinger) padAt(e); });
  const padEnd = (e) => { if (e.pointerId !== padFinger) return; padFinger = null; setDir(null); };
  pad.addEventListener('pointerup', padEnd);
  pad.addEventListener('pointercancel', padEnd);
  pad.addEventListener('lostpointercapture', padEnd);

  // The buttons: each held while its finger stays down.
  for (const el of root.querySelectorAll('[data-a]')) {
    const action = el.dataset.a;
    let finger = null;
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

  // No long-press menu, no double-tap zoom, no page scroll anywhere on the page.
  doc.addEventListener('contextmenu', (e) => e.preventDefault());
  doc.addEventListener('touchmove', (e) => e.preventDefault(), {passive: false});
  doc.addEventListener('dblclick', (e) => e.preventDefault());

  return {root};
}
