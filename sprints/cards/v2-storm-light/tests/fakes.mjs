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
    h.show = (on) => { h.visible = !!on; return h; }; h.crop = (x, y, w, hh) => { h.cropped = [x, y, w, hh]; return h; }; h.destroy = () => { h.destroyed = true; };
    h.alpha = (a) => { h.opacity = a; return h; };   // draw.js handles have alpha(a); a rect's alpha is kept as opacity
    all.push(h); return h; };
  return { all,
    live: () => all.filter((h) => !h.destroyed),
    image: (layer, key, x, y, opts) => handle({ kind: 'image', layer, key, x, y, opts: opts || {} }),
    sprite: (layer, key, frame, x, y, opts) => handle({ kind: 'sprite', layer, key, fr: frame, x, y, opts: opts || {} }),
    box: (layer, x, y, w, hh, style) => handle({ kind: 'box', layer, x, y, w, h: hh, style }),
    rect: (layer, x, y, w, hh, colour, alpha) => handle({ kind: 'rect', layer, x, y, w, h: hh, colour, opacity: alpha === undefined ? 1 : alpha }),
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

// ---- added for the cards of milestones M3-M4 (pages, battle, M4): input, talk, HUD, storage, and the card's game tree as Content ----

// The input stack (input.js D35, part 1 contract): push/pop/top/press; pop of a mode that is not on top throws, as the real one does.
export function fakeInput() {
  const stack = [];
  const i = { stack, pressed: [],
    push(mode) { if (!mode || typeof mode.name !== 'string' || typeof mode.press !== 'function') throw new Error('bad mode'); stack.push(mode); },
    pop(mode) { if (stack[stack.length - 1] !== mode) throw new Error(`not the top mode: "${mode && mode.name}"`); stack.pop(); },
    top: () => stack[stack.length - 1] || null,
    press(a) { i.pressed.push(a); const t = stack[stack.length - 1]; if (t) t.press(a); },
    poll() {},
    names: () => stack.map((m) => m.name) };
  return i;
}

// The conversation box (systems/talk.js D19) as a stand-in: say/choose/hint resolve at once (or when told), recording what was asked.
// choose answers with the next of `answers` (default 0).
export function fakeTalk(answers = []) {
  const t = { said: [], asked: [], hints: [], answers: [...answers],
    say: async (pages, who, mood) => { t.said.push({ pages, who: who ?? null, mood: mood ?? null }); },
    choose: async (ask, replies) => { t.asked.push({ ask, replies }); return t.answers.length ? t.answers.shift() : 0; },
    hint: async (text, ms) => { t.hints.push(text); },
    open: () => false };
  return t;
}

// The HUD (pages/hud.js D24): records show(on) and refresh().
export function fakeHud() { const h = { calls: [], show: async (on) => { h.calls.push(on ? 'show' : 'hide'); }, refresh: async () => { h.calls.push('refresh'); } }; return h; }

// A storage object like localStorage (getItem/setItem/removeItem), in memory.
export function fakeStorage(init = {}) { const m = new Map(Object.entries(init));
  return { map: m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; }

// The card's little game tree as Content (A1), the way core/content.js loadContent builds it (card V2WA, chunk-522 item 7): every file of
// game.files read, the first pack, and `items` ONE table id -> item from data/srd/items.json `items` and data/items.json `list` (the engine reads both as one table).
export function loadGame(root) {
  const rd = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
  const game = rd('data/game.json'), c = { game, maps: {} };
  for (const [k, p] of Object.entries(game.files)) if (k !== 'srd') c[k] = rd(p);
  c.srd = {}; for (const [k, p] of Object.entries(game.files.srd || {})) c.srd[k] = rd(p);
  c.pack = game.packs && game.packs[0] ? rd(game.packs[0].file) : null;
  const table = {}; for (const it of (c.srd.items && c.srd.items.items) || []) table[it.id] = it; for (const it of (c.items && c.items.list) || []) table[it.id] = it;
  c.items = table;
  return c;
}

// Press keys one after another into the input, letting promises run between them.
export async function keys(input, ...list) { for (const k of list) { input.press(k); for (let i = 0; i < 5; i++) await flush(); } }

// The texts now on the screen (from fakeText), top to bottom then left to right.
export const screenText = (text) => text.live().filter((h) => h.visible && h.str !== '').sort((a, b) => a.y - b.y || a.x - b.x).map((h) => h.str);
