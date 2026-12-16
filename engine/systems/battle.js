/** systems/battle.js – the battle screen (part 1 of 4).
 * Named exports only. Draws only through the engine object it receives.
 */

/**
 * Add an id to state.seen.ids, once.
 */
function markSeen(state, id) {
  if (!state.seen.ids) state.seen.ids = [];
  if (!state.seen.ids.includes(id)) state.seen.ids.push(id);
}

import { newFight, act, spoils, fightDice, turnAttacks } from '../core/battle-rules.js';
import { rangedIn } from '../core/arena-input.js';
import { derive, grantXp, outfit } from '../core/hero.js';
import { add, remove, addGold } from '../core/bag.js';
import { colour } from '../core/colour.js';

/**
 * The end of a fight, shared by the menu battle and the arena (design action-battle, step 959): Rowan's HP written back, the fight
 * marked seen, and on a win the spoils given (XP, gold, things) from the fight's own dice.
 * @returns {{gains: Array|null, levels: number}} gains: the pop-ups to show once the screen is closed (null unless won); levels:
 *   how many levels the XP gave
 */
export function settle(engine, { foe, result, hp, dice, seen }) {
  const state = engine.state, hero = state.hero;
  hero.hp = hp;
  markSeen(state, seen);
  if (result !== 'won') return { gains: null, levels: 0 };
  const sp = spoils(foe, dice);
  const levels = grantXp(hero, sp.xp, engine.content.srd.rules);
  addGold(state, sp.gold);
  for (const id of sp.items) add(state, id, 1);
  // the spoils as pop-ups next to Rowan once the fight's screen is closed (step 909), not as lines
  return { gains: [{ kind: 'xp', n: sp.xp }, { kind: 'gold', n: Math.floor(sp.gold) }, ...sp.items.map((id) => ({ kind: 'item', id }))], levels };
}

/**
 * After a fight's screen is taken down (step 959, shared): the HUD back when the map is on top, the gains shown, and a lost fight
 * handed to the defeat. Resolves with the result once all that is done.
 */
export function finish(engine, result, gains) {
  if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
  if (gains && engine.gains) engine.gains.show(gains);
  if (result === 'lost') return engine.defeat.fall().then(() => result);
  return Promise.resolve(result);
}

/**
 * What a fight tells the story once it is over, for every fight (a random one in the walk, a script's `battle`: a foe in sight, a
 * boss, the cellar rats; engine audit B6, 13 Dec: only random fights did, so the first-win, level and hurt tips waited for one):
 * `win` on a win, `level` when it gave a level, `hurt` when he is left at half his HP or less. They queue; the walk's afterScript
 * (or the drain the fight runs inside) plays them once the script is over.
 */
export function told(engine, { foe, result, levelBefore }) {
  const state = engine.state;
  if (!engine.triggers) return;
  if (result === 'won') engine.triggers.fire('win', { foe });
  if (state.hero.level > levelBefore) engine.triggers.fire('level', { level: state.hero.level });
  if (result !== 'lost') {
    const maxHp = derive(state.hero, engine.content.items, engine.content.srd.rules).maxHp;
    if ((state.hero.hp ?? maxHp) * 2 <= maxHp) engine.triggers.fire('hurt', {});
  }
}

/** Fill a wording's names and numbers. */
function fill(src, evt) {
  return src
    .replace(/\{hero\}/g, evt.heroName)
    .replace(/\{foe\}/g, evt.foeName)
    .replace(/\{Foe\}/g, evt.FoeName)
    .replace(/\{dmg\}/g, String(evt.dmg))
    .replace(/\{hp\}/g, String(evt.hp))
    .replace(/\{max\}/g, String(evt.max));
}

/** A wording of `lines` drawn with the game's dice (not Math.random: a seeded fight tells the same each time), filled in. */
function wording(rng, lines, kind, evt) {
  if (!lines || lines.length === 0) throw new Error('no battle line: "' + kind + '"');
  return fill(lines[rng.int(lines.length)], evt);
}

