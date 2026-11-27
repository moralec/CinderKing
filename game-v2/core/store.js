/** core/store.js – the save store (part 1 of 2) */

/** The storage key used for the game's save data. */
export const SAVE_KEY = 'cinderking.save';

/** The current save version number (matches data/game.json save). */
export const SAVE_VERSION = 2;

/** The keys stored in a save record. */
const SAVE_KEYS = [
  'save', 'saved', 'playtime', 'at', 'hero', 'bag', 'gold',
  'flags', 'quests', 'notes', 'used', 'seen', 'rng',
];

/** Returns true when storage has a save this game can read. */
export function hasSave(storage) {
  const text = storage.getItem(SAVE_KEY);
  if (typeof text !== 'string' || text.length === 0) return false;
  let obj;
  try { obj = JSON.parse(text); } catch { return false; }
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return false;
  const v = obj.save;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > SAVE_VERSION) return false;
  return true;
}

/** Writes a save to storage. Returns true on success, false on failure. */
export function writeSave(state, storage, when) {
  if (typeof when !== 'string') throw new Error(`when must be a string, got ${when}`);
  state.saved = when;
  const record = {};
  for (const k of SAVE_KEYS) {
    record[k] = state[k];
  }
  record.save = SAVE_VERSION;
  record.saved = when;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

/** Upgrade functions: UPGRADES[n - 1] takes a save of version n and returns a new object of version n + 1. */
export const UPGRADES = [
  /** Version 1 → 2: add notes and seen when missing. */
  (v1) => {
    const out = { ...v1 };
    out.save = 2;
    if (!out.notes) out.notes = {};
    if (!out.seen) out.seen = { covers: [], lines: {} };
    return out;
  },
];

/** Read a save back from storage, upgrade it, drop unknown things, return {state, dropped} or null. */
export function readSave(storage, content) {
  // 1. Content must agree on the version.
  if (content.game.save !== SAVE_VERSION) {
    throw new Error(`game save version ${content.game.save} does not match store version ${SAVE_VERSION}`);
  }

  // 2. Read the text; no save → null.
  const text = storage.getItem(SAVE_KEY);
  if (typeof text !== 'string' || text.length === 0) return null;
  let state;
  try {
    state = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof state !== 'object' || state === null) return null;
  // Version above SAVE_VERSION: no save this game can read.
  const v = state.save;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > SAVE_VERSION) return null;

  // 3. Upgrade step by step.
  while (state.save < SAVE_VERSION) {
    const idx = state.save - 1;
    if (!UPGRADES[idx]) {
      throw new Error(`no upgrade for version ${state.save}`);
    }
    const next = UPGRADES[idx](state);
    if (next.save !== state.save + 1) {
      throw new Error(`upgrade produced version ${next.save}, expected ${state.save + 1}`);
    }
    state = next;
  }

  const dropped = [];

  // 4. Drop unknown things.

  // 4a. Bag items not in content.items.
  for (const id of Object.keys(state.bag || {})) {
    if (!content.items[id]) {
      delete state.bag[id];
      dropped.push(`item:${id}`);
    }
  }

  // 4b. Worn slots whose item id is not in content.items.
  for (const slot of Object.keys(state.hero && state.hero.worn || {})) {
    const itemId = state.hero.worn[slot];
    if (itemId && !content.items[itemId]) {
      delete state.hero.worn[slot];
      dropped.push(`item:${itemId}`);
    }
  }

  // 4c. Quests/notes whose quest id is not in content.pack.quests.
  for (const id of Object.keys(state.quests || {})) {
    if (!content.pack.quests[id]) {
      delete state.quests[id];
      if (state.notes && id in state.notes) {
        delete state.notes[id];
      }
      dropped.push(`quest:${id}`);
    }
  }
  for (const id of Object.keys(state.notes || {})) {
    if (!content.pack.quests[id]) {
      delete state.notes[id];
    }
  }

  // 4d. Map not in content.game.maps → reset to start.
  const at = state.at;
  if (at && at.map && !(content.game.maps.includes(at.map))) {
    const [map, spot] = content.game.start.at.split('#');
    state.at = { map, spot, x: null, y: null, facing: content.game.start.facing };
    dropped.push(`map:${at.map}`);
  }

  return { state, dropped };
}
