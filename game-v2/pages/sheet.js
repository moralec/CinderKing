// pages/sheet.js — the character sheet inline (step 895).
// Named exports only. Draws only through the engine object it receives.

import { group, panel, label, portrait } from './parts.js';
import { derive, mod } from '../core/hero.js';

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
  const mode = {
    name: 'page:sheet',
    press(action) {
      if (action === 'b' && drawn) {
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

  drawn = true;
  return closed;
}
