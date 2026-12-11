// pages/sheet.js — the character sheet inline (step 895).
// Named exports only. Draws only through the engine object it receives.

import { group, panel, label, portrait } from './parts.js';
import { derive, mod } from '../core/hero.js';
import { explain } from '../core/statcard.js';

/** Substitute {key} placeholders in a template string. */
function tpl(s, v) {
  return s.replace(/\{(\w+)\}/g, (_, k) => v[k] !== undefined ? String(v[k]) : '');
}

/**
 * openSheet(engine) — open the character sheet page.
 * Returns a promise resolved when the page closes (on 'b').
 */
export async function openSheet(engine) {
  const L = engine.content.layouts.character;
  const T = engine.content.texts.sheet;
  const hero = engine.state.hero;
  const W = engine.config.SCREEN.W;
  const H = engine.config.SCREEN.H;
  const parts = engine.content.layouts.parts;

  let _resolve;
  const closed = new Promise((r) => { _resolve = r; });

  let drawn = false;
  // The line cursor (11 Dec): up/down walk the lines (HP, the six scores, then the four numbers), left/right jump between the
  // two columns at the same row, A opens that line's card (openStatCard below).
  const LINES = ['hp', ...engine.content.layouts.character.abilities.order, ...engine.content.layouts.character.right.order];
  let at = 1;
  let cursorG = null;
  let busy = false;
  const mode = {
    name: 'page:sheet',
    press(action) {
      if (!drawn || busy) return;
      const nA = engine.content.layouts.character.abilities.order.length;
      if (action === 'up' || action === 'down') {
        at = (at + (action === 'down' ? 1 : LINES.length - 1)) % LINES.length;
        drawCursor();
        return;
      }
      if (action === 'left' || action === 'right') {
        if (at >= 1 && at <= nA && action === 'right') at = Math.min(LINES.length - 1, nA + at);
        else if (at > nA && action === 'left') at = Math.min(nA, at - nA);
        drawCursor();
        return;
      }
      if (action === 'a') {
        busy = true;
        openStatCard(engine, LINES[at]).finally(() => { busy = false; });
        return;
      }
      if (action === 'b') {
        if (cursorG) cursorG.destroy();
        g.destroy();
        engine.input.pop(mode);
        if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
          engine.hud.show(true);
        }
        _resolve();
      }
    },
  };

  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  const g = group();

  // 1. Ground, panel, strip.
  g.add(engine.draw.rect('page', 0, 0, W, H, parseInt(L.ground.slice(1), 16), 1));
  g.add(panel(engine, L.panel, { style: parts.card }));
  g.add(panel(engine, L.strip, { style: parts.card }));

  // 2. Title in capitals.
  g.add(label(engine, L.title, tpl(T.title, { name: hero.name, cls: hero.cls }).toUpperCase(), { ink: parts.title_ink }));

  // 3. Portrait square with frame, then portrait.
  g.add(engine.draw.box('page', L.portrait[0] - 1, L.portrait[1] - 1, 66, 66, {
    fill: parseInt(L.portrait_back.slice(1), 16),
    edge: parseInt(L.frame.slice(1), 16),
    alpha: 1,
    radius: 0,
  }));

  const undo = (e) => {
    g.destroy();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
    throw e;
  };
  g.add(await portrait(engine, L.portrait, engine.content.cast.hero.id, 'calm').catch(undo));

  // 4. Level.
  g.add(label(engine, L.level, tpl(T.level, { level: hero.level })));

  // 5. HP then XP bars.
  const d = derive(hero, engine.content.items, engine.content.srd.rules);

  function drawBar(B, part, ink) {
    const [x, y, w, h] = B.bar;
    g.add(engine.draw.box('page', x - 1, y - 1, w + 2, h + 2, {
      fill: parseInt(L.bar_back.slice(1), 16),
      edge: parseInt(L.bar_edge.slice(1), 16),
      alpha: 1, radius: 0,
    }));
    const fw = Math.round(w * part);
    if (fw > 0) {
      g.add(engine.draw.rect('page', x, y, fw, h, ink, 1));
    }
  }

  // HP bar.
  const hp = hero.hp ?? d.maxHp;
  const hpPart = hp / d.maxHp;
  const hpInk = hpPart <= L.hp.low ? parseInt(L.hp.low_ink.slice(1), 16) : parseInt(L.hp.ink.slice(1), 16);
  g.add(label(engine, L.hp.label, T.hp));
  drawBar(L.hp, Math.max(0, Math.min(1, hpPart)), hpInk);
  g.add(label(engine, L.hp.value, hp + '/' + d.maxHp));

  // XP bar.
  const rules = engine.content.srd.rules;
  const start = rules.level_xp[hero.level - 1];
  const next = d.xpNext;
  const xpPart = next === null ? 1 : (hero.xp - start) / (next - start);
  g.add(label(engine, L.xp.label, T.xp));
  drawBar(L.xp, Math.max(0, Math.min(1, xpPart)), parseInt(L.xp.ink.slice(1), 16));
  g.add(label(engine, L.xp.value, next === null ? String(hero.xp) : hero.xp + '/' + next));

  // 6. Ability scores.
  const order = L.abilities.order;
  order.forEach((k, j) => {
    const score = hero.stats[k];
    const m = mod(score);
    const sign = m >= 0 ? '+' : '';
    const scoreStr = String(score).padStart(2, ' ');
    g.add(label(engine, [L.abilities.x, L.abilities.y + j * L.abilities.gap],
      `${T.stats[k]} ${scoreStr} ${sign}${m}`));
  });

  // 7. Right column: attack, damage, ac, speed.
  const signed = (n) => (n >= 0 ? '+' : '') + n;
  const rightOrder = L.right.order;
  rightOrder.forEach((k, j) => {
    const y = L.right.y + j * L.right.gap;
    g.add(label(engine, [L.right.x, y], T.labels[k], { ink: parts.soft }));
    if (k === 'attack') {
      g.add(label(engine, [L.right.value_x, y], signed(d.attack)));
    } else if (k === 'damage') {
      g.add(label(engine, [L.right.value_x, y], String(d.damage)));
    } else if (k === 'ac') {
      g.add(label(engine, [L.right.value_x, y], String(d.ac)));
    } else if (k === 'speed') {
      g.add(label(engine, [L.right.value_x, y], tpl(T.speed_value, { speed: engine.content.game.start.hero.speed })));
    }
  });

  // 8. Strip text.
  const isMaxLevel = next === null;
  const stripText = isMaxLevel
    ? tpl(T.strip_max, { level: hero.level })
    : tpl(T.strip, { level: hero.level, left: next - hero.xp, next: hero.level + 1 });
  g.add(label(engine, L.lines[0], stripText));

  // 9. The line cursor: an outline round the chosen line.
  function lineBox(key) {
    const C = L.cursor;
    const order = L.abilities.order;
    const row = 11;
    if (key === 'hp') return [L.hp.label[0], L.hp.label[1], C.hp_w, row];
    const j = order.indexOf(key);
    if (j >= 0) return [L.abilities.x, L.abilities.y + j * L.abilities.gap, C.ability_w, row];
    const k = L.right.order.indexOf(key);
    return [L.right.x, L.right.y + k * L.right.gap, C.right_w, row];
  }
  function drawCursor() {
    if (cursorG) cursorG.destroy();
    cursorG = group();
    const [x0, y0, w0, h0] = lineBox(LINES[at]);
    const [px, py] = L.cursor.pad;
    const x = x0 - px, y = y0 - py, w = w0 + 2 * px, h = h0 + py;
    const ink = parseInt(L.cursor.ink.slice(1), 16);
    for (const [rx, ry, rw, rh] of [[x, y, w, 1], [x, y + h - 1, w, 1], [x, y, 1, h], [x + w - 1, y, 1, h]]) {
      cursorG.add(engine.draw.rect('page', rx, ry, rw, rh, ink, 1));
    }
  }
  drawCursor();

  drawn = true;
  return closed;
}

