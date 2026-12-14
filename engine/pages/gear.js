// pages/gear.js — the Gear page (step 898): Rowan in the middle and his twelve places around him, in the inline frame (a ground, a panel
// with a capitals title, a bottom strip; board/designs/gear-v2 and board/designs/inline-all "Gear", approved 29 Nov). The right side shows
// everything in the bag that can be worn, in one grid, and his AC / Hit / Dmg (the author, 4 Dec: "The bag on the inventory should not
// be square by square. One general 'things on the bag you could wear' that shows everything and then land in the right square", as
// Exiled Kingdoms does). A selects, B goes back, no keys line (step 893's rule). The arrows go from the places into the grid (right from
// the right-hand column) and back (left from the grid's first column). A on a place: Look first, Change (to the first thing that fits
// it, in the grid), Take off; one choice: A does it. On a thing in the grid, its place is marked; A: Look, Wear; Wear puts it on its
// place (a free ring finger first; what was worn goes back into the bag) and the cursor lands on that place. B in the grid returns to
// the places.
// Named exports only. Draws only through the engine object. Pure engine code.
import { group, panel, label, icon, sprite } from './parts.js';
import { openItemCard } from './itemcard.js';
import { wear, takeOff } from '../core/bag.js';
import { derive, outfit } from '../core/hero.js';
import { facts } from '../core/itemfacts.js';

const hex = (s) => parseInt(s.slice(1), 16);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? String(v[k]) : ''));
const signed = (n) => (n >= 0 ? '+' : '') + n;

/** The place an item fits: its slot, else its kind when that is weapon, armor or shield; null when it cannot be worn. */
function fitsOf(item) {
  if (!item) return null;
  return item.slot || (['weapon', 'armor', 'shield'].includes(item.kind) ? item.kind : null);
}

