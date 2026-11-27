/** core/effects.js – the commands that change state (part 1 of 3) */

import {setFlag, moveQuest, addNote} from './state.js';
import {add, remove, addGold, count} from './bag.js';
import {grantXp, healHero, derive} from './hero.js';

/** The six effect words. */
export const EFFECTS = ['set-flag', 'quest', 'note', 'give', 'take', 'heal'];

/** Join list items: "A", "A and B", "A, B and C". */
function joinList(parts) {
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return parts[0] + ' and ' + parts[1];
  return parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
}

/** Apply a single effect step. Returns {lines, questAdded, levels}. */
export function applyEffect(step, state, content) {
  const word = Object.keys(step)[0];
  if (!EFFECTS.includes(word)) {
    throw new Error(`not an effect: "${word}"`);
  }

  if (word === 'set-flag') {
    setFlag(state, step['set-flag']);
    return {lines: [], questAdded: null, levels: 0};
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
      return {lines: [], questAdded: content.pack.quests[id].name, levels: 0};
    }
    return {lines: [], questAdded: null, levels: 0};
  }

  if (word === 'note') {
    // A note on a quest the pack does not have would never show in the journal.
    if (!content.pack.quests[step.quest]) {
      throw new Error(`unknown quest: "${step.quest}"`);
    }
    addNote(state, step.quest, step.note);
    return {lines: [], questAdded: null, levels: 0};
  }

  if (word === 'give') {
    const ids = step.give;
    const gold = step.gold ?? 0;
    const xp = step.xp ?? 0;
    const customLine = step.line;
    // Validate all items exist before changing anything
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
    // Build lines: `line` replaces only the received line; xp below is still granted.
    const parts = [];
    for (const id of ids) {
      parts.push(content.items[id].name);
    }
    if (gold > 0) {
      parts.push(gold + ' gp');
    }
    let lines = [];
    if (customLine !== undefined) {
      lines.push(customLine);
    } else if (parts.length > 0) {
      const itemsStr = joinList(parts);
      lines.push(content.texts.received.replace('{items}', itemsStr));
    }
    // Grant XP and add level-up lines
    if (xp > 0) {
      const oldLevel = state.hero.level;
      const levels = grantXp(state.hero, xp, content.srd.rules);
      for (let lvl = oldLevel + 1; lvl <= state.hero.level; lvl++) {
        lines.push(content.texts.level_up.replace('{level}', lvl));
      }
      return {lines, questAdded: null, levels};
    }
    return {lines, questAdded: null, levels: 0};
  }

  if (word === 'take') {
    const ids = step.take;
    const gold = step.gold ?? 0;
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
    return {lines: [], questAdded: null, levels: 0};
  }

  if (word === 'heal') {
    const amount = step.heal;
    const maxHp = derive(state.hero, content.items, content.srd.rules).maxHp;
    healHero(state.hero, amount, maxHp);
    return {lines: [], questAdded: null, levels: 0};
  }

  throw new Error(`not implemented: "${word}"`);
}
