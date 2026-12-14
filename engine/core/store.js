/** core/store.js – the save store (part 1 of 2) */

/** The current save version number (matches data/game.json save). */
export const SAVE_VERSION = 3;

/** The keys stored in a save record. */
const SAVE_KEYS = [
  'save', 'saved', 'playtime', 'at', 'hero', 'bag', 'gold',
  'flags', 'quests', 'notes', 'used', 'asked', 'seen', 'chapter', 'rng', 'visited',
];

/** The name the game's save is stored under (step 923): the game's own, data/game.json save_key (core/content.js requires it). */
function keyOf(content) {
  return content.game.save_key;
}

/** Returns true when storage has a save this game can read, under the game's save name. */
export function hasSave(storage, content) {
  return parse(storage.getItem(keyOf(content))) !== null;
}

// The save under the key as an object of SAVE_VERSION, or null when there is none this game can read: no text, broken JSON, not a
// plain object, a version outside 1..SAVE_VERSION, or (after upgrading) a key of A7 missing or of the wrong kind. hasSave and readSave
// share it, so the title offers Continue exactly when the load will work; a parseable but broken save (`"bag": "x"`) made readSave
// throw on `delete` and `{"save": 2}` loaded a state with no hero.
function parse(text, dropped) {
  if (typeof text !== 'string' || text.length === 0) return null;
  let obj;
  try { obj = JSON.parse(text); } catch { return null; }
  if (!isObj(obj)) return null;
  const v = obj.save;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > SAVE_VERSION) return null;
  while (obj.save < SAVE_VERSION) {
    const n = obj.save;
    if (!UPGRADES[n - 1]) throw new Error(`no upgrade for save version ${n}`);
    obj = UPGRADES[n - 1](obj);
    if (!isObj(obj) || obj.save !== n + 1) {
      throw new Error(`upgrade of save version ${n} gave version ${isObj(obj) ? obj.save : obj}, expected ${n + 1}`);
    }
  }
  if (obj.asked === undefined) obj.asked = [];
  if (obj.chapter === undefined) obj.chapter = 'P';
  // engine audit D1: in the lists of names, what is not a name is dropped (and listed), not the whole save
  for (const k of ['flags', 'used', 'asked', 'visited']) {
    if (!Array.isArray(obj[k])) continue;
    const keep = obj[k].filter((x) => typeof x === 'string');
    if (keep.length !== obj[k].length && dropped) for (const x of obj[k]) if (typeof x !== 'string') dropped.push(k + ':' + JSON.stringify(x));
    obj[k] = keep;
  }
  return broken(obj) ? null : obj;
}

const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const isPos = (x) => x === null || isNum(x);
const isStrList = (x) => Array.isArray(x) && x.every((s) => typeof s === 'string');

// What is wrong with a save of SAVE_VERSION (A7), or '' when nothing is. Only the kinds the game relies on are checked.
function broken(s) {
  const at = s.at, hero = s.hero;
  if (!isObj(at) || typeof at.map !== 'string' || !isPos(at.x) || !isPos(at.y)) return 'at';
  if (!isObj(hero) || !isObj(hero.stats) || !isObj(hero.worn) || !Number.isInteger(hero.level) || !isNum(hero.xp)) return 'hero';
  if (!(hero.hp === null || isNum(hero.hp))) return 'hero.hp';
  if (!isObj(s.bag) || !Object.values(s.bag).every((n) => Number.isInteger(n) && n > 0)) return 'bag';
  if (!isNum(s.gold) || s.gold < 0) return 'gold';
  if (!isStrList(s.flags) || !isStrList(s.used)) return 'flags';
  if (!isStrList(s.asked)) return 'asked';
  if (!isObj(s.quests) || !Object.values(s.quests).every(isObj)) return 'quests';
  if (!isObj(s.notes) || !Object.values(s.notes).every(isStrList)) return 'notes';
  if (!isObj(s.seen) || !isStrList(s.seen.covers) || !isObj(s.seen.lines)) return 'seen';
  if (typeof s.chapter !== 'string' || !s.chapter) return 'chapter';
  if (!Number.isInteger(s.rng)) return 'rng';
  if (!isStrList(s.visited)) return 'visited';
  return '';
}

