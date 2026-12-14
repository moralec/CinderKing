// pages/itemscreen.js — the one item screen (step 881): My bag, On sale, Sell, a barrel or crate. The same screen with a different
// title and different things in it.
// The author, 29 Nov: "all screens that have items you highlight behave the same. Look with options to go to the full screen",
// "share as much as possible" and "exactly the same screen 3 times with different titles: My bag, On sale, Barrel etc."
// This part owns the whole screen: the title, one grid (layouts.itemscreen), side lines, the strip, an optional button under the grid
// (TAKE ALL), B, keeping the cursor where it was and redrawing after an action. A screen is only a spec.
// A selects, B goes back (the author, 29 Nov, step 893: "A: always select B: always back ... anything that requires a decision is
// about moving the arrows like in a conversation"): no keys line. A on a thing with an action opens a small box of choices in the
// battle menu's style, always in the same spot (the panel's bottom right corner, layouts.itemscreen.choices): Look first, where the
// cursor starts, then the action; the arrows move, A picks, B closes the box. A thing with no action: A looks (the item card,
// look-only: step 880). The button (TAKE ALL) has one choice: A does it. An action with `ask` still asks in the strip, without keys.
// Named exports only. Draws only through the engine object. Pure engine code.
import { group, panel, label, icon } from './parts.js';
import { openItemCard } from './itemcard.js';

const hex = (s) => parseInt(s.slice(1), 16);
const call = (v, ...args) => (typeof v === 'function' ? v(...args) : v) || [];
const one = (v, ...args) => (typeof v === 'function' ? v(...args) : v) || null;
// the question as the strip's two lines, cut at spaces to `cols` characters
function twoLines(q, cols) {
  const out = ['']; for (const w of String(q).split(' ')) { const l = out[out.length - 1]; if (l && (l + ' ' + w).length > cols) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w; }
  return [out[0] || '', out.slice(1).join(' ')];
}

/**
 * Engine audit E4: the strip's two lines held to `cols` letters. A line too long is cut at spaces over both lines (the second's in
 * place of both: "Sold the Potion of Greater Healing for 75 gp." names the thing; the first's in place of both); then each line
 * is cut to `cols` as a last guard.
 */
export function fitStrip(s, cols) {
  let out = [s[0] || '', s[1] || ''];
  if (out[1].length > cols) out = twoLines(out[1], cols);
  else if (out[0].length > cols) out = twoLines(out[0], cols);
  return out.map((l) => l.slice(0, cols));
}

/**
 * openItemScreen(engine, spec) — open the item screen; resolves when it closes.
 * spec: {mode?, title, things: () => [{id, icon?, count?}], side?: () => (string|{text, soft})[],
 *        strip: (thing) => [line1, line2], action: (thing) => ({verb, run(ui), ask?, grey?} | null),
 *        button?: {label, strip: () => [line1, line2], action: () => ({verb, run(ui), ask?} | null)}}
 * An action's run(ui) may return 'close' (or a promise of it): the screen closes. ui: {close(), redraw()}.
 * verb: the action's word, shown in the box with a capital ("drink" -> "Drink"); grey: shown in the soft ink (it can still be picked,
 * and its run says why it does nothing, e.g. too little gold).
 */
