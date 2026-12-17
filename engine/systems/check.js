// systems/check.js: an ability check outside a fight (the author, 16 Dec: "some sort of bonus if you are very charming"): one d20 plus
// the hero's ability modifier against a number, shown in a small dark panel over the map, the game's message look (layouts.talk.game),
// with the fight tray's own d20 in the hero's colour (layouts.arena.tray.dice, colours.hero): it tumbles, lands, and the total shows.
// The SRD 5.1's ability check (d20 + modifier against a DC); a proficiency is not added (the hero's skills are not modelled yet).
// Words are data: texts.check {title, needs, total, names: {str, dex, con, int, wis, cha}}.
// roll(ability, dc) -> Promise<{d20, bonus, total}> once the panel is gone.

import { colour } from '../core/colour.js';
import { mod } from '../core/hero.js';

const W = 150, H = 62, TUMBLE_MS = 850, STEP_MS = 60, HOLD_MS = 1300;

export function createCheck(engine) {
  const hex = (h) => (typeof h === 'number' ? h : colour(h));

  async function roll(ability, dc) {
    const T = engine.content.texts.check;
    if (!T) throw new Error('check: texts.check is missing');
    const name = (T.names || {})[ability];
    if (!name) throw new Error('check: unknown ability: "' + ability + '"');
    const score = ((engine.state.hero || {}).stats || {})[ability];
    if (typeof score !== 'number') throw new Error('check: the hero has no ' + ability);
    const d20 = engine.rng.int(20) + 1, bonus = mod(score), total = d20 + bonus;
    if (!engine.draw || !engine.screen) return { d20, bonus, total };   // no screen (a test without one): the numbers only

    const G = (engine.content.layouts.talk || {}).game || {};
    const tray = ((engine.content.layouts.arena || {}).tray) || {};
    const D = tray.dice, inks = tray.inks || {};
    const key = D.sheet.replace('{d}', 'd20').replace('{c}', tray.colours.hero);
    await engine.screen.loadSheet(key, key, D.size, D.size);
    const x = Math.round((engine.config.SCREEN.W - W) / 2), y = 64, layer = 'box';
    const FS = engine.config.FONT ? engine.config.FONT.size : 8;
    const handles = [];
    const write = (s, tx, ty, ink) => { const t = engine.text.write(layer, tx, ty, s, { ink: hex(ink) }); handles.push(t); return t; };
    handles.push(engine.draw.box(layer, x, y, W, H, { fill: hex(G.fill || '#101810'), edge: hex(G.edge || '#587058'), alpha: G.alpha ?? 0.92 }));
    write(T.title.replace('{ability}', name), x + 8, y + 6, G.ink || '#f8f8f8');
    write(T.needs.replace('{n}', String(dc)), x + 52, y + 24, G.mark || '#f8d850');
    const dx = x + 8, dy = y + 18;
    const die = engine.draw.sprite(layer, key, D.tumble[0], dx, dy);
    handles.push(die);
    try {
      for (let t = 0, i = 0; t < TUMBLE_MS; t += STEP_MS, i++) {
        die.frame(D.tumble[Math.floor(i / 2) % D.tumble.length]);
        await engine.clock.after(STEP_MS);
      }
      die.frame(D.rest);
      const str = String(d20), [fx, fy] = D.faces.d20;
      const nk = d20 === 20 ? 'nat20' : d20 === 1 && inks.nat1 ? 'nat1' : 'num';
      const tx = Math.round(dx + fx - (FS * str.length - 1) / 2), ty = Math.round(dy + fy - (FS - 1) / 2);
      for (const [ex, ey] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) write(str, tx + ex, ty + ey, inks.num_edge || '#120c24');
      write(str, tx, ty, inks[nk] || '#f2c35a');
      const sum = T.total.replace('{d20}', str).replace('{bonus}', (bonus < 0 ? '- ' : '+ ') + Math.abs(bonus)).replace('{total}', String(total));
      write(sum, x + 52, y + 38, total >= dc ? (inks.hit || '#9be36a') : (inks.miss || '#e86a5a'));
      if (engine.audio && tray.sound) engine.audio.sound(tray.sound);
      await engine.clock.after(HOLD_MS);
    } finally {
      for (const h of handles) h.destroy();
    }
    return { d20, bonus, total };
  }

  return { roll };
}