// A potion is drunk only when it heals by dice: the same rule as pages/items.js (review 6). The Moonpetal Draught is a quest thing
// of kind 'potion' with no effect; offered here, A on it threw "Cannot read properties of undefined (reading 'heal')".
// Exported for the arena's B menu (design action-battle, step 958), which offers the same draughts.
export function drinkable(item) {
  return !!item && item.kind === 'potion' && !!item.effect && typeof item.effect.heal === 'string';
}

/** The draughts in the bag that can be drunk in a fight (one or more held, drinkable), sorted by name: the menu battle's Item list
 *  and the arena's (step 958). */
export function potionList(state, items) {
  return Object.keys(state.bag)
    .filter((id) => state.bag[id] > 0 && drinkable(items[id]))
    .sort((a, b) => items[a].name.localeCompare(items[b].name));
}

/**
 * Create a battle controller.
 * @param {object} engine – the engine object.
 * @returns {{fight: Function, active: Function, view: Function, win: Function}}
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
  let shownLines = [];   // the lines of the last turn: the log's rows show the last of them
  let lastRoll = null;
  let heroBar = null;
  let foeBar = null;
  let heroHPLabel = null;
  let logLabels = null;
  let groupHandle = null;
  let menuList = null;
  let menuPanel = null;  // the command menu's panel: taken down with menuList when the fight is over
  let listOpen = false;
  let listHandle = null;
  let potions = [];
  let resultValue = null;
  let backdropHandles = [];
  let foeSpriteHandle = null;
  let heroSpriteHandle = null;
  let winNow = null;     // the open fight's set-up win (win() below); null between fights
  let dice = null;       // the open fight's own dice (fightDice, step 951); null between fights
  let arenaView = null;  // the arena's view() of the last arena fight, kept once it is over (step 964)
  // which battle runs (design action-battle, step 964): game.json "battle", "menu" when it is not given
  const kind = content.game.battle || 'menu';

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

    // A fight starts clean. Before review 7 these lived on from the last fight: its result made the first A of the next fight close
    // the screen at once, and its lines stayed in view().log.
    toldLines = [];
    shownLines = [];
    lastRoll = null;
    resultValue = null;
    listOpen = false;
    listHandle = null;
    potions = [];

    // 2. Prepare fight data.
    const hero = engine.state.hero;
    const d = derive(hero, content.items, content.srd.rules);
    const hp = hero.hp !== null ? hero.hp : d.maxHp;
    // The fight rolls only its own dice, seeded by one draw from the world's (design action-battle, step 951): however long the
    // fight, the world's dice move by one, so what follows it repeats.
    dice = fightDice(engine.rng);
    // The arena (step 964): the same checks, numbers and dice, then systems/arena.js instead of the menu
    if (kind === 'arena') return arenaFight(foe, foeId, opts, { hp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage, damageType: d.damageType, magical: d.magical });
    const f = newFight(
      { hp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage, damageType: d.damageType, magical: d.magical },
      foe,
      dice,
      { boss: !!opts.boss, as: opts.as, turn: turnAttacks(foe, rangedIn(content)) }   // its whole turn (engine audit C4)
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
      return colour(c);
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

    // --- The shadows ---
    const shadows = layouts.battle.shadows;
    const shadowInk = colour(shadows.ink);
    for (let i = 0; i < shadows.hero.rows.length; i++) {
      const [x, w] = shadows.hero.rows[i];
      backdropHandles.push(engine.draw.rect('page', x, shadows.hero.y + i, w, 1, shadowInk, shadows.alpha));
    }
    for (let i = 0; i < shadows.foe.rows.length; i++) {
      const [x, w] = shadows.foe.rows[i];
      backdropHandles.push(engine.draw.rect('page', x, shadows.foe.y + i, w, 1, shadowInk, shadows.alpha));
    }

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
    groupHandle.add(engine.pages.parts.label(engine, foeLayout.ac, content.texts.battle.ac.replace('{ac}', String(foe.ac)), { ink: inks.text, right: true }));

    // --- The hero panel ---
    groupHandle.add(engine.pages.parts.panel(engine, heroLayout.panel, { style: layouts.parts.card }));
    const heroLabel = hero.name || cast.hero.name;
    // The words come from texts.battle (D0: no word in code), as the card named them.
    const levelText = content.texts.battle.level.replace('{level}', String(hero.level));
    groupHandle.add(engine.pages.parts.label(engine, heroLayout.name, heroLabel + ' ' + levelText, { ink: inks.text }));
    const hpInk = (hp / d.maxHp <= inks.low) ? inks.hp_low : inks.hp;
    heroBar = engine.pages.parts.bar(engine, heroLayout.bar, hp, d.maxHp, hpInk);
    groupHandle.add(heroBar);
    heroHPLabel = engine.pages.parts.label(engine, heroLayout.hp, hp + '/' + d.maxHp, { ink: inks.text, right: true });
    groupHandle.add(heroHPLabel);

    // --- The command menu ---
    menuPanel = groupHandle.add(engine.pages.parts.panel(engine, menuLayout.panel, { style: layouts.parts.card }));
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
    const startLine = wording(dice, battle.lines.start, 'start',
      { heroName, foeName: f.as, FoeName: f.as.charAt(0).toUpperCase() + f.as.slice(1) });
    toldLines.push(startLine);
    shownLines = [startLine];
    showLast();

    // 6. Push the battle mode.
    const foeNames = { foeName: f.as, FoeName: f.as.charAt(0).toUpperCase() + f.as.slice(1), heroName };

    // The lines of one event: its d20 line (when it rolled) and a wording of its kind. One telling for Attack, Item and Run, so a
    // boss's answer to a Run is told too (before review 7 the boss branch told only "No running", the foe's blow hit silently).
    function tellEvent(evt) {
      const lines = [];
      if (evt.roll != null) {
        const isHero = evt.kind.startsWith('hero');
        const bonus = isHero ? d.attack : foe.attacks[0].bonus;
        lines.push(content.texts.battle.roll
          .replace('{roll}', String(evt.roll))
          .replace('{sign}', bonus >= 0 ? '+' : '-')
          .replace('{bonus}', String(Math.abs(bonus)))
          .replace('{total}', String(evt.roll + bonus))
          .replace('{ac}', String(isHero ? foe.ac : d.ac)));
        lastRoll = evt.roll;
      }
      lines.push(wording(dice, battle.lines[evt.kind], evt.kind, Object.assign({ max: d.maxHp }, foeNames, evt)));
      return lines;
    }

    // A line longer than the log box (layouts.battle.log.cols letters) is wrapped at the words onto the next rows (data/battle.json:
    // "a longer line is wrapped"); a long battle name ("You strike. Bandit Captain slips aside.", 39) ran past the panel's edge.
    // Only the drawn rows are wrapped: view().log keeps each line whole.
    function wrapLine(line) {
      const cols = logLayout.cols;
      if (!cols || line.length <= cols) return [line];
      const out = []; let row = '';
      for (const word of line.split(/\s+/).filter(Boolean)) {
        if (row && row.length + 1 + word.length > cols) { out.push(row); row = word; } else row = row ? row + ' ' + word : word;
      }
      if (row) out.push(row);
      return out;
    }

    // The log's rows show the last turn's lines (the last log.rows rows of them, as wrapped), from the first row down; rows left
    // over are ''.
    function showLast() {
      const shown = shownLines.flatMap(wrapLine);
      const from = Math.max(0, shown.length - logLayout.rows);
      for (let i = 0; i < logLayout.rows; i++) logLabels[i].set(shown[from + i] || '');
    }

    // After a turn of any kind: HP saved, bars and HP label, the telling, and the end of the fight when it is over.
    function turn(events) {
      engine.state.hero.hp = f.heroHp;
      foeBar.set(f.foeHp, foe.hp);
      const hpInk2 = (f.heroHp / d.maxHp <= inks.low) ? inks.hp_low : inks.hp;
      heroBar.destroy();
      heroBar = engine.pages.parts.bar(engine, heroLayout.bar, f.heroHp, d.maxHp, hpInk2);
      groupHandle.add(heroBar);
      heroHPLabel.set(f.heroHp + '/' + d.maxHp);
      const lines = [];
      for (const evt of events) lines.push(...tellEvent(evt));
      if (f.over) {
        resultValue = f.over;
        const end = settle(engine, { foe, result: f.over, hp: f.heroHp, dice, seen: 'fight:' + (opts.id || foeId) });
        spoilGains = end.gains;
        lines.push(...resultLines(end.levels));
        // The fight is over: the command menu (panel and Attack / Item / Run) is taken down while the end lines show; only A,
        // which closes the screen, is left. close() destroys the group after, which is safe on handles already destroyed.
        menuList.destroy();
        menuPanel.destroy();
      }
      // Every line goes to view().log; the rows show the last of this turn's.
      toldLines.push(...lines);
      shownLines = lines;
      showLast();
    }

    function closeList() {
      listHandle.destroy();
      listOpen = false;
      listHandle = null;
    }

    // Item: the potions that heal, sorted by name, in a list in the log panel; none: a line, not a turn.
    function openPotions() {
      potions = potionList(engine.state, content.items);
      if (potions.length === 0) {
        logLabels[0].set(content.texts.battle.none);
        for (let i = 1; i < logLayout.rows; i++) logLabels[i].set('');
        return;
      }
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
    }

    const mode = {
      name: 'battle',
      press(action) {
        // While the potion list is open the keys are its own (before review 7 the arrows moved the hidden command menu, so the
        // second potion could not be chosen and the next A did what the moved cursor said, a Run).
        if (listOpen) {
          if (action === 'up' || action === 'down') {
            listHandle.move(action === 'up' ? -1 : 1);
          } else if (action === 'b') {
            closeList();
            showLast();
          } else if (action === 'a') {
            const id = potions[listHandle.index()];
            closeList();
            const heal = dice.roll(content.items[id].effect.heal);
            remove(engine.state, id, 1);
            turn(act(f, { type: 'item', heal }));
          }
          return;
        }
        // The fight is over: only A, which closes the screen.
        if (resultValue) {
          if (action === 'a') close();
          return;
        }
        if (action === 'up' || action === 'down') {
          menuList.move(action === 'up' ? -1 : 1);
          return;
        }
        if (action !== 'a') return;
        const row = menuList.index();
        if (row === 0) turn(act(f, { type: 'attack' }));
        else if (row === 1) openPotions();
        else turn(act(f, { type: 'run' }));
      }
    };
    engine.input.push(mode);

    activeFlag = true;

    // A set-up for the test hook (hook.js actions.winBattle; never reached by a key): the foe falls, the fight ends 'won' through
    // the same turn() and close() a won fight takes (spoils, lines, screen closed, promise resolved).
    winNow = () => {
      if (!activeFlag || resultValue) return false;
      if (listOpen) closeList();
      f.foeHp = 0;
      f.over = 'won';
      turn([]);
      close();
      return true;
    };

    /** The ending lines for the fight's result (the spoils are given by settle(), step 959). */
    let spoilGains = null;   // settle()'s gains on a win, shown by close (step 909)
    function resultLines(levels) {
      const lines = [];
      if (resultValue === 'won') {
        lines.push(fill(content.texts.battle.won, foeNames));
        if (levels > 0) {
          lines.push(content.texts.level_up.replace('{level}', String(hero.level)));
        }
      } else if (resultValue === 'fled') {
        lines.push(fill(content.texts.battle.fled, foeNames));
      }
      // 'lost': no line added (the defeat tells it).
      return lines;
    }

    /** Close the battle: destroy group, pop mode, maybe call defeat.fall(), resolve. */
    function close() {
      // (the fight was marked seen by settle(), step 959) Destroy backdrop rectangles.
      for (const h of backdropHandles) { if (h.destroy) h.destroy(); }
      backdropHandles = [];
      // Destroy foe portrait and hero sprite.
      if (foeSpriteHandle && foeSpriteHandle.destroy) foeSpriteHandle.destroy();
      foeSpriteHandle = null;
      if (heroSpriteHandle && heroSpriteHandle.destroy) heroSpriteHandle.destroy();
      heroSpriteHandle = null;
      groupHandle.destroy();
      engine.input.pop(mode);
      activeFlag = false;
      winNow = null;
      const gains = spoilGains;
      spoilGains = null;
      // the HUD, the gains and a defeat: the shared end (step 959)
      return finish(engine, resultValue, gains).then((r) => fight._resolve(r));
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

  /**
   * An arena fight (design action-battle, step 964): engine.arena (systems/arena.js) plays it; at its end the shared end, as the
   * menu battle's: Rowan's HP written back, the fight seen, the spoils (settle), then the screen closed, the gains, a defeat (finish).
   * The won and fled lines are dropped (the fade says it); a level-up's line is told after the gains. Addendum D: a won fight
   * first plays the arena's reward (the gains shown there, so not on the map), and fades in again if that left the screen black.
   */
  async function arenaFight(foe, foeId, opts, heroNums) {
    if (!engine.arena) throw new Error('battle is "arena" but the game has no arena screen (layouts.json arena)');
    if (engine.hud) engine.hud.show(false);
    activeFlag = true;
    arenaView = null;
    winNow = () => engine.arena.winNow();
    // the fight's tune (11 Dec, the author: "your recommended tune"): audio.json `battle`, while the arena is open; the place's tune
    // after (asking for the tune that plays carries it on, docs/designs/music)
    const AU = engine.audio, tune = content.audio && content.audio.battle;
    const before = tune && AU && AU.playing ? AU.playing().music : null;
    if (tune && AU) AU.music(tune);
    // engine audit C8: whatever throws between the open and the close (the win's show, the settle), the arena is closed and the
    // battle's state, the hook's winNow and the place's tune are put back, so the next fight opens; the throw still reaches the caller
    let result, end = null, shown = false, ok = false;
    try {
      result = await engine.arena.open({ foeId, foe, hero: heroNums, dice, boss: !!opts.boss, backdrop: opts.backdrop });
      arenaView = engine.arena.view();
      resultValue = result;
      if (arenaView) {
        toldLines = arenaView.log;
        lastRoll = arenaView.lastRoll;
        // the fights-only game (pages/practice.js) ends as the story's fights do (the author, 16 Dec: "it does not show the finish of
        // the fight ... show how we get xp"): the spoils given and shown, the level-up line; only the defeat after a loss is left out
        end = settle(engine, { foe, result, hp: arenaView.hero.hp, dice, seen: 'fight:' + (opts.id || foeId) });
        // addendum D: a win's show in the arena (the gains over Rowan there, then a fade to black); the gains are not shown again
        shown = result === 'won' && engine.arena.reward ? await engine.arena.reward(end.gains) : false;
      }
      ok = true;
    } finally {
      try { engine.arena.close(); } catch (e) { console.warn('the fight did not close cleanly:', e); }
      activeFlag = false;
      winNow = null;
      if (tune && AU) AU.music(before);
      if (!ok && engine.fx && engine.fx.isBlack && engine.fx.isBlack()) await engine.fx.fade('in');
    }
    // the fight could not open (systems/arena.js open(), its safety net, 12 Dec): nothing was fought; back to the map as after a run
    if (opts.practice && !arenaView) { if (engine.fx && engine.fx.isBlack && engine.fx.isBlack()) await engine.fx.fade('in'); return result; }
    if (!arenaView) return finish(engine, result, null);
    if (shown && engine.fx && engine.fx.isBlack()) await engine.fx.fade('in');
    // practice: no defeat after a loss (back to its list), the gains not shown again over the map under its list
    const r = opts.practice ? result : await finish(engine, result, shown ? null : end.gains);
    // the level-up line goes by itself (layouts.talk.game.auto_ms; play notes 7 Dec #7)
    if (end.levels > 0) await engine.talk.say([content.texts.level_up.replace('{level}', String(engine.state.hero.level))], null, null,
      { auto: ((content.layouts.talk || {}).game || {}).auto_ms });
    return r;
  }

  /** The fight as tests see it; an arena fight also gives `arena`, the arena's view() (the last one's once it is over). */
  function view() {
    const live = kind === 'arena' && activeFlag && engine.arena ? engine.arena.view() : null;
    const v = live || arenaView;
    return {
      active: active(),
      log: v ? [...v.log] : [...toldLines],
      lastRoll: v ? v.lastRoll : lastRoll,
      result: resultValue,
      arena: v
    };
  }

  /** Test set-up only (hook.js actions.winBattle): end the open fight as won. True when a fight was open and is now won. */
  function win() {
    return winNow ? winNow() : false;
  }

  return { fight, active, view, win };
}
