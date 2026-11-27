/** systems/battle.js – the battle screen (part 1 of 4).
 * Named exports only. Draws only through the engine object it receives.
 */

import { newFight, act, spoils } from '../core/battle-rules.js';
import { derive, grantXp, outfit } from '../core/hero.js';
import { add, remove, addGold } from '../core/bag.js';

/** Resolve a wording from `battle.lines[kind]`, replacing placeholders. */
function wording(lines, evt) {
  const src = lines[Math.floor(Math.random() * lines.length)];
  const heroName = evt.heroName || '{hero}';
  const foeName = evt.foeName || '{foe}';
  const FoeName = evt.FoeName || '{Foe}';
  let s = src;
  s = s.replace(/\{hero\}/g, heroName);
  s = s.replace(/\{foe\}/g, foeName);
  s = s.replace(/\{Foe\}/g, FoeName);
  s = s.replace(/\{dmg\}/g, String(evt.dmg));
  s = s.replace(/\{hp\}/g, String(evt.hp));
  s = s.replace(/\{max\}/g, String(evt.max));
  return s;
}

/** Pick a random wording from the list for `kind`, fill in names, and show it. */
function tellStart(engine, f, heroName) {
  const lines = engine.content.battle.lines.start;
  if (!lines || lines.length === 0) {
    throw new Error('no battle line: "start"');
  }
  const FoeName = f.as.charAt(0).toUpperCase() + f.as.slice(1);
  const idx = engine.rng.int(lines.length);
  const src = lines[idx];
  let s = src;
  s = s.replace(/\{hero\}/g, heroName);
  s = s.replace(/\{foe\}/g, f.as);
  s = s.replace(/\{Foe\}/g, FoeName);
  return s;
}

/**
 * Create a battle controller.
 * @param {object} engine – the engine object.
 * @returns {{fight: Function, active: Function, view: Function}}
 */
