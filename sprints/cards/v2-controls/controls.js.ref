import { group, label } from './parts.js';

/**
 * openControls(engine) — the Controls page (step 910; approved 30 Nov). The Prologue cover's look: the veil, the red ribbon with its
 * notch, the heading and the thin rule; then one row per button from texts.controls_page.rows: its cream sign (a disc with a letter,
 * a pill with a word, or the d-pad's cross), what it does, and under that its keys as small caps, keyboard first ("Keys"), then the
 * pad ("Pad"). The corner says "(B) Back". A or B closes it. Pushes mode 'page:controls'; resolves when closed.
 */
export async function openControls(engine) {
  const L = engine.content.layouts.controls;
  const T = engine.content.texts.controls_page;
  const SCREEN = engine.config.SCREEN;
  const hex = (h) => parseInt(String(h).slice(1), 16);
  const width = (s) => engine.text.width(s);
  const g = group();
  const rect = (r, ink) => g.add(engine.draw.rect('page', r[0], r[1], r[2], r[3], hex(ink), 1));
  const write = (at, text, ink) => g.add(label(engine, at, text, { ink }));

  let resolveClosed;
  let open = true;
  const mode = {
    name: 'page:controls',
    press(action) {
      if (action === 'a' || action === 'b') close();
    },
  };
  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  // the cover's frame
  rect([0, 0, SCREEN.W, SCREEN.H], L.veil);
  rect(L.ribbon, L.ribbon_ink);
  for (const n of L.notch) rect(n, L.veil);
  write(L.heading, T.heading, L.heading_ink);
  rect(L.rule, L.rule_ink);

  // a sign at (x, y); returns its width
  function sign(row, x, y) {
    const S = L.sign;
    if (row.sign === 'cross') {
      const a = S.arm, s = S.size, m = Math.floor((s - a) / 2);
      rect([x + m, y, a, s], S.ink);
      rect([x, y + m, s, a], S.ink);
      return s;
    }
    const w = row.sign === 'pill' ? width(row.mark) + 2 * S.pill_pad : S.size;
    g.add(engine.draw.box('page', x, y, w, S.size, { fill: hex(S.ink), edge: hex(S.ink), alpha: 1, radius: S.size / 2 }));
    const mx = row.sign === 'pill' ? S.pill_pad : S.mark[0];
    write([x + mx, y + S.mark[1]], row.mark, S.mark_ink);
    return w;
  }

  // a word in soft ink, then its caps; returns the x after them
  function keys(word, caps, x, y) {
    const K = L.keys, C = K.cap;
    write([x, y + C.text_dy], word, K.label_ink);
    x += width(word) + K.label_gap;
    for (const c of caps) {
      const w = width(c) + 2 * C.pad;
      g.add(engine.draw.box('page', x, y, w, C.h, { fill: hex(C.fill), edge: hex(C.edge), alpha: 1, radius: 0 }));
      write([x + C.pad, y + C.text_dy], c, C.ink);
      x += w + C.gap;
    }
    return x - C.gap;
  }

  T.rows.forEach((row, i) => {
    const x = L.rows.x, y = L.rows.y + i * L.rows.step;
    const tx = x + sign(row, x, y) + L.what.gap;
    write([tx, y + L.what.dy], row.what, L.what.ink);
    const after = keys(T.keys, row.keys, tx, y + L.keys.dy);
    keys(T.pad, row.pad, after + L.keys.group_gap, y + L.keys.dy);
  });

  // the corner: (B) Back
  const B = L.back;
  g.add(engine.draw.box('page', ...B.disc, { fill: hex(L.sign.ink), edge: hex(L.sign.ink), alpha: 1, radius: B.disc[2] / 2 }));
  write(B.mark, T.back_mark, L.sign.mark_ink);
  write(B.at, T.back, B.ink);

  function close() {
    if (!open) return;
    open = false;
    g.destroy();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
    resolveClosed();
  }

  return new Promise((resolve) => { resolveClosed = resolve; });
}