/** Writes a save to storage, under the game's save name. Returns true on success, false on failure. */
export function writeSave(state, storage, when, content) {
  if (typeof when !== 'string') throw new Error(`when must be a string, got ${when}`);
  const key = keyOf(content);
  state.saved = when;
  const record = {};
  for (const k of SAVE_KEYS) {
    record[k] = state[k];
  }
  record.save = SAVE_VERSION;
  record.saved = when;
  try {
    storage.setItem(key, JSON.stringify(record));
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
  /** Version 2 → 3 (design map-screen): add visited, the save's own map when it has one (a broken save is caught after, never here). */
  (v2) => {
    const out = { ...v2 };
    out.save = 3;
    if (!Array.isArray(out.visited)) out.visited = (isObj(out.at) && typeof out.at.map === 'string') ? [out.at.map] : [];
    return out;
  },
];

/** Read a save back from storage, upgrade it, drop unknown things, return {state, dropped} or null. */
export function readSave(storage, content) {
  // 1. Content must agree on the version.
  if (content.game.save !== SAVE_VERSION) {
    throw new Error(`game save version ${content.game.save} does not match store version ${SAVE_VERSION}`);
  }

  // 2-3. Read the text, upgraded step by step and checked; no save this game can read -> null (exactly when hasSave is false).
  const dropped = [];
  const state = parse(storage.getItem(keyOf(content)), dropped);
  if (state === null) return null;

  // 3b. Engine audit D2: the content's renames (game.json `renames`), before anything unknown is dropped.
  applyRenames(state, content.game.renames || {});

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
  // A quest that is only in notes is dropped and listed too (card 641: "listed once").
  for (const id of Object.keys(state.notes || {})) {
    if (!content.pack.quests[id]) {
      delete state.notes[id];
      dropped.push(`quest:${id}`);
    }
  }

  // 4d. Map not in content.game.maps → reset to start.
  const at = state.at;
  if (at && at.map && !(content.game.maps.includes(at.map))) {
    const [map, spot] = content.game.start.at.split('#');
    state.at = { map, spot, x: null, y: null, facing: content.game.start.facing };
    dropped.push(`map:${at.map}`);
  }

  // 4e. Visited maps not in content.game.maps (design map-screen).
  const kept = [];
  for (const id of state.visited) {
    if (content.game.maps.includes(id)) { if (!kept.includes(id)) kept.push(id); }
    else dropped.push(`visited:${id}`);
  }
  state.visited = kept;

  // 4f. Engine audit D2: a quest's saved stage within the stages the content names (its highest stage:<quest>:N in the packs).
  const last = lastStages(content.pack);
  for (const [id, q] of Object.entries(state.quests)) {
    const max = last[id] || 0;
    const stage = Number.isInteger(q.stage) && q.stage >= 0 ? q.stage : 0;
    const to = Math.min(stage, Math.max(max, 0));
    if (to !== q.stage && (max > 0 || !Number.isInteger(q.stage) || q.stage < 0)) { dropped.push(`stage:${id}:${q.stage}->${to}`); q.stage = to; }
  }

  return { state, dropped };
}

/** The renames a game may make between versions (engine audit D2): game.json `renames`, each {old: new}. */
export const RENAME_KINDS = ['flags', 'used', 'items', 'quests', 'maps'];

/** What is wrong with game.json `renames`, or '' (loadContent refuses it). */
export function badRenames(r) {
  if (r === undefined) return '';
  if (!isObj(r)) return 'not an object';
  for (const [k, m] of Object.entries(r)) {
    if (!RENAME_KINDS.includes(k)) return `"${k}" is not one of ${RENAME_KINDS.join(', ')}`;
    if (!isObj(m)) return `${k} is not an object of old: new`;
    for (const [a, b] of Object.entries(m)) if (typeof b !== 'string' || !b || !a) return `${k}.${a}: ${JSON.stringify(b)} is not a name`;
  }
  return '';
}

function applyRenames(state, R) {
  const to = (m, x) => (m && Object.prototype.hasOwnProperty.call(m, x) ? m[x] : x);
  const list = (m, xs) => { const out = []; for (const x of xs) { const y = to(m, x); if (!out.includes(y)) out.push(y); } return out; };
  if (R.flags) state.flags = list(R.flags, state.flags);
  if (R.used) state.used = list(R.used, state.used);
  if (R.items) {
    const bag = {};
    for (const [id, n] of Object.entries(state.bag)) { const k = to(R.items, id); bag[k] = (bag[k] || 0) + n; }
    state.bag = bag;
    for (const slot of Object.keys(state.hero.worn)) state.hero.worn[slot] = to(R.items, state.hero.worn[slot]);
  }
  if (R.quests) {
    const qs = {}, ns = {};
    for (const [id, q] of Object.entries(state.quests)) {
      const k = to(R.quests, id), had = qs[k];
      // two saved quests become one: the further on of the two
      qs[k] = had ? { ...had, stage: Math.max(had.stage || 0, q.stage || 0), done: !!(had.done || q.done) } : q;
    }
    for (const [id, lines] of Object.entries(state.notes)) { const k = to(R.quests, id); ns[k] = [...(ns[k] || []), ...lines.filter((l) => !(ns[k] || []).includes(l))]; }
    state.quests = qs; state.notes = ns;
  }
  if (R.maps) {
    if (state.at) state.at.map = to(R.maps, state.at.map);
    state.visited = list(R.maps, state.visited);
  }
}

/**
 * Each quest's last stage, by id: the larger of its highest stage named in the packs (stage:<quest>:N or N-M) and the number of
 * `{quest, to: 'advance'}` commands for it (a save made by the game cannot go past either; a stage named only up to 2 with seven
 * advances, as pellas-knight, keeps a saved 5).
 */
function lastStages(pack) {
  const out = {}, text = JSON.stringify(pack);
  const up = (id, n) => { if (!(out[id] >= n)) out[id] = n; };
  for (const m of text.matchAll(/stage:([a-z0-9-]+):(\d+)(?:-(\d+))?/g)) up(m[1], Math.max(Number(m[2]), Number(m[3] || 0)));
  const adv = {};
  (function walk(o) {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!o || typeof o !== 'object') return;
    if (typeof o.quest === 'string' && o.to === 'advance') adv[o.quest] = (adv[o.quest] || 0) + 1;
    Object.values(o).forEach(walk);
  })(pack);
  for (const [id, n] of Object.entries(adv)) up(id, n);
  return out;
}