export function createBattle(engine) {
  const content = engine.content;
  const layouts = content.layouts;
  const battle = content.battle;
  const inks = layouts.battle.inks;
  const bands = layouts.battle.bands;
  const foeLayout = layouts.battle.foe;
  const heroLayout = layouts.battle.hero;
  const menuLayout = layouts.battle.menu;
  const logLayout = layouts.battle.log;
  const cast = content.cast;
  const backdrops = content.backdrops;
  const W = engine.config.SCREEN.W;
  const H = engine.config.SCREEN.H;

  let activeFlag = false;
  let toldLines = [];
  let lastRoll = null;
  let heroBar = null;
  let foeBar = null;
  let heroHPLabel = null;
  let logLabels = null;
  let groupHandle = null;
  let menuList = null;
  let listOpen = false;
  let listHandle = null;
  let potions = [];
  let resultValue = null;
  let backdropHandles = [];
  let foeSpriteHandle = null;
  let heroSpriteHandle = null;

  async function fight(foeId, opts) {
    opts = opts || {};

    // 1. Validate foe and portrait exist.
    const monsters = content.srd.monsters.monsters;
    const foe = monsters.find((m) => m.id === foeId);
    if (!foe) {
      throw new Error('unknown foe: "' + foeId + '"');
    }
    const portraitEntry = battle.portraits.monsters[foeId];
    if (!portraitEntry) {
      throw new Error('no portrait: "' + foeId + '"');
    }

    // 2. Prepare fight data.
    const hero = engine.state.hero;
    const d = derive(hero, content.items, content.srd.rules);
    const hp = hero.hp !== null ? hero.hp : d.maxHp;
    const f = newFight(
      { hp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage },
      foe,
      engine.rng,
      { boss: !!opts.boss, as: opts.as }
    );
    const heroName = hero.name || content.cast.hero.name;

    // 3. Hide HUD.
    if (engine.hud) {
      engine.hud.show(false);
    }

    // 4. Draw everything.
    groupHandle = engine.pages.parts.group();

    // --- The backdrop ---
    const bdName = opts.backdrop;
    const bd = (bdName && backdrops.biomes[bdName]) ? backdrops.biomes[bdName] : backdrops.default;
    const hz = backdrops.horizon;
    const ridgeLen = bd.ridge.length;
    const cw = W / ridgeLen;

    function colorNum(c) {
      return parseInt(c.slice(1), 16);
    }

    // Sky top
    backdropHandles.push(engine.draw.rect('page', 0, 0, W, bands.sky, colorNum(bd.sky[0]), 1));
    // Sky bottom
    backdropHandles.push(engine.draw.rect('page', 0, bands.sky, W, hz - bands.sky, colorNum(bd.sky[1]), 1));
    // Ridge
    for (let i = 0; i < ridgeLen; i++) {
      const h = bd.ridge[i];
      backdropHandles.push(engine.draw.rect('page', i * cw, hz - h, cw, h, colorNum(bd.far), 1));
    }
    // Ground far
    backdropHandles.push(engine.draw.rect('page', 0, hz, W, bands.near - hz, colorNum(bd.ground[1]), 1));
    // Ground near
    backdropHandles.push(engine.draw.rect('page', 0, bands.near, W, H - bands.near, colorNum(bd.ground[0]), 1));

    // --- The foe's portrait ---
    const P = battle.portraits;
    await engine.screen.loadSheet(P.sheet, P.sheet, P.size, P.size);
    foeSpriteHandle = engine.draw.sprite('page', P.sheet, portraitEntry.frame, foeLayout.at[0], foeLayout.at[1], { scale: P.scale });

    // --- Rowan's own sprite ---
    const key = outfit(hero, content.items, cast);
    const sheet = cast.hero.sheets[key];
    const frame = cast.frame.stand.right;
    const s = cast.hero.battle.scale;
    const feetX = heroLayout.feet[0];
    const feetY = heroLayout.feet[1];
    const spriteAt = [
      feetX - cast.frame.w * s / 2,
      feetY - cast.frame.feet * s
    ];
    heroSpriteHandle = await engine.pages.parts.sprite(engine, spriteAt, sheet, frame, s);

    // --- The foe panel ---
    groupHandle.add(engine.pages.parts.panel(engine, foeLayout.panel, { style: layouts.parts.card }));
    groupHandle.add(engine.pages.parts.label(engine, foeLayout.name, f.as, { ink: inks.text }));
    foeBar = engine.pages.parts.bar(engine, foeLayout.bar, f.foeHp, foe.hp, inks.hp);
    groupHandle.add(foeBar);
    groupHandle.add(engine.pages.parts.label(engine, foeLayout.ac, 'AC ' + foe.ac, { ink: inks.text, right: true }));

    // --- The hero panel ---
    groupHandle.add(engine.pages.parts.panel(engine, heroLayout.panel, { style: layouts.parts.card }));
    const heroLabel = hero.name || cast.hero.name;
    const levelText = 'Lv ' + hero.level;
    groupHandle.add(engine.pages.parts.label(engine, heroLayout.name, heroLabel + ' ' + levelText, { ink: inks.text }));
    const hpInk = (hp / d.maxHp <= inks.low) ? inks.hp_low : inks.hp;
    heroBar = engine.pages.parts.bar(engine, heroLayout.bar, hp, d.maxHp, hpInk);
    groupHandle.add(heroBar);
    heroHPLabel = engine.pages.parts.label(engine, heroLayout.hp, hp + '/' + d.maxHp, { ink: inks.text, right: true });
    groupHandle.add(heroHPLabel);

    // --- The command menu ---
    groupHandle.add(engine.pages.parts.panel(engine, menuLayout.panel, { style: layouts.parts.card }));
    menuList = engine.pages.parts.list(
      engine,
      menuLayout.list,
      [content.texts.battle.attack, content.texts.battle.item, content.texts.battle.run],
      { gap: menuLayout.gap }
    );
    groupHandle.add(menuList);

    // --- The log ---
    groupHandle.add(engine.pages.parts.panel(engine, logLayout.panel, { style: layouts.parts.card }));
    logLabels = [];
    for (let i = 0; i < logLayout.rows; i++) {
      const lbl = engine.pages.parts.label(
        engine,
        [logLayout.at[0], logLayout.at[1] + i * logLayout.gap],
        ''
      );
      logLabels.push(lbl);
      groupHandle.add(lbl);
    }

    // 5. Tell the start.
    const startLine = tellStart(engine, f, heroName);
    logLabels[0].set(startLine);
    toldLines.push(startLine);

    // 6. Push the battle mode.
    const mode = {
      name: 'battle',
      press(action) {
        // Handle list keys while the item list is open.
        if (action === 'b' && listOpen) {
          listHandle.destroy();
          listOpen = false;
          listHandle = null;
          // Restore the log labels with the last lines told.
          const start = Math.max(0, toldLines.length - logLayout.rows);
          for (let i = 0; i < logLayout.rows; i++) {
            logLabels[i].set(toldLines[start + i] || '');
          }
          menuList.index(0);
          return;
        }
        if (action === 'a' && listOpen) {
          // Drink the potion under the cursor.
          const id = potions[listHandle.index()];
          const item = content.items[id];
          const heal = engine.rng.roll(item.effect.heal);
          remove(engine.state, id, 1);
          const events = act(f, {type: 'item', heal});
          engine.state.hero.hp = f.heroHp;
          // Close the list and update the display.
          listHandle.destroy();
          listOpen = false;
          listHandle = null;
          const lines = [];
          for (const evt of events) {
            if (evt.roll != null) {
              const bonus = foe.attacks[0].bonus;
              const sign = bonus >= 0 ? '+' : '-';
              const absBonus = Math.abs(bonus);
              lines.push(
                engine.content.texts.battle.roll
                  .replace('{roll}', String(evt.roll))
                  .replace('{sign}', sign)
                  .replace('{bonus}', String(absBonus))
                  .replace('{total}', String(evt.roll + bonus))
                  .replace('{ac}', String(d.ac))
              );
              lastRoll = evt.roll;
            }
            const foeName = evt.foeName || f.as;
            const FoeName = evt.FoeName || (f.as.charAt(0).toUpperCase() + f.as.slice(1));
            const heroName = evt.heroName || (hero.name || cast.hero.name);
            lines.push(
              wording(engine.content.battle.lines[evt.kind], Object.assign({foeName, FoeName, heroName, max: d.maxHp}, evt))
            );
          }
          foeBar.set(f.foeHp, foe.hp);
          const hpInk2 = (f.heroHp / d.maxHp <= inks.low) ? inks.hp_low : inks.hp;
          heroBar.destroy();
          heroBar = engine.pages.parts.bar(engine, heroLayout.bar, f.heroHp, d.maxHp, hpInk2);
          groupHandle.add(heroBar);
          heroHPLabel.set(f.heroHp + '/' + d.maxHp);
          for (let i = 0; i < logLayout.rows; i++) {
            logLabels[i].set(lines[i] || '');
          }
          for (let i = lines.length - logLayout.rows; i < lines.length; i++) {
            if (i >= 0) toldLines.push(lines[i]);
          }
          if (f.over) {
            resultValue = f.over;
            showResultLines();
            return;
          }
          return;
        }
        // Move the cursor.
        if (action === 'up' || action === 'down') {
          menuList.move(action === 'up' ? -1 : 1);
          return;
        }
        // Item: open potion list or display "nothing to drink".
        if (action === 'a' && menuList.index() === 1 && !f.over) {
          // Collect potions from the bag, sorted by name.
          potions = Object.keys(engine.state.bag)
            .filter((id) => engine.state.bag[id] > 0 && content.items[id] && content.items[id].kind === 'potion')
            .sort((a, b) => content.items[a].name.localeCompare(content.items[b].name));
          if (potions.length === 0) {
            // Nothing to drink: show the message, not a turn.
            logLabels[0].set(content.texts.battle.none);
            for (let i = 1; i < logLayout.rows; i++) logLabels[i].set('');
            return;
          }
          // Clear the log and open a list in the log panel.
          for (let i = 0; i < logLayout.rows; i++) logLabels[i].set('');
          const listW = logLayout.panel[2] - 2 * (logLayout.at[0] - logLayout.panel[0]);
          const listH = logLayout.rows * logLayout.gap;
          listHandle = engine.pages.parts.list(
            engine,
            [logLayout.at[0], logLayout.at[1], listW, listH],
            potions.map((id) => content.items[id].name + ' x' + engine.state.bag[id]),
            { gap: logLayout.gap }
          );
          groupHandle.add(listHandle);
          listOpen = true;
          return;
        }
        // Run: attempt to flee.
        if (action === 'a' && menuList.index() === 2 && !f.over) {
          const events = act(f, {type: 'run'});
          engine.state.hero.hp = f.heroHp;
          const lines = [];
          if (f.boss) {
            // Boss: running never works.
            lines.push(
              wording(engine.content.battle.lines.boss_flee, {
                heroName: hero.name || cast.hero.name,
                foeName: f.as,
                FoeName: f.as.charAt(0).toUpperCase() + f.as.slice(1)
              })
            );
          } else if (events.length > 0) {
            // Run failed: the foe answers.
            for (const evt of events) {
              if (evt.roll != null) {
                const bonus = foe.attacks[0].bonus;
                const sign = bonus >= 0 ? '+' : '-';
                const absBonus = Math.abs(bonus);
                lines.push(
                  engine.content.texts.battle.roll
                    .replace('{roll}', String(evt.roll))
                    .replace('{sign}', sign)
                    .replace('{bonus}', String(absBonus))
                    .replace('{total}', String(evt.roll + bonus))
                    .replace('{ac}', String(d.ac))
                );
                lastRoll = evt.roll;
              }
              const foeName = evt.foeName || f.as;
              const FoeName = evt.FoeName || (f.as.charAt(0).toUpperCase() + f.as.slice(1));
              const heroName = evt.heroName || (hero.name || cast.hero.name);
              lines.push(
                wording(engine.content.battle.lines[evt.kind], Object.assign({foeName, FoeName, heroName}, evt))
              );
            }
          }
          // Update bars and HP label.
          foeBar.set(f.foeHp, foe.hp);
          const hpInk2 = (f.heroHp / d.maxHp <= inks.low) ? inks.hp_low : inks.hp;
          heroBar.destroy();
          heroBar = engine.pages.parts.bar(engine, heroLayout.bar, f.heroHp, d.maxHp, hpInk2);
          groupHandle.add(heroBar);
          heroHPLabel.set(f.heroHp + '/' + d.maxHp);
          for (let i = 0; i < logLayout.rows; i++) {
            logLabels[i].set(lines[i] || '');
          }
          for (let i = lines.length - logLayout.rows; i < lines.length; i++) {
            if (i >= 0) toldLines.push(lines[i]);
          }
          if (f.over) {
            resultValue = f.over;
            showResultLines();
            return;
          }
          return;
        }
        // Attack: one round, unless the fight is over.
        if (action === 'a' && menuList.index() === 0 && !f.over) {
          const events = act(f, {type: 'attack'});
          engine.state.hero.hp = f.heroHp;
          const lines = [];
          for (const evt of events) {
            if (evt.roll != null) {
              const isHero = evt.kind.startsWith('hero');
              const bonus = isHero ? d.attack : foe.attacks[0].bonus;
              const sign = bonus >= 0 ? '+' : '-';
              const absBonus = Math.abs(bonus);
              const ac = isHero ? foe.ac : d.ac;
              lines.push(
                engine.content.texts.battle.roll
                  .replace('{roll}', String(evt.roll))
                  .replace('{sign}', sign)
                  .replace('{bonus}', String(absBonus))
                  .replace('{total}', String(evt.roll + bonus))
                  .replace('{ac}', String(ac))
              );
              lastRoll = evt.roll;
            }
            const foeName = evt.foeName || f.as;
            const FoeName = evt.FoeName || (f.as.charAt(0).toUpperCase() + f.as.slice(1));
            const heroName = evt.heroName || (hero.name || cast.hero.name);
            const w = wording(engine.content.battle.lines[evt.kind], Object.assign({foeName, FoeName, heroName}, evt));
            lines.push(w);
          }
          for (let i = 0; i < logLayout.rows; i++) {
            logLabels[i].set(lines[i] || '');
          }
          for (let i = lines.length - logLayout.rows; i < lines.length; i++) {
            if (i >= 0) toldLines.push(lines[i]);
          }
          // Update bars and HP label.
          foeBar.set(f.foeHp, foe.hp);
          const hpInk2 = (f.heroHp / d.maxHp <= inks.low) ? inks.hp_low : inks.hp;
          heroBar.destroy();
          heroBar = engine.pages.parts.bar(engine, heroLayout.bar, f.heroHp, d.maxHp, hpInk2);
          groupHandle.add(heroBar);
          heroHPLabel.set(f.heroHp + '/' + d.maxHp);
          if (f.over) {
            resultValue = f.over;
            showResultLines();
            return;
          }
        }
        // Closing: the fight is over, press A to close the screen.
        if (action === 'a' && resultValue) {
          close();
          return;
        }
      }
    };
    engine.input.push(mode);

    activeFlag = true;

    /** Add the ending lines for the fight result to the log. */
    function showResultLines() {
      const lines = [];
      if (resultValue === 'won') {
        const sp = spoils(foe, engine.rng);
        const levels = grantXp(hero, sp.xp, content.srd.rules);
        addGold(engine.state, sp.gold);
        for (const id of sp.items) {
          add(engine.state, id, 1);
        }
        lines.push(
          engine.content.texts.battle.won
            .replace('{Foe}', f.as.charAt(0).toUpperCase() + f.as.slice(1))
            .replace('{foe}', f.as)
            .replace('{hero}', hero.name || cast.hero.name)
        );
        lines.push(
          engine.content.texts.battle.spoils
            .replace('{xp}', String(sp.xp))
            .replace('{gold}', String(Math.floor(sp.gold)))
        );
        if (sp.items && sp.items.length > 0) {
          const names = sp.items.map((id) => content.items[id].name).join(', ');
          lines.push(engine.content.texts.battle.found.replace('{items}', names));
        }
        if (levels > 0) {
          lines.push(
            content.texts.level_up.replace('{level}', String(hero.level))
          );
        }
      } else if (resultValue === 'fled') {
        lines.push(
          engine.content.texts.battle.fled
            .replace('{hero}', hero.name || cast.hero.name)
        );
      }
      // 'lost': no line added (the defeat tells it).
      for (const line of lines) {
        toldLines.push(line);
      }
      for (let i = 0; i < logLayout.rows; i++) {
        logLabels[i].set(toldLines[toldLines.length - logLayout.rows + i] || '');
      }
    }

    /** Close the battle: destroy group, pop mode, maybe call defeat.fall(), resolve. */
    function close() {
      // Destroy backdrop rectangles.
      for (const h of backdropHandles) { if (h.destroy) h.destroy(); }
      backdropHandles = [];
      // Destroy foe portrait and hero sprite.
      if (foeSpriteHandle && foeSpriteHandle.destroy) foeSpriteHandle.destroy();
      foeSpriteHandle = null;
      if (heroSpriteHandle && heroSpriteHandle.destroy) heroSpriteHandle.destroy();
      heroSpriteHandle = null;
      groupHandle.destroy();
      engine.input.pop(mode);
      if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
        engine.hud.show(true);
      }
      activeFlag = false;
      if (resultValue === 'lost') {
        return engine.defeat.fall().then(() => {
          fight._resolve(resultValue);
        });
      }
      fight._resolve(resultValue);
    }

    // Return a promise that stays pending until the fight ends (part 4 resolves it).
    return new Promise((resolve, reject) => {
      // Store resolve for part 4 to call
      fight._resolve = resolve;
      fight._reject = reject;
    });
  }

  function active() {
    return activeFlag;
  }

  function view() {
    return {
      active: active(),
      log: [...toldLines],
      lastRoll: lastRoll,
      result: resultValue
    };
  }

  return { fight, active, view };
}
