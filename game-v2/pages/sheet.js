// pages/sheet.js — the character sheet (step 650 of 3).
// Named exports only. Draws only through the engine object it receives.

import { group, panel, label, icon, portrait } from './parts.js';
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
  const L = engine.content.layouts.sheet;
  const T = engine.content.texts.sheet;
  const hero = engine.state.hero;
  const W = engine.config.SCREEN.W;
  const H = engine.config.SCREEN.H;

  let _resolve;
  const closed = new Promise((r) => { _resolve = r; });

  // Keys before the drawing has finished are ignored (card 650): a B while the portrait loaded closed the page, and the rest was then
  // drawn into the freed group and stayed on the screen over the map for good.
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

  // 1. Dark green background over the whole screen.
  g.add(engine.draw.rect('page', 0, 0, W, H, parseInt(L.back.slice(1), 16), 1));

  // 2. Cream panel.
  g.add(panel(engine, L.panel, { style: engine.content.layouts.parts.card }));

  // 3. Portrait square with frame.
  g.add(engine.draw.box('page', L.portrait[0] - 1, L.portrait[1] - 1, 66, 66, {
    fill: parseInt(L.portrait_back.slice(1), 16),
    edge: parseInt(L.frame.slice(1), 16),
    alpha: 1,
    radius: 0,
  }));

  // 4. Rowan's portrait (64x64, over the square).
  // A picture that fails must not leave the sheet's mode on the stack (B is ignored until drawn, so nothing would pop it).
  const undo = (e) => {
    g.destroy();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
    throw e;
  };
  g.add(await portrait(engine, L.portrait, engine.content.cast.hero.id, 'calm').catch(undo));

  // 5. Name and level.
  g.add(label(engine, L.name, tpl(T.title, { name: hero.name, cls: hero.cls }), { ink: engine.content.layouts.parts.title_ink }));
  g.add(label(engine, L.level, tpl(T.level, { level: hero.level })));

  // 6. Gold (rounded down) and coin icon.
  const gold = String(Math.floor(engine.state.gold));
  const goldX = W - L.gold.right;
  g.add(label(engine, [goldX, L.gold.y], gold, { right: true }));
  const coinX = W - L.gold.right - engine.text.width(gold) - L.gold.coin_dx;
  g.add(await icon(engine, [coinX, L.gold.coin_y], 'ui:coin').catch(undo));

  // 7. XP and HP bars, labels, values, and rule lines.
  const d = derive(hero, engine.content.items, engine.content.srd.rules);

  // Draw a bar: frame box + filled rect.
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

  // XP bar.
  const rules = engine.content.srd.rules;
  const start = rules.level_xp[hero.level - 1];
  const next = d.xpNext;
  const xpPart = next === null ? 1 : (hero.xp - start) / (next - start);
  g.add(label(engine, L.xp.label, T.xp));
  drawBar(L.xp, Math.max(0, Math.min(1, xpPart)), parseInt(L.xp.ink.slice(1), 16));
  g.add(label(engine, L.xp.value, next === null ? String(hero.xp) : hero.xp + '/' + next));

  // HP bar.
  const hp = hero.hp ?? d.maxHp;
  const hpPart = hp / d.maxHp;
  const hpInk = hpPart <= L.hp.low ? parseInt(L.hp.low_ink.slice(1), 16) : parseInt(L.hp.ink.slice(1), 16);
  g.add(label(engine, L.hp.label, T.hp));
  drawBar(L.hp, Math.max(0, Math.min(1, hpPart)), hpInk);
  g.add(label(engine, L.hp.value, hp + '/' + d.maxHp));

  // Rule lines.
  const inkNum = parseInt(engine.content.layouts.parts.ink.slice(1), 16);
  for (const y of L.rules.ys) {
    g.add(engine.draw.rect('page', L.rules.x, y, L.rules.w, 1, inkNum, 1));
  }

  // 8. Headings: ABILITY SCORES, ATTACK, DEFENSE.
  const soft = engine.content.layouts.parts.soft;
  g.add(label(engine, L.heads.abilities, T.abilities, { ink: soft }));
  g.add(label(engine, L.heads.attack, T.attack, { ink: soft }));
  g.add(label(engine, L.heads.defense, T.defense, { ink: soft }));

  // 9. Ability scores.
  const order = L.abilities.order;
  order.forEach((k, j) => {
    const score = hero.stats[k];
    const m = mod(score);
    const sign = m >= 0 ? '+' : '';
    const scoreStr = String(score).padStart(2, ' ');
    g.add(label(engine, [L.abilities.x, L.abilities.y + j * L.abilities.gap],
      `${T.stats[k]} ${scoreStr} ${sign}${m}`));
  });

  // 10. Right column: Attack, Damage, AC, Speed.
  // The words are texts.sheet's rows (card 652; D0: no words in code); the attack signed as the modifiers are ("+5", "-1", never "+-1").
  const signed = (n) => (n >= 0 ? '+' : '') + n;
  g.add(label(engine, [L.right.x, L.right.attack], tpl(T.attack_row, { attack: signed(d.attack) })));
  g.add(label(engine, [L.right.x, L.right.damage], tpl(T.damage_row, { damage: d.damage })));
  g.add(label(engine, [L.right.x, L.right.ac], tpl(T.ac_row, { ac: d.ac })));
  g.add(label(engine, [L.right.x, L.right.speed], tpl(T.speed_row, { speed: engine.content.game.start.hero.speed })));

  // 11. Foot.
  g.add(label(engine, L.foot, T.foot, { ink: soft }));

  drawn = true;
  return closed;
}
