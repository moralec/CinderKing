import { group, label } from './parts.js';
import { colour } from '../core/colour.js';
import { grantXp } from '../core/hero.js';

/**
 * openPractice(engine) — the fights-only game (the author, 15 Dec: "a little secondary game that is just the fights but using the
 * real game engine"). Opened instead of the title when the page asks for it (main.js: ?arena, or window.CK_ARENA): a list of the
 * foes that have fight frames (battle.json moves.<foe>.frames), Rowan's level under them, (A) fights, left/right change the level.
 * Each fight is the real one, its end too (systems/battle.js fight, opts.practice: the spoils and the level-up line; only no defeat
 * after a loss: the author, 16 Dec, "show how we get xp"), each foe in its own
 * backdrop and as a boss where the story fights it so (its first `battle` step anywhere in the content). Before each fight Rowan is
 * set to the level with the kit the simulator gives him (tools/arena/sim.mjs) and full HP. After it, the list again with the result.
 * The Controls page's look (layouts.controls): the veil, the ribbon, the heading; the menus' arrow marks the line.
 */
export async function openPractice(engine) {
  const C = engine.content, L = C.layouts.controls, SCREEN = engine.config.SCREEN;
  const moves = C.battle.moves || {}, monsters = C.srd.monsters.monsters;
  const foes = monsters.filter((m) => moves[m.id] && moves[m.id].frames && C.battle.portraits.monsters[m.id]);
  const XP = { 1: 0, 2: 300, 3: 900, 4: 2700, 5: 6500 };
  const steps = battleSteps(C);
  let sel = 0, level = 3, last = null;
  // a map behind the fights (the fight's end looks for one): the start place, drawn under the menu's veil
  await engine.walk.enter(C.game.start.at, null);
  // the fight's (i) help is the story's first fight's; here the player came to fight (it would show at every start)
  const seen = engine.state.seen; if (!seen.ids) seen.ids = []; if (!seen.ids.includes('help:arena')) seen.ids.push('help:arena');
  if (engine.hud) engine.hud.show(false);
  for (;;) {
    const pick = await menu();
    const foe = foes[pick.sel], s = steps[foe.id] || {};
    setHero(pick.level);
    const xp0 = engine.state.hero.xp, lv0 = engine.state.hero.level;
    const result = await engine.battle.fight(foe.id, { practice: true, boss: !!s.boss, as: s.as, backdrop: s.backdrop });
    if (engine.hud) engine.hud.show(false);
    last = { name: foe.name, level: pick.level, result, hp: engine.state.hero.hp, xp: engine.state.hero.xp - xp0, up: engine.state.hero.level > lv0 };
  }

  /** Rowan at a level: his xp and level from nothing, his kit (rapier, leather or from level 3 studded leather, a shield), full HP. */
  function setHero(lv) {
    const h = engine.state.hero, act = globalThis.__game && globalThis.__game.actions;
    h.level = 1; h.xp = 0;
    grantXp(h, XP[lv] || 0, C.srd.rules);
    if (act) for (const id of ['rapier', lv >= 3 ? 'studded-leather-armor' : 'leather-armor', 'shield']) { act.addItem(id, 1); act.equip(id); }
    if (act) act.setHp(99999);
  }

  /** The list: resolves {sel, level} on A. */
  function menu() {
    return new Promise((resolve) => {
      const g = group(), hex = (h) => colour(h);
      const rect = (r, ink) => g.add(engine.draw.rect('page', r[0], r[1], r[2], r[3], hex(ink), 1));
      const write = (at, text, ink) => g.add(label(engine, at, text, { ink }));
      const ROWS = 9, x = L.rows.x, y0 = L.rows.y, step = 14;
      function draw() {
        g.destroy();
        rect([0, 0, SCREEN.W, SCREEN.H], L.veil);
        rect(L.ribbon, L.ribbon_ink);
        for (const n of L.notch) rect(n, L.veil);
        write(L.heading, 'Fights', L.heading_ink);
        rect(L.rule, L.rule_ink);
        const top = Math.max(0, Math.min(sel - Math.floor(ROWS / 2), foes.length - ROWS));
        foes.slice(top, top + ROWS).forEach((f, i) => {
          const n = top + i, yy = y0 + i * step;
          if (n === sel) write([x, yy], '>', L.heading_ink);
          write([x + 10, yy], f.name + (steps[f.id] && steps[f.id].boss ? '  (boss)' : ''), n === sel ? L.heading_ink : L.what.ink);
        });
        const yl = y0 + ROWS * step + 6;
        write([x, yl], 'Rowan level  < ' + level + ' >', L.what.ink);
        if (last) write([x, yl + step], 'Last: ' + (last.result === 'won' ? 'won, ' + last.hp + ' HP, +' + last.xp + ' XP' + (last.up ? ', level up' : '') : last.result), L.keys.label_ink);
      }
      const mode = {
        name: 'page:practice',
        press(action) {
          if (action === 'up') sel = (sel + foes.length - 1) % foes.length;
          else if (action === 'down') sel = (sel + 1) % foes.length;
          else if (action === 'left') level = Math.max(1, level - 1);
          else if (action === 'right') level = Math.min(5, level + 1);
          else if (action === 'a') { engine.input.pop(mode); g.destroy(); resolve({ sel, level }); return; }
          else return;
          draw();
        },
      };
      engine.input.push(mode);
      draw();
    });
  }
}

/** Every foe's first `battle` step in the content (a script's: {battle, as, backdrop, boss}), by the foe's id. */
function battleSteps(content) {
  const out = {}, seen = new Set();
  (function walk(o) {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (typeof o.battle === 'string' && (!out[o.battle] || o.boss)) out[o.battle] = { as: o.as, backdrop: o.backdrop, boss: !!o.boss };
    for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v);
  })(content);
  return out;
}
