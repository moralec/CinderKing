/** core/state.js – the one game state (part 1 of 2) */

/** Create a fresh game state from the manifest. */
export function newState(game, rules) {
  const [map, spot] = game.start.at.split('#');
  return {
    save: 2,
    saved: null,
    playtime: 0,
    at: { map, spot, x: null, y: null, facing: game.start.facing },
    hero: {
      level: 1,
      xp: 0,
      hp: null,
      stats: { ...game.start.hero.stats },
      worn: {},
    },
    bag: {},
    gold: game.start.gold,
    flags: [],
    quests: {},
    notes: {},
    used: [],
    seen: { covers: [], lines: {} },
    rng: 1,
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
 *  - 'on'  : start or keep a quest on at stage 1.
 *  - 'advance' : bump stage by 1 (throws if quest is off).
 *  - 'done' : mark done (start at stage 1 if off).
 * Returns `{ first }` – true only when stage went from 0 to 1.
 */
export function moveQuest(state, id, to) {
  const q = state.quests[id];
  const before = q ? q.stage : 0;
  let first = false;

  if (to === 'on') {
    if (!q) {
      state.quests[id] = { stage: 1, done: false };
      first = true;
    }
  } else if (to === 'advance') {
    if (!q) throw new Error(`quest not on: "${id}"`);
    q.stage += 1;
  } else if (to === 'done') {
    if (!q) {
      state.quests[id] = { stage: 1, done: true };
      first = true;
    } else {
      q.done = true;
    }
  }

  const after = state.quests[id].stage;
  if (before === 0 && after === 1) first = true;
  return { first };
}

/** core/state.js – part 2 of 2 */

/** Add id to state.used once; duplicates are ignored. */
export function markUsed(state, id) {
  if (!state.used.includes(id)) {
    state.used.push(id);
  }
}

/** True when id is already in state.used. */
export function isUsed(state, id) {
  return state.used.includes(id);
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