export async function openItemScreen(engine, spec) {
  const L = engine.content.layouts.itemscreen;
  const T = engine.content.texts.itemscreen;
  const P = engine.content.layouts.parts;
  const mode = { name: spec.mode || 'page:itemscreen', press() {} };
  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  const g = group();
  g.add(engine.draw.rect('page', 0, 0, engine.config.SCREEN.W, engine.config.SCREEN.H, hex(L.ground), 1));
  g.add(panel(engine, L.panel, { style: P.card }));
  g.add(panel(engine, L.strip, { style: P.card }));
  g.add(label(engine, L.title, spec.title, { ink: P.title_ink }));
  const lines = L.lines.map((at, k) => g.add(label(engine, at, '', k === 2 ? { ink: P.soft } : undefined)));
  let dyn = group();
  let pics = group();
  let curs = group();   // the ring and the box of choices: drawn again on every press (engine audit F11)
  let gridKey = null;   // what the grid, the side and the icons were drawn for: the same again keeps them
  g.add(dyn); g.add(pics); g.add(curs);

  const cols = L.cols, rows = L.rows, per = cols * rows;
  let things = [];
  let cur = 0;           // the thing under the cursor; -1 on the button; null when there is nowhere to stand
  let memo = 0;          // where the cursor was in the grid, for up from the button
  let top = 0;           // the first row shown, when there are more things than places
  let asking = null;     // the action whose question the strip is asking
  let choosing = null;   // the box of choices: {opts: [{text, grey, look?, o?}], at}
  let busy = false, shut = false, drawId = 0, done;

  const cellAt = (k) => [L.grid[0] + (k % cols) * L.pitch, L.grid[1] + Math.floor(k / cols) * L.pitch];
  const buttonRect = () => [L.grid[0], L.grid[1] + rows * L.pitch - (L.pitch - L.slot) + L.button_gap, cols * L.pitch - (L.pitch - L.slot), L.button_h];

  function ring(x, y, w, h) {
    const k = hex(L.cursor_ink), t = L.ring;
    for (const r of [[x - t - 1, y - t - 1, w + 2 * t + 2, t], [x - t - 1, y + h + 1, w + 2 * t + 2, t], [x - t - 1, y - 1, t, h + 2], [x + w + 1, y - 1, t, h + 2]]) {
      curs.add(engine.draw.rect('page', r[0], r[1], r[2], r[3], k, 1));
    }
  }

  function load() {
    things = call(spec.things);
    if (cur === -1 && !spec.button) cur = 0;
    if (cur !== -1) {
      if (things.length) cur = Math.min(cur === null ? 0 : cur, things.length - 1);
      else cur = spec.button ? -1 : null;
    }
    if (cur !== null && cur >= 0) {
      const row = Math.floor(cur / cols);
      if (row < top) top = row;
      if (row >= top + rows) top = row - rows + 1;
    }
    const maxTop = Math.max(0, Math.ceil(things.length / cols) - rows);
    if (top > maxTop) top = maxTop;
  }

  function draw() {
    curs.destroy(); curs = group(); g.add(curs);
    const side = call(spec.side);
    const key = JSON.stringify([top, things.length, things.slice(top * cols, top * cols + per).map((t) => [t.id, t.icon, t.count]), side]);
    // the grid, the side, the counts and the icons as they were: kept, only the ring moves (engine audit F11, 14 Dec: every arrow
    // press made them all again and loaded every icon again)
    if (key !== gridKey) {
      gridKey = key;
      dyn.destroy(); dyn = group(); g.add(dyn);
      pics.destroy(); pics = group(); g.add(pics);
      const id = ++drawId;
      side.forEach((s, k) => {
        const o = typeof s === 'string' ? { text: s } : s;
        dyn.add(label(engine, [L.side[0], L.side[1] + k * L.gap], o.text, o.soft ? { ink: P.soft } : undefined));
      });
      for (let k = 0; k < per; k++) {
        const t = things[top * cols + k];
        const [x, y] = cellAt(k);
        dyn.add(engine.draw.box('page', x, y, L.slot, L.slot, { fill: hex(t ? L.slot_fill : L.empty_fill), edge: hex(t ? L.slot_edge : L.empty_edge), alpha: 1, radius: 0 }));
        if (!t) continue;
        if (t.count > 1) dyn.add(label(engine, [x + L.slot - 1, y + L.slot - 9], String(t.count), { right: true }));
        if (t.icon) icon(engine, [x + L.icon_d, y + L.icon_d], t.icon).then((h) => { if (id === drawId && !busy && !shut) pics.add(h); else { h.destroy(); if (id === drawId) gridKey = null; } }).catch(() => {});
      }
      if (top > 0) dyn.add(label(engine, L.more_up, P.more_up));
      if ((top + rows) * cols < things.length) dyn.add(label(engine, L.more_down, P.more_down));
      if (spec.button) {
        const [x, y, w, h] = buttonRect();
        dyn.add(engine.draw.box('page', x, y, w, h, { fill: hex(L.slot_fill), edge: hex(L.slot_edge), alpha: 1, radius: 0 }));
        dyn.add(label(engine, [x + Math.floor((w - engine.text.width(spec.button.label)) / 2), y + L.button_dy], spec.button.label));
      }
    }
    if (cur !== null && cur >= 0 && Math.floor(cur / cols) >= top && Math.floor(cur / cols) < top + rows) {
      const [x, y] = cellAt(cur - top * cols);
      ring(x, y, L.slot, L.slot);
    }
    if (spec.button && cur === -1) { const [x, y, w, h] = buttonRect(); ring(x, y, w, h); }
    // the strip: two lines, no keys line (A and B need no words)
    let s;
    if (asking) s = twoLines(asking.ask, L.ask_cols);
    else if (cur === null) s = [T.nothing, ''];
    else if (cur === -1) s = call(spec.button.strip);
    else s = call(spec.strip, things[cur]);
    s = fitStrip(s.concat(['', '']).slice(0, 2), L.ask_cols);   // engine audit E4: no line past the strip
    s.push('');
    lines.forEach((l, k) => l.set(s[k]));
    if (choosing) drawChoices();
  }

  // the box of choices, anchored at the panel's bottom right corner whatever thing it is for
  function drawChoices() {
    const B = L.choices;
    const wide = Math.max(...choosing.opts.map((o) => o.text.length)) + 1;
    const w = B.pad_x * 2 + wide * 8, h = B.pad_top + choosing.opts.length * B.row + B.pad_bottom;
    const x = B.right - w, y = B.bottom - h;
    curs.add(panel(engine, [x, y, w, h], { style: P.card }));
    choosing.opts.forEach((o, k) => {
      const ink = o.grey ? P.soft : undefined;
      curs.add(label(engine, [x + B.pad_x, y + B.pad_top + k * B.row], (k === choosing.at ? P.cursor : P.blank) + o.text, ink ? { ink } : undefined));
    });
  }

  const cap = (v) => (v ? v[0].toUpperCase() + v.slice(1) : v);

  // the action under the cursor (the thing's, or the button's), or null
  function actionHere() {
    if (cur === null) return null;
    return cur === -1 ? one(spec.button.action) : one(spec.action, things[cur]);
  }

  // do an action: ask first when it has a question, else run it
  function act(o) {
    if (o.ask) { asking = o; draw(); return; }
    run(o);
  }

  function finish() {
    if (shut) return;
    shut = true;
    drawId++;
    g.destroy();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
    done();
  }

  const ui = { close() { finish(); }, redraw() { if (!shut) { load(); draw(); } } };

  async function run(o) {
    busy = true;
    let r;
    try { r = await o.run(ui); } finally { busy = false; }
    if (r === 'close') { finish(); return; }
    if (!shut) { load(); draw(); }
  }

  async function look(t) {
    busy = true;
    pics.destroy();
    gridKey = null;   // the icons are gone under the card: the next draw makes them again
    try { await openItemCard(engine, { id: t.id, ctx: 'look' }); } catch (e) { /* a card that cannot open leaves the screen as it was */ }
    busy = false;
    if (!shut) draw();
  }

  function move(action) {
    if (cur === null) return;
    if (cur === -1) {
      if (action === 'up' && things.length) cur = Math.min(memo, things.length - 1);
    } else if (action === 'left') cur = Math.max(0, cur - 1);
    else if (action === 'right') cur = Math.min(things.length - 1, cur + 1);
    else if (action === 'up') { if (cur - cols >= 0) cur -= cols; }
    else if (action === 'down') {
      if (cur + cols < things.length) cur += cols;
      else if (Math.floor(cur / cols) < Math.floor((things.length - 1) / cols)) cur = things.length - 1;
      else if (spec.button) { memo = cur; cur = -1; }
    }
    load();
  }

  function press(action) {
    if (busy || shut) return;
    // a question in the strip: A runs the action, B drops it; nothing else
    if (asking) {
      if (action === 'a') { const o = asking; asking = null; run(o); }
      else if (action === 'b') { asking = null; draw(); }
      return;
    }
    // the box of choices: up and down move, A picks, B closes it; nothing else
    if (choosing) {
      const n = choosing.opts.length;
      if (action === 'up') { choosing.at = Math.max(0, choosing.at - 1); draw(); }
      else if (action === 'down') { choosing.at = Math.min(n - 1, choosing.at + 1); draw(); }
      else if (action === 'b') { choosing = null; draw(); }
      else if (action === 'a') {
        const pick = choosing.opts[choosing.at];
        choosing = null;
        if (pick.look) look(things[cur]); else act(pick.o);
      }
      return;
    }
    if (action === 'b') { finish(); return; }
    if (['up', 'down', 'left', 'right'].includes(action)) { move(action); draw(); return; }
    if (action === 'a') {
      if (cur === null) return;
      const o = actionHere();
      if (cur === -1) { if (o) act(o); return; }
      // one choice (no action): A looks; more: the box, Look first
      if (!o) { look(things[cur]); return; }
      choosing = { at: 0, opts: [{ text: T.look_choice, look: true }, { text: cap(o.verb), grey: !!o.grey, o }] };
      draw();
    }
  }

  load();
  draw();
  return new Promise((resolve) => { done = resolve; mode.press = press; });
}
