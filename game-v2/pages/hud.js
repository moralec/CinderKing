// pages/hud.js — the HUD the author approved (card CK-161, part 1 of 2: left panel).
// Named exports only. Draws only through the engine object it receives.

import {group, panel, label, bar, icon} from './parts.js';
import {derive} from '../core/hero.js';

/**
 * createHud(engine) — returns {refresh(), show(on)}.
 * The left panel: heart + HP bar, star + level + XP bar.
 */
export function createHud(engine) {
  const layouts = engine.content.layouts.hud;
  const left = layouts.left;
  const right = layouts.right;
  const inks = layouts.inks;

  let hidden = false;
  let g = group();
  // refresh() waits for its icons. A show(false) or another refresh in that time makes it stale: it must stop and destroy what it
  // drew, or the HUD shows twice, or shows while hidden (a page opened right after a map change).
  let token = 0;
  const STALE = {};
  let hpBar = null;
  let xpBar = null;
  let nameLabel = null;
  let goldLabel = null;

  /** Destroy everything the last refresh drew. */
  function clear() {
    g.destroy();
    g = group();
    hpBar = null;
    xpBar = null;
  }

  /** Draw the HUD from the hero's numbers, the map's name and the gold now. */
  async function refresh() {
    const my = ++token;
    if (hidden) return;
    clear();
    const parts = g;
    const fresh = () => { if (my !== token) { parts.destroy(); throw STALE; } };
    const iconAt = async (at, id) => { const h = await icon(engine, at, id, {layer: 'hud'}); if (my !== token) h.destroy(); fresh(); return h; };
    try {
      await draw(parts, iconAt);
    } catch (e) {
      if (e !== STALE) throw e;
    }
  }

  // Draw the HUD into the group g; iconAt loads and draws an icon, and stops a stale refresh.
  async function draw(g, iconAt) {
    const hero = engine.state.hero;
    const d = derive(hero, engine.content.items, engine.content.srd.rules);
    const hp = hero.hp ?? d.maxHp;

    // 1. Left panel
    g.add(panel(engine, left.panel, {layer: 'hud'}));

    // 2. Right panel: pin + place name, coin + gold
    const name = engine.map.current().name;
    const gold = String(Math.floor(engine.state.gold));
    const nameW = engine.text.width(name);
    const goldW = engine.text.width(gold);
    const w = Math.max(nameW, goldW) + right.pad;
    const x = engine.config.SCREEN.W - right.right - w;
    g.add(panel(engine, [x, right.y, w, right.h], {layer: 'hud'}));
    g.add(await iconAt([x + right.pin[0], right.pin[1]], 'ui:pin'));
    g.add(await iconAt([x + right.coin[0], right.coin[1]], 'ui:coin'));
    nameLabel = label(engine, [x + right.name[0], right.name[1]], name, {ink: inks.text, layer: 'hud'});
    g.add(nameLabel);
    goldLabel = label(engine, [x + right.gold[0], right.gold[1]], gold, {ink: inks.gold, layer: 'hud'});
    g.add(goldLabel);

    // 3. Heart icon + HP bar
    g.add(await iconAt(left.heart, 'ui:heart'));
    const hpRatio = hp / d.maxHp;
    const hpInk = hpRatio <= inks.low ? inks.hp_low : inks.hp;
    hpBar = bar(engine, left.hp, hp, d.maxHp, hpInk, {layer: 'hud'});
    g.add(hpBar);

    // 4. Star icon + level label
    g.add(await iconAt(left.star, 'ui:star'));
    const levelText = String(hero.level);
    g.add(label(engine, left.level, levelText, {ink: inks.text, layer: 'hud'}));

    // 5. XP bar: starts gap after the level's text, ends at left.xp.right
    const levelW = engine.text.width(levelText);
    const xpX = left.level[0] + levelW + left.xp.gap;
    const xpW = left.xp.right - xpX;
    const xpRect = [xpX, left.xp.y, xpW, left.xp.h];
    const xpStart = d.maxHp > 0 ? (engine.content.srd.rules.level_xp[hero.level - 1] || 0) : 0;
    let xpVal = Math.max(0, hero.xp - xpStart);
    let xpMax = d.xpNext !== null ? d.xpNext - xpStart : 0;
    xpBar = bar(engine, xpRect, xpVal, xpMax, inks.xp, {min: 1, layer: 'hud'});
    g.add(xpBar);
  }

  /** show(false) hides; show(true) shows and returns refresh(). */
  function show(on) {
    if (on === false) {
      hidden = true;
      token++;
      clear();
      return;
    }
    hidden = false;
    return refresh();
  }

  return {refresh, show};
}
