// fakes.mjs - stand-ins for the drawing layer (gfx/screen.js, gfx/draw.js, gfx/text.js, pages D31-D33) and a clock you move by
// hand, so a step test can check exactly what a file asked to be drawn, in Node. Used by the step tests of this card; never by game code.
import path from 'node:path'; import fs from 'node:fs';

export const flush = () => new Promise((r) => setImmediate(r));

// A Screen (D31): records every picture asked for; getJson reads the card's little game tree (assets/game/).
export function fakeScreen(root) {
  const keys = new Set();
  const s = { w: 320, h: 240, scale: 1, calls: [], freed: [], layers: [],
    layer(n) { s.layers.push(n); return { name: n }; },
    loadImage(key, url) { s.calls.push({ kind: 'image', key, url }); keys.add(key); return Promise.resolve(); },
    loadSheet(key, url, fw, fh) { s.calls.push({ kind: 'sheet', key, url, fw, fh }); keys.add(key); return Promise.resolve(); },
    free(key) { s.freed.push(key); keys.delete(key); },
    has: (key) => keys.has(key),
    getJson(p) { const f = path.join(root, p); if (!fs.existsSync(f)) return Promise.reject(new Error(`no file "${p}"`)); return Promise.resolve(JSON.parse(fs.readFileSync(f, 'utf8'))); } };
  return s;
}

// A Draw (D33): every handle is kept with its picture, place, frame, depth and whether it is shown or destroyed.
export function fakeDraw() {
  const all = [];
  const handle = (o) => { const h = Object.assign({ fr: null, dp: 0, visible: true, destroyed: false, cropped: null }, o);
    h.move = (x, y) => { h.x = x; h.y = y; return h; }; h.frame = (n) => { h.fr = n; return h; }; h.depth = (n) => { h.dp = n; return h; };
    h.show = (on) => { h.visible = !!on; return h; }; h.alpha = (a) => { h.al = a; return h; }; h.crop = (x, y, w, hh) => { h.cropped = [x, y, w, hh]; return h; }; h.destroy = () => { h.destroyed = true; };
    all.push(h); return h; };
  return { all,
    live: () => all.filter((h) => !h.destroyed),
    image: (layer, key, x, y, opts) => handle({ kind: 'image', layer, key, x, y, opts: opts || {} }),
    sprite: (layer, key, frame, x, y, opts) => handle({ kind: 'sprite', layer, key, fr: frame, x, y, opts: opts || {} }),
    box: (layer, x, y, w, hh, style) => handle({ kind: 'box', layer, x, y, w, h: hh, style }),
    rect: (layer, x, y, w, hh, colour, alpha) => handle({ kind: 'rect', layer, x, y, w, h: hh, colour, al: alpha }),  // al: the alpha asked (alpha() is the handle's method)
    drawn: () => all.filter((h) => !h.destroyed && h.visible) };
}

// A Text (D32): a letter is 6 pixels wide here, so widths are easy to work out in a test.
export function fakeText() {
  const all = [];
  return { all,
    live: () => all.filter((h) => !h.destroyed),
    write(layer, x, y, str, opts) { const h = { layer, x, y, str: String(str), opts: opts || {}, visible: true, destroyed: false };
      h.set = (s) => { h.str = String(s); return h; }; h.move = (a, b) => { h.x = a; h.y = b; return h; }; h.show = (on) => { h.visible = !!on; return h; }; h.destroy = () => { h.destroyed = true; };
      all.push(h); return h; },
    width: (str) => String(str).length * 6,
    drawn: () => all.filter((h) => !h.destroyed && h.visible).map((h) => ({ text: h.str, x: h.x, y: h.y, layer: h.layer })) };
}

// The game's own clock (core/clock.js makeClock) on a time you move: advance(ms) moves it, ticks it and lets promises run.
export function handClock(makeClock) {
  let t = 1000; const clock = makeClock(() => t);
  const c = { clock, now: () => t,
    async advance(ms) { t += ms; clock.tick(); for (let i = 0; i < 5; i++) await flush(); },
    async to(abs) { t = abs; clock.tick(); for (let i = 0; i < 5; i++) await flush(); },
    // keep moving the clock in steps of `ms` until the promise settles (or `max` ms pass); returns {done, value, error, ms}
    async run(p, ms = 10, max = 20000) { let st = { done: false }; p.then((v) => { st = { done: true, value: v }; }, (e) => { st = { done: true, error: e }; });
      const t0 = t; await flush(); while (!st.done && t - t0 < max) await c.advance(ms); return Object.assign(st, { ms: t - t0 }); } };
  return c;
}

// An Input (D35) without keys: the stack of modes, and press(action) handed to the top mode as input.js does.
export function fakeInput() {
  const stack = [], log = [];
  const i = { stack, log,
    push(m) { if (!m || typeof m.name !== 'string' || typeof m.press !== 'function') throw new Error('a mode needs a name and press'); stack.push(m); log.push('push ' + m.name); },
    pop(m) { if (stack[stack.length - 1] !== m) throw new Error(`not the top mode: "${m && m.name}"`); stack.pop(); log.push('pop ' + m.name); },
    top: () => stack[stack.length - 1] || null,
    names: () => stack.map((m) => m.name),
    press(a) { const m = i.top(); if (m) return m.press(a); },
    poll() {} };
  return i;
}

// The colour numbers of '#rrggbb' strings, for comparing what was asked with the layout file.
export const hex = (s) => typeof s === 'number' ? s : parseInt(String(s).replace('#', ''), 16);