/** Wrap text into rows of at most `cols` letters (as pages/itemcard.js). */
function wrap(text, cols) {
  const out = [];
  let row = '';
  for (const w of text.split(' ')) {
    if (!row) row = w;
    else if (row.length + 1 + w.length <= cols) row += ' ' + w;
    else { out.push(row); row = w; }
  }
  if (row) out.push(row);
  return out;
}

/**
 * openStatCard(engine, key) -> Promise: one sheet line's card (the author, 11 Dec: "A deep dive per line (INT STR) just like we
 * have on items"). Built like the item card (layouts.card3): a header with the line's name and value, then "What it is" and
 * "Where it comes from" (core/statcard.js explain(), each piece said by texts.sheet.cards.rows). A or B closes it.
 */
export async function openStatCard(engine, key) {
  const L = engine.content.layouts.card3;
  const T = engine.content.texts.sheet.cards;
  const W = engine.config.SCREEN.W;
  const H = engine.config.SCREEN.H;
  const hero = engine.state.hero;
  const ex = explain(key, hero, engine.content.items, engine.content.srd.rules, engine.content.game.start.hero.speed);
  const fromRows = ex.pieces.flatMap((p) => {
    const t = T.rows[p.k];
    if (t === undefined) throw new Error(`texts.sheet.cards.rows has no "${p.k}"`);
    return wrap(tpl(t, p), L.cols);
  });
  const whatRows = wrap(T.what[key], L.cols);
  const value = key === 'speed' ? tpl(engine.content.texts.sheet.speed_value, { speed: ex.value }) : ex.value;

  const mode = { name: 'page:statcard', press() {} };
  engine.input.push(mode);
  const g = group();
  g.add(engine.draw.rect('page', 0, 0, W, H, parseInt(L.ground.slice(1), 16), 1));
  g.add(panel(engine, L.header, { style: L.box }));
  g.add(label(engine, [L.x + L.pad_x, L.name[1]], T.titles[key], { ink: L.name_ink }));
  g.add(label(engine, [L.x + L.pad_x, L.line[1]], value, { ink: L.soft }));

  function drawBox(y, h, heading, rows) {
    g.add(panel(engine, [L.x, y, L.w, h], { style: L.box }));
    g.add(label(engine, [L.x + L.pad_x, y + L.head_y], heading, { ink: L.head_ink }));
    g.add(engine.draw.rect('page', L.x + L.pad_x, y + L.rule_y, L.w - 2 * L.pad_x, 1, parseInt(L.rule_ink.slice(1), 16), 1));
    rows.forEach((r, i) => g.add(label(engine, [L.x + L.pad_x, y + L.first_row + i * L.row], r)));
  }
  const fromH = L.box_pad + fromRows.length * L.row;
  const fromY = L.bottom - fromH;
  drawBox(fromY, fromH, T.from_head, fromRows);
  drawBox(L.story_y, fromY - L.between - L.story_y, T.what_head, whatRows);

  return new Promise((resolve) => {
    mode.press = (action) => {
      if (action === 'a' || action === 'b') {
        g.destroy();
        engine.input.pop(mode);
        resolve();
      }
    };
  });
}
