/** core/effects.js – the commands that change state (part 1 of 3) */

import {setFlag, moveQuest, addNote} from './state.js';
import {add, remove, addGold, count} from './bag.js';
import {grantXp, healHero, eatHitDie, derive} from './hero.js';

/** The seven effect words. */
export const EFFECTS = ['set-flag', 'pick', 'quest', 'note', 'give', 'take', 'heal'];

/** Apply a single effect step. Returns {lines, questAdded, levels, gains}. `dice` ({roll}) rolls a meal's Hit Die (heal 'hit-die').
 * `luck(n)` (a whole number from 0 to n-1) chooses a `pick`; without it the first flag of the list is set. */
export function applyEffect(step, state, content, dice, luck) {
  const word = Object.keys(step)[0];
  if (!EFFECTS.includes(word)) {
    throw new Error(`not an effect: "${word}"`);
  }

  if (word === 'set-flag') {
    setFlag(state, step['set-flag']);
    return {lines: [], questAdded: null, levels: 0, gains: []};
  }

  // pick: one flag of the list at random, once (the author, 18 Dec: Orwyn's lost things lie in 3 of 12 spots, a new draw each game).
  // When a flag of the list is already set the pick is made: nothing changes, so a pick can run again (a start script and an
  // entry's trigger) without moving anything. The draw is the caller's `luck`, not the world's dice: those start from the same seed
  // every New game (a seeded play-through repeats), and the spots must differ between games. The flag is saved like any other.
  if (word === 'pick') {
    const list = step.pick;
    if (!Array.isArray(list) || list.length === 0 || !list.every((f) => typeof f === 'string' && f)) {
      throw new Error('pick: a list of flag names, not ' + JSON.stringify(list));
    }
    if (!list.some((f) => (state.flags || []).includes(f))) {
      const i = luck ? luck(list.length) : 0;
      if (!Number.isInteger(i) || i < 0 || i >= list.length) throw new Error('pick: luck gave ' + i + ' for ' + list.length);
      setFlag(state, list[i]);
    }
    return {lines: [], questAdded: null, levels: 0, gains: []};
  }

  if (word === 'quest') {
    const id = step.quest;
    const to = step.to;
    if (!content.pack.quests[id]) {
      throw new Error(`unknown quest: "${id}"`);
    }
    // DESIGN 5.2: "Quest added" shows on the first advance (stage 0 to 1), not when the quest is switched on
    // (the Prologue switches its quest on at New game, under black).
    const {first} = moveQuest(state, id, to);
    if (first) {
      return {lines: [], questAdded: content.pack.quests[id].name, levels: 0, gains: []};   // every path gives gains (engine audit H5d)
    }
    return {lines: [], questAdded: null, levels: 0, gains: []};
  }

  if (word === 'note') {
    // A note on a quest the pack does not have would never show in the journal.
    if (!content.pack.quests[step.quest]) {
      throw new Error(`unknown quest: "${step.quest}"`);
    }
    addNote(state, step.quest, step.note);
    return {lines: [], questAdded: null, levels: 0, gains: []};
  }

  if (word === 'give') {
    const ids = step.give;
    const gold = step.gold ?? 0;
    const xp = step.xp ?? 0;
    const customLine = step.line;
    // Validate everything before changing anything (engine audit D3: a bad xp threw after the items and gold were given, and
    // gold "5" was added as text, 15 + "5" = "155"): give a list of names, gold and xp whole numbers of 0 or more
    const whole = (n) => Number.isInteger(n) && n >= 0;
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) throw new Error('give: not a list of item names: ' + JSON.stringify(ids));
    if (!whole(gold)) throw new Error('give: gold must be a whole number of 0 or more: ' + JSON.stringify(gold));
    if (!whole(xp)) throw new Error('give: xp must be a whole number of 0 or more: ' + JSON.stringify(xp));
    for (const id of ids) {
      if (!content.items[id]) {
        throw new Error('unknown item: "' + id + '"');
      }
    }
    // Add items to bag
    for (const id of ids) {
      add(state, id);
    }
    // Add gold if above 0
    if (gold > 0) {
      addGold(state, gold);
    }
    // The gains (step 909): what was given shows as pop-ups next to the hero (systems/gains.js), not as a received line; a step's
    // own `line` is still said.
    const gains = ids.map((id) => ({kind: 'item', id}));
    if (gold > 0) gains.push({kind: 'gold', n: gold});
    if (xp > 0) gains.push({kind: 'xp', n: xp});
    let lines = [];
    if (customLine !== undefined) {
      lines.push(customLine);
    }
    // Grant XP and add level-up lines
    if (xp > 0) {
      const oldLevel = state.hero.level;
      const levels = grantXp(state.hero, xp, content.srd.rules);
      for (let lvl = oldLevel + 1; lvl <= state.hero.level; lvl++) {
        lines.push(content.texts.level_up.replace('{level}', lvl));
      }
      return {lines, questAdded: null, levels, gains};
    }
    return {lines, questAdded: null, levels: 0, gains};
  }

  if (word === 'take') {
    const ids = step.take;
    // gold "half": half the gold the hero carries, to the cent (a toll; the same share as data/defeat.json's robbed)
    const gold = step.gold === 'half' ? Math.round(state.gold * 50) / 100 : step.gold ?? 0;
    // Count how many of each id are needed
    const needed = {};
    for (const id of ids) {
      needed[id] = (needed[id] || 0) + 1;
    }
    // Check everything before changing
    for (const id of Object.keys(needed)) {
      if (count(state, id) < needed[id]) {
        throw new Error('cannot take: "' + id + '"');
      }
    }
    if (gold > state.gold) {
      throw new Error('not enough gold: ' + gold);
    }
    // Remove items
    for (const id of ids) {
      remove(state, id);
    }
    // Remove gold
    addGold(state, -gold);
    return {lines: [], questAdded: null, levels: 0, gains: []};
  }

  if (word === 'heal') {
    const amount = step.heal;
    const maxHp = derive(state.hero, content.items, content.srd.rules).maxHp;
    const before = typeof state.hero.hp === 'number' ? state.hero.hp : maxHp;
    // a meal (heal 'hit-die', the author 11 Dec): one Hit Die; none left: `tired`, and the caller says so in the hero's words
    if (amount === 'hit-die') {
      if (!dice) throw new Error('heal "hit-die" needs dice');
      if (eatHitDie(state.hero, content.srd.rules, dice, maxHp) === null) return {lines: [], questAdded: null, levels: 0, gains: [], tired: true};
    } else {
      healHero(state.hero, amount, maxHp);
    }
    const after = typeof state.hero.hp === 'number' ? state.hero.hp : maxHp;
    // the HP gained as a pop-up (step 909); `magic: true` adds the magic specks (a blessing)
    const gains = [];
    if (step.magic === true) gains.push({kind: 'magic'});
    if (after > before) gains.push({kind: 'hp', n: after - before});
    return {lines: [], questAdded: null, levels: 0, gains};
  }

  throw new Error(`not implemented: "${word}"`);
}