/** openGear(engine) — open the Gear page; resolves when it closes. */
export async function openGear(engine) {
  const L = engine.content.layouts.gear;
  const T = engine.content.texts.gear;
  const P = engine.content.layouts.parts;
  const C = engine.content;
  const S = engine.state;
  const items = C.items;
  const mode = { name: 'page:gear', press() {} };
  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  const g = group();
  g.add(engine.draw.rect('page', 0, 0, engine.config.SCREEN.W, engine.config.SCREEN.H, hex(L.ground), 1));
  g.add(panel(engine, L.panel, { style: P.card }));
  g.add(panel(engine, L.strip, { style: P.card }));
  g.add(label(engine, L.title, T.title, { ink: P.title_ink }));
  g.add(engine.draw.rect('page', L.doll[0], L.doll[1], L.doll[2], L.doll[3], hex(L.doll_fill), 1));
  const lines = L.lines.map((at) => g.add(label(engine, at, '')));
  let man = group(), dyn = group(), pics = group();
  let curs = group();   // the rings and the box of choices: drawn again on every press (engine audit F11)
  let gridKey = null;   // what the slots, icons and numbers were drawn for: the same again keeps them
  g.add(man); g.add(dyn); g.add(pics); g.add(curs);

  const places = L.places;
  let at = 0;            // the place under the cursor
  let inBag = false;     // the cursor is in the bag's grid
  let k = 0;             // the thing under the cursor in the grid
  let top = 0;           // the grid's first row shown
  let choosing = null;   // the box of choices: {opts: [{text, run}], at}
  let busy = false, shut = false, drawId = 0, manId = 0, done;
  const per = L.grid_cols * L.grid_rows;

  const placeXY = (p) => [L.cols[p.at[0]], L.rows[p.at[1]]];
  const wornIn = (p) => S.hero.worn[p.worn] || null;
  const word = (p) => T.places[p.id];
  // the bag's things that fit a place (not worn: the bag holds only what is not worn), by name
  function fitting(p) {
    return Object.keys(S.bag).filter((id) => S.bag[id] > 0 && fitsOf(items[id]) === p.fits)
      .sort((a, b) => items[a].name.localeCompare(items[b].name));
  }
  // everything in the bag that can be worn, in the places' order, then by name
  const order = (id) => places.findIndex((p) => p.fits === fitsOf(items[id]));
  function wearables() {
    return Object.keys(S.bag).filter((id) => S.bag[id] > 0 && order(id) >= 0)
      .sort((a, b) => order(a) - order(b) || items[a].name.localeCompare(items[b].name));
  }
  // the place a thing goes on: the first of its places that is free, else the first (a second ring goes on the free finger)
  function placeOf(id) {
    const all = places.map((p, j) => j).filter((j) => places[j].fits === fitsOf(items[id]));
    return all.find((j) => !wornIn(places[j])) ?? all[0];
  }

  function ring(x, y, w, h, inkName = L.cursor_ink) {
    const ink = hex(inkName), t = L.ring;
    for (const r of [[x - t - 1, y - t - 1, w + 2 * t + 2, t], [x - t - 1, y + h + 1, w + 2 * t + 2, t], [x - t - 1, y - 1, t, h + 2], [x + w + 1, y - 1, t, h + 2]]) {
      curs.add(engine.draw.rect('page', r[0], r[1], r[2], r[3], ink, 1));
    }
  }

  function slot(x, y, id, id0) {
    dyn.add(engine.draw.box('page', x, y, L.slot, L.slot, { fill: hex(id ? L.slot_fill : L.empty_fill), edge: hex(id ? L.slot_edge : L.empty_edge), alpha: 1, radius: 0 }));
    if (id) {
      const f = facts(id, S, C);
      if (f.icon) icon(engine, [x + L.icon_d, y + L.icon_d], f.icon).then((h) => { if (id0 === drawId && !busy && !shut) pics.add(h); else { h.destroy(); if (id0 === drawId) gridKey = null; } }).catch(() => {});
    }
  }

  // The hero at 2x in the middle, in the sheet his clothes give (drawn again after a change; step 922: layouts.gear.hero)
  function drawMan() {
    man.destroy(); man = group(); g.add(man);
    const id = ++manId;
    const sheet = C.cast.hero.sheets[outfit(S.hero, items, C.cast)];
    sprite(engine, L.hero, sheet, C.cast.frame.stand.down, L.hero_scale)
      .then((h) => { if (id === manId && !shut) man.add(h); else h.destroy(); }).catch(() => {});
  }

  function stripLines() {
    const p = places[at];
    if (inBag) {
      const id = wearables()[k];
      if (!id) return ['', ''];
      const p = places[placeOf(id)];
      const was = wornIn(p);
      const l1 = was ? fill(T.for_worn, { name: items[id].name, was: items[was].name }) : items[id].name;
      const before = derive(S.hero, items, C.srd.rules);
      const after = derive({ ...S.hero, worn: { ...S.hero.worn, [p.worn]: id } }, items, C.srd.rules);
      const l2 = p.fits === 'weapon' ? fill(T.dmg, { now: after.damage, was: before.damage }) : fill(T.ac, { now: after.ac, was: before.ac });
      return [l1, l2];
    }
    const id = wornIn(p);
    const name = word(p).toUpperCase();
    if (id) return [fill(T.place, { place: name, name: items[id].name }), facts(id, S, C).facts[0] || ''];
    const n = fitting(p).length;
    return [name, n === 0 ? T.fit_none : n === 1 ? T.fit_one : fill(T.fit_many, { n })];
  }

  function draw() {
    curs.destroy(); curs = group(); g.add(curs);
    // the twelve places; with the cursor on a thing in the bag, the place it would go on is marked
    const fit = wearables();
    const goes = inBag && fit[k] ? placeOf(fit[k]) : -1;
    const maxTop = Math.max(0, Math.ceil(fit.length / L.grid_cols) - L.grid_rows);
    if (top > maxTop) top = maxTop;
    const d = derive(S.hero, items, C.srd.rules);
    const key = JSON.stringify([places.map(wornIn), top, fit, d.ac, d.attack, d.damage]);
    // the slots, the icons and the numbers as they were: kept, only the rings move (engine audit F11, 14 Dec: every arrow press
    // made them all again and loaded every icon again)
    if (key !== gridKey) {
      gridKey = key;
      dyn.destroy(); dyn = group(); g.add(dyn);
      pics.destroy(); pics = group(); g.add(pics);
      const id0 = ++drawId;
      places.forEach((p) => { const [x, y] = placeXY(p); slot(x, y, wornIn(p), id0); });
      // the right side: everything in the bag that can be worn, then his numbers
      dyn.add(label(engine, L.fits_title, T.fits, { ink: P.soft }));
      for (let c = 0; c < per; c++) {
        const n = top * L.grid_cols + c;
        const x = L.grid[0] + (c % L.grid_cols) * L.pitch, y = L.grid[1] + Math.floor(c / L.grid_cols) * L.pitch;
        slot(x, y, fit[n] || null, id0);
      }
      if (top > 0) dyn.add(label(engine, L.more_up, P.more_up));
      if ((top + L.grid_rows) * L.grid_cols < fit.length) dyn.add(label(engine, L.more_down, P.more_down));
      T.stats.forEach((s, j) => dyn.add(label(engine, L.stats[j], fill(s, { ac: d.ac, hit: signed(d.attack), dmg: d.damage }))));
    }
    // the cursor's ring, and the place a thing in the bag would go on
    places.forEach((p, j) => {
      const [x, y] = placeXY(p);
      if (!inBag && j === at) ring(x, y, L.slot, L.slot);
      if (j === goes) ring(x, y, L.slot, L.slot, L.target_ink || P.soft);
    });
    if (inBag && k >= top * L.grid_cols && k < (top + L.grid_rows) * L.grid_cols) {
      const c = k - top * L.grid_cols;
      ring(L.grid[0] + (c % L.grid_cols) * L.pitch, L.grid[1] + Math.floor(c / L.grid_cols) * L.pitch, L.slot, L.slot);
    }
    // the strip: two lines about the thing under the cursor, no keys line
    const s = stripLines();
    lines.forEach((l, j) => l.set(s[j] || ''));
    if (choosing) drawChoices();
  }

  // the box of choices, anchored at the panel's bottom right corner (layouts.gear.choices), as on the item screen
  function drawChoices() {
    const B = L.choices;
    const wide = Math.max(...choosing.opts.map((o) => o.text.length)) + 1;
    const w = B.pad_x * 2 + wide * 8, h = B.pad_top + choosing.opts.length * B.row + B.pad_bottom;
    const x = B.right - w, y = B.bottom - h;
    curs.add(panel(engine, [x, y, w, h], { style: P.card }));
    choosing.opts.forEach((o, j) => curs.add(label(engine, [x + B.pad_x, y + B.pad_top + j * B.row], (j === choosing.at ? P.cursor : P.blank) + o.text)));
  }

  function finish() {
    if (shut) return;
    shut = true; drawId++; manId++;
    g.destroy();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
    done();
  }

  async function look(id) {
    busy = true;
    pics.destroy();
    gridKey = null;   // the icons are gone under the card: the next draw makes them again
    try { await openItemCard(engine, { id, ctx: 'look' }); } catch (e) { /* a card that cannot open leaves the page as it was */ }
    busy = false;
    if (!shut) draw();
  }

  function changed() {
    if (engine.actors && engine.actors.setOutfit) engine.actors.setOutfit(outfit(S.hero, items, C.cast));
    drawMan();
  }

  // put a thing on its place; the cursor lands there
  function putOn(id) {
    const j = placeOf(id);
    wear(S, id, { ...items[id], slot: places[j].worn });
    if (engine.triggers) engine.triggers.fire('wear', { item: id });
    inBag = false; k = 0; top = 0; at = j;
    changed();
  }

  // into the grid at a thing (its row shown)
  function toBag(n) {
    inBag = true; k = Math.max(0, n);
    const row = Math.floor(k / L.grid_cols);
    top = Math.max(0, row - L.grid_rows + 1);
  }

  function offWith() {
    takeOff(S, places[at].worn);
    changed();
  }

  // the choices for the place or the bag thing under the cursor: Look first
  function options() {
    const p = places[at];
    if (inBag) {
      const id = wearables()[k];
      if (!id) return [];
      return [{ text: T.look, run: () => look(id) }, { text: fitsOf(items[id]) === 'weapon' ? T.wield : T.wear, run: () => putOn(id) }];
    }
    const id = wornIn(p);
    const out = [];
    if (id) out.push({ text: T.look, run: () => look(id) });
    const first = fitting(p)[0];
    if (first) out.push({ text: T.change, run: () => toBag(wearables().indexOf(first)) });
    if (id) out.push({ text: T.off, run: () => offWith() });
    return out;
  }

  // the next place from the cursor in a direction, along its row or column (the middle is Rowan's); none: stay
  function step(dx, dy) {
    const [c, r] = places[at].at;
    for (let n = 1; n < 4; n++) {
      const j = places.findIndex((p) => p.at[0] === c + dx * n && p.at[1] === r + dy * n);
      if (j >= 0) return j;
    }
    return at;
  }

  function moveBag(action) {
    const n = wearables().length, cols = L.grid_cols;
    if (action === 'left' && k % cols === 0) { inBag = false; k = 0; top = 0; return; }   // back to the places
    if (action === 'left') k = Math.max(0, k - 1);
    else if (action === 'right') k = Math.min(n - 1, k + 1);
    else if (action === 'up') { if (k - cols >= 0) k -= cols; }
    else if (action === 'down') { if (k + cols < n) k += cols; else if (Math.floor(k / cols) < Math.floor((n - 1) / cols)) k = n - 1; }
    const row = Math.floor(k / cols);
    if (row < top) top = row;
    if (row >= top + L.grid_rows) top = row - L.grid_rows + 1;
  }

  function press(action) {
    if (busy || shut) return;
    if (choosing) {
      const n = choosing.opts.length;
      if (action === 'up') { choosing.at = Math.max(0, choosing.at - 1); draw(); }
      else if (action === 'down') { choosing.at = Math.min(n - 1, choosing.at + 1); draw(); }
      else if (action === 'b') { choosing = null; draw(); }
      else if (action === 'a') { const o = choosing.opts[choosing.at]; choosing = null; o.run(); if (!busy && !shut) draw(); }
      return;
    }
    if (action === 'b') {
      if (inBag) { inBag = false; k = 0; top = 0; draw(); return; }
      finish(); return;
    }
    if (['up', 'down', 'left', 'right'].includes(action)) {
      if (inBag) moveBag(action);
      else {
        const was = at;
        at = step(action === 'left' ? -1 : action === 'right' ? 1 : 0, action === 'up' ? -1 : action === 'down' ? 1 : 0);
        // right from the right-hand column: into the grid, at the row level with the place (the grid's first row for the top two)
        if (action === 'right' && at === was && wearables().length) {
          const n = Math.min(places[at].at[1], L.grid_rows - 1) * L.grid_cols;
          toBag(n < wearables().length ? n : 0);
        }
      }
      draw(); return;
    }
    if (action === 'a') {
      const opts = options();
      if (opts.length === 0) return;
      if (opts.length === 1) { opts[0].run(); if (!busy && !shut) draw(); return; }
      choosing = { at: 0, opts };
      draw();
    }
  }

  drawMan();
  draw();
  return new Promise((resolve) => { done = resolve; mode.press = press; });
}
