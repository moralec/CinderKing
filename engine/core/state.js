/** core/state.js – the one game state (part 1 of 2) */
import { SAVE_VERSION } from './store.js';

/** Create a fresh game state from the manifest. */
export function newState(game, rules) {
  const [map, spot] = game.start.at.split('#');
  return {
    save: SAVE_VERSION,
    saved: null,
    playtime: 0,
    at: { map, spot, x: null, y: null, facing: game.start.facing },
    hero: {
      level: 1,
      xp: 0,
      hp: null,
      stats: { ...game.start.hero.stats },
      worn: {},
      ...(game.start.hero.name !== undefined && { name: game.start.hero.name }),
      ...(game.start.hero.cls !== undefined && { cls: game.start.hero.cls }),
    },
    bag: {},
    gold: game.start.gold,
    flags: [],
    quests: {},
    notes: {},
    used: [],
    asked: [],
    seen: { covers: [], lines: {} },
    chapter: (game.packs && game.packs[0] && game.packs[0].chapter) || 'P',
    rng: 1,
    // the maps stood on, in the order first entered (design map-screen: the map on X colours the areas visited)
    visited: [map],
  };
}

/** Add a flag once – duplicates are ignored. */
export function setFlag(state, flag) {
  if (!state.flags.includes(flag)) {
    state.flags.push(flag);
  }
}

/** Return a quest's status: 'off', 'on', or 'done'. */
export function questStatus(state, id) {
  const q = state.quests[id];
  if (!q) return 'off';
  if (q.done) return 'done';
  return 'on';
}

/** Return a quest's stage number (0 when off). */
export function questStage(state, id) {
  const q = state.quests[id];
  if (!q) return 0;
  return q.stage;
}

/**
 * Change a quest's state.
 *  - 'on'  : start a quest at stage 0 (off quest); on quest is unchanged.
 *  - 'advance' : bump stage by 1 (throws if quest is off).
 *  - 'done' : mark done (stage 0 if off).
 * Returns `{ first }` – true only when stage went from 0 to 1.
 */
export function moveQuest(state, id, to) {
  const q = state.quests[id];
  const before = q ? q.stage : 0;

  if (to === 'on') {
    if (!q) {
      state.quests[id] = { stage: 0, done: false };
    }
  } else if (to === 'advance') {
    if (!q) throw new Error(`quest not on: "${id}"`);
    q.stage += 1;
  } else if (to === 'done') {
    if (!q) {
      state.quests[id] = { stage: 0, done: true };
    } else {
      q.done = true;
    }
  } else {
    // A misspelt `to` (or a note step whose first key is "quest") must not pass silently.
    throw new Error(`unknown quest move: "${to}"`);
  }

  const after = state.quests[id].stage;
  const first = before === 0 && after === 1;
  return { first };
}

/** core/state.js – part 2 of 2 */

/** Add id to state.used once; duplicates are ignored. */
export function markUsed(state, id) {
  // engine audit D1: only an id; anything else in the save's used list once lost the whole save
  if (typeof id !== 'string' || !id) throw new Error('markUsed: no id (' + JSON.stringify(id) + ')');
  if (!state.used.includes(id)) {
    state.used.push(id);
  }
}

/** True when id is already in state.used. */
export function isUsed(state, id) {
  return state.used.includes(id);
}

/** Add id to state.asked once; duplicates are ignored. */
export function markAsked(state, id) {
  if (!state.asked) state.asked = [];
  if (!state.asked.includes(id)) {
    state.asked.push(id);
  }
}

/** True when id is already in state.asked. */
export function wasAsked(state, id) {
  if (!state.asked) return false;
  return state.asked.includes(id);
}

/** Append text to state.notes[quest], creating the list if needed. */
export function addNote(state, quest, text) {
  if (!state.notes[quest]) state.notes[quest] = [];
  state.notes[quest].push(text);
}

/** Set state.at to {map, spot: null, x, y, facing}. */
export function setAt(state, map, x, y, facing) {
  state.at = { map, spot: null, x, y, facing };
}

/** Return which plain line comes next for who (0 at first). */
export function turn(state, who) {
  if (state.seen.lines[who] === undefined) return 0;
  return state.seen.lines[who];
}

/** Set the next line index for who. */
export function setTurn(state, who, n) {
  state.seen.lines[who] = n;
}
