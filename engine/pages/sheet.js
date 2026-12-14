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
/**
 * opts.from (11 Dec): the level before a level-up; the sheet then marks what rose (+N in the gain ink) and its strip says so.
 */
export async function openSheet(engine, opts = {}) {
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
  // two columns at the same row; the strip under them says what the line is and where its number comes from (11 Dec: the card page
  // is gone, the author: "I will add weapon modifiers in the same place and that prevents the need for a second page").
  const LINES = ['hp', ...engine.content.layouts.character.abilities.order, ...engine.content.layouts.character.right.order];
  let at = 1;
  let cursorG = null;
  const mode = {
    name: 'page:sheet',
    press(action) {
      if (!drawn) return;
      const nA = engine.content.layouts.character.abilities.order.length;
      if (action === 'up' || action === 'down') {
        at = (at + (action === 'down' ? 1 : LINES.length - 1)) % LINES.length;
        drawCursor();
        drawWhat();
        return;
      }
      if (action === 'left' || action === 'right') {
        if (at >= 1 && at <= nA && action === 'right') at = Math.min(LINES.length - 1, nA + at);
        else if (at > nA && action === 'left') at = Math.min(nA, at - nA);
        drawCursor();
        drawWhat();
        return;
      }
      if (action === 'b') {
        if (cursorG) cursorG.destroy();
        if (whatG) whatG.destroy();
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
  // what rose since opts.from: the same hero a level lower (a level changes only HP and proficiency in these rules)
  const before = opts.from ? derive({ ...hero, level: opts.from }, engine.content.items, engine.content.srd.rules) : null;
  const gain = (n, x, y) => { if (n > 0) g.add(label(engine, [x, y], '+' + n, { ink: L.gain.ink })); };
  if (before) gain(d.maxHp - before.maxHp, L.hp.value[0] + L.gain.hp_dx, L.hp.value[1]);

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
      tpl(T.ability_row, { ab: T.stats[k], score: scoreStr, mod: sign + m })));
  });

  // 7. Right column: attack, damage, ac, speed.
  const signed = (n) => (n >= 0 ? '+' : '') + n;
  const rightOrder = L.right.order;
  rightOrder.forEach((k, j) => {
    const y = L.right.y + j * L.right.gap;
    g.add(label(engine, [L.right.x, y], T.labels[k], { ink: parts.soft }));
    if (k === 'attack') {
      g.add(label(engine, [L.right.value_x, y], signed(d.attack)));
      if (before) gain(d.attack - before.attack, L.right.value_x + L.gain.attack_dx, y);
    } else if (k === 'damage') {
      g.add(label(engine, [L.right.value_x, y], String(d.damage)));
    } else if (k === 'ac') {
      g.add(label(engine, [L.right.value_x, y], String(d.ac)));
    } else if (k === 'speed') {
      g.add(label(engine, [L.right.value_x, y], tpl(T.speed_value, { speed: engine.content.game.start.hero.speed })));
    }
  });

  // 8. The strip.
  // The strip (11 Dec): what the line under the arrow is, in SRD 5.1's words (texts.sheet.cards.what, the card's "What it is"), with
  // the whole strip for it (the XP bar already says how far the next level is). After a level-up it first says what rose, in the
  // gain ink, until the arrow moves.
  let levelLine = null;
  if (before) {
    const ups = [];
    if (d.maxHp > before.maxHp) ups.push(tpl(T.gain_hp, { n: d.maxHp - before.maxHp }));
    if (d.attack > before.attack) ups.push(tpl(T.gain_attack, { n: d.attack - before.attack }));
    levelLine = label(engine, L.lines[0], tpl(T.strip_level_up, { level: hero.level, ups: ups.join(' ') }), { ink: L.gain.ink });
    g.add(levelLine);
  }
  // under it, what the line under the arrow is (texts.sheet.cards.what, the card's "What it is"; the author, 11 Dec: "DND voice")
  let whatG = null;
  function drawWhat(first) {
    if (whatG) whatG.destroy();
    whatG = group();
    if (first && levelLine) return;
    if (levelLine) { levelLine.destroy(); levelLine = null; }
    // the words in the soft ink, what it does in the ink, on its own row
    const [words, does] = about(engine, LINES[at]);
    // engine audit E4: held to the strip's room (a fifth row ran past it)
    const rows = stripRows(words, does, L.what.cols, stripRoom(L));
    rows.forEach(([r, ink], i) => whatG.add(label(engine, [L.what.x, L.what.y + i * L.what.row], r, ink ? { ink: parts.soft } : {})));
  }

  // 9. The line cursor: the menus' arrow before the chosen line.
  function lineBox(key) {
    if (key === 'hp') return L.hp.label;
    const j = L.abilities.order.indexOf(key);
    if (j >= 0) return [L.abilities.x, L.abilities.y + j * L.abilities.gap];
    const k = L.right.order.indexOf(key);
    return [L.right.x, L.right.y + k * L.right.gap];
  }
  function drawCursor() {
    // The text arrow, as every list and menu uses (layouts.parts.cursor; the author, 11 Dec: "be consistent with the way we select
    // text (arrow). Red box is to select objects").
    if (cursorG) cursorG.destroy();
    cursorG = group();
    const [x, y] = lineBox(LINES[at]);
    cursorG.add(label(engine, [x - L.cursor.gap, y], parts.cursor));
  }
  drawCursor();
  drawWhat(true);

  drawn = true;
  return closed;
}

/**
 * about(engine, key) -> [words, rest]: what a sheet line is, in words: an ability in plain words for its score (texts.sheet.cards.bands, the
 * first band whose top is at or over the score) and what its modifier does (cards.does); any other line, cards.short and its parts
 * (core/statcard.js explain(), each said by cards.parts).
 * The author, 11 Dec: "instead of a definition we should make a description in words".
 */
export function about(engine, key) {
  const C = engine.content.texts.sheet.cards;
  const hero = engine.state.hero;
  const ex = explain(key, hero, engine.content.items, engine.content.srd.rules, engine.content.game.start.hero.speed);
  const part = (p) => {
    const t = C.parts[p.k];
    if (t === undefined) throw new Error(`texts.sheet.cards.parts has no "${p.k}"`);
    return tpl(t, p);
  };
  const bands = C.bands && C.bands[key];
  if (!bands) {
    // the other lines: a short line, then its parts as one sentence ("Rapier 1d8, STR +3.")
    const parts = ex.pieces.filter((p) => p.k !== 'total').map(part);
    return [C.short[key], parts.join(', ') + '.'];
  }
  const score = hero.stats[key];
  const m = mod(score);
  const band = bands.find(([top]) => score <= top) || bands[bands.length - 1];
  // a worn thing that raises the score is said after what it does (core/statcard.js score_item)
  const raised = ex.pieces.filter((p) => p.k === 'score_item').map(part);
  return [band[1], [tpl(C.does[key], { m: (m >= 0 ? '+' : '') + m }), ...raised].join(' ')];
}

/** Engine audit E4: the rows the sheet's strip has room for (layouts.character strip [x, y, w, h], what {y, row}). */
export function stripRoom(Lc) {
  return Math.floor((Lc.strip[1] + Lc.strip[3] - Lc.what.y) / Lc.what.row);
}

/** The strip's rows, [text, 'soft'|null]: the words (soft ink), then what it does, at most `max` rows (Infinity: all). */
export function stripRows(words, does, cols, max = Infinity) {
  const rows = wrap(words, cols).map((r) => [r, 'soft']).concat(does ? wrap(does, cols).map((r) => [r, null]) : []);
  return rows.slice(0, max);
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
