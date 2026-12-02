/**
 * Content loader: read data/game.json and every file it lists,
 * check versions, merge SRD+story items into one table.
 */

/**
 * Create a ContentError. Works as both ContentError(...) and new ContentError(...).
 * @param {string} message
 * @param {string} file
 * @param {string|null} [field]
 * @returns {Error}
 */
function ContentError(message, file, field) {
  const err = new Error(message);
  err.name = 'ContentError';
  err.file = file;
  err.field = field ?? null;
  // A plain function, not a class (card 522), but `instanceof ContentError` still works for whoever catches it.
  Object.setPrototypeOf(err, ContentError.prototype);
  return err;
}
ContentError.prototype = Object.create(Error.prototype, { constructor: { value: ContentError, writable: true, configurable: true } });

// The files game.json lists, each read once; the version key each must carry (the rest have none, card 522).
const FILES = ['cast', 'items', 'shops', 'texts', 'layouts', 'audio', 'overlays', 'covers', 'backdrops', 'battle', 'defeat'];
const VERSIONED = ['cast', 'items', 'shops', 'texts', 'layouts', 'audio', 'overlays'];
const SRD = ['rules', 'items', 'monsters'];
const GAME = 'data/game.json';

/**
 * Load the game's content. getJson(path) returns a promise of the parsed JSON.
 * Every error is a ContentError whose message names the file and the field, so the author can find it.
 * With opts.schema (step 931, design schema-check D1), each pack is checked against the schema file before the merge
 * (core/schema-check.js): the warnings are content.warnings, and with opts.check 'error' the first one is thrown as a ContentError.
 * Without opts nothing is checked and content has no `warnings` key.
 * @param {function(string): Promise<*>} getJson
 * @param {{schema: Object, check: ('warn'|'error')}} [opts]
 * @returns {Promise<Object>}
 */
async function loadContent(getJson, opts) {
  // 1. Read the manifest
  const game = await _load(getJson, GAME);
  if (!game || game.game !== 1) {
    throw ContentError(`${GAME}: game is ${JSON.stringify(game && game.game)}, must be 1`, GAME, 'game');
  }

  // 2. Every path it lists must be there: a missing one would be read as "undefined"
  const f = game.files || {};
  const pathOf = (v, field) => {
    if (typeof v !== 'string' || !v) throw ContentError(`${GAME}: ${field} is missing`, GAME, field);
    return v;
  };
  for (const k of FILES) pathOf(f[k], 'files.' + k);
  for (const k of SRD) pathOf(f.srd && f.srd[k], 'files.srd.' + k);
  if (!Array.isArray(game.packs) || !game.packs[0]) throw ContentError(`${GAME}: packs is missing`, GAME, 'packs');
  for (let i = 0; i < game.packs.length; i++) {
    pathOf(game.packs[i].file, `packs.${i}.file`);
  }
  if (!Array.isArray(game.maps)) throw ContentError(`${GAME}: maps is missing`, GAME, 'maps');
  const at = game.start && game.start.at;
  if (typeof at !== 'string' || !at.includes('#')) throw ContentError(`${GAME}: start.at is ${JSON.stringify(at)}, not "map#place"`, GAME, 'start.at');
  // the name the save is stored under (step 924): each game its own, so two games never share a save
  if (typeof game.save_key !== 'string' || !game.save_key) throw ContentError(`${GAME}: save_key is missing or empty (the name the save is stored under)`, GAME, 'save_key');

  // 3. Read the files, the SRD's three, and every pack
  const got = {};
  for (const k of FILES) got[k] = await _load(getJson, f[k]);
  const srd = {};
  for (const k of SRD) srd[k] = await _load(getJson, f.srd[k]);
  const packs = [];
  for (let i = 0; i < game.packs.length; i++) {
    packs.push(await _load(getJson, game.packs[i].file));
  }

  // 4. Version checks on files that have versions
  for (const k of VERSIONED) _checkVersion(got[k], f[k], k);
  for (let i = 0; i < packs.length; i++) {
    _checkVersion(packs[i], game.packs[i].file, 'pack');
  }

  // 4b. The schema check (step 931): each pack before the merge, so a warning names its pack file
  let warnings = null;
  if (opts && opts.schema) {
    warnings = [];
    for (let i = 0; i < packs.length; i++) warnings.push(...checkPack(packs[i], opts.schema, game.packs[i].file));
    if (opts.check === 'error' && warnings.length > 0) {
      const w = warnings[0];
      throw ContentError(`${w.file}: ${w.path}: ${w.what} (${warnings.length} problem(s) against core/schema.json)`, w.file, w.path);
    }
  }

  // 5. Merge every pack into one
  const pack = _mergePacks(packs, game.packs);
  const chapters = game.packs.map((p) => p.chapter);

  // 6. The start map must be one of the maps
  const startMap = at.split('#')[0];
  if (!game.maps.includes(startMap)) {
    throw ContentError(`${GAME}: start.at names the map "${startMap}", which is not in maps`, GAME, 'start.at');
  }

  // 7. Items as one table by id (A5): SRD items, then story items, story replaces SRD on the same id
  const items = {};
  _addItems(items, srd.items && srd.items.items, f.srd.items, 'items');
  _addItems(items, got.items.list, f.items, 'list');

  const content = {
    game,
    cast: got.cast,
    items,
    shops: got.shops,
    texts: got.texts,
    layouts: got.layouts,
    audio: got.audio,
    overlays: got.overlays,
    covers: got.covers,
    backdrops: got.backdrops,
    battle: got.battle,
    defeat: got.defeat,
    srd,
    pack,
    chapters,
    maps: {},
  };
  if (warnings) content.warnings = warnings;
  return content;
}

// The lists the engine reads first-true (core/story.js takes the first entry whose condition holds). In these, and in a person's
// talks, a later pack's entries go AHEAD of the earlier packs' (step 927): the later chapter's entry wins while its condition holds,
// and the earlier one's is the fallback. Every other list keeps pack order.
const FIRST_TRUE = ['places', 'journal', 'locks', 'lights', 'encounters', 'sounds'];

/**
 * Merge every pack into one. Start with a copy of the first pack, then each later pack in order.
 * Scalar keys (start, pack, chapter, title, ...): first pack wins.
 * Lists: concatenate, the later pack last; in a FIRST_TRUE list the later pack first. For flags, skip duplicates.
 * For other lists with id, error on duplicate.
 * Plain objects (talks, quests, texts, ...): merge by key. For talks, join the lists, the later pack's talks first.
 * For others, error on duplicate key.
 * Keys only in later packs: take as-is.
 * @param {Array<Object>} packs
 * @param {Array<Object>} packMeta
 * @returns {Object}
 */
function _mergePacks(packs, packMeta) {
  // Start with a deep copy of the first pack
  const merged = JSON.parse(JSON.stringify(packs[0]));

  for (let i = 1; i < packs.length; i++) {
    const later = packs[i];
    const laterPath = packMeta[i].file;

    for (const key of Object.keys(later)) {
      const laterVal = later[key];

      // Scalar keys or start: first pack wins
      if (key === 'start' || !Array.isArray(laterVal) && typeof laterVal !== 'object' || laterVal === null) {
        if (!merged.hasOwnProperty(key)) {
          merged[key] = laterVal;
        }
        continue;
      }

      // Lists
      if (Array.isArray(laterVal)) {
        if (!merged.hasOwnProperty(key)) {
          merged[key] = JSON.parse(JSON.stringify(laterVal));
          continue;
        }
        // flags: skip duplicates
        if (key === 'flags') {
          for (const item of laterVal) {
            if (!merged[key].includes(item)) {
              merged[key].push(item);
            }
          }
          continue;
        }
        // Other lists: join, but check for duplicate ids
        // A first-true list (step 927): the later pack's entries go ahead of what is joined so far, in their own order,
        // so that a later chapter's entry is tried first and the earlier one's is the fallback.
        const ahead = [];
        for (const item of laterVal) {
          if (item && typeof item === 'object' && item.id !== undefined) {
            const found = merged[key].find((m) => m && m.id === item.id) || ahead.find((m) => m && m.id === item.id);
            if (found) {
              throw ContentError(`${laterPath}: ${key} has the id "${item.id}", already in an earlier pack`, laterPath, key);
            }
          }
          if (FIRST_TRUE.includes(key)) ahead.push(JSON.parse(JSON.stringify(item)));
          else merged[key].push(JSON.parse(JSON.stringify(item)));
        }
        if (ahead.length) merged[key] = ahead.concat(merged[key]);
        continue;
      }

      // Plain objects (talks, quests, texts, scenes, doors, ...
      if (typeof laterVal === 'object' && laterVal !== null) {
        if (!merged.hasOwnProperty(key)) {
          merged[key] = JSON.parse(JSON.stringify(laterVal));
          continue;
        }
        // talks: join the lists, a person's talks from the later pack ahead of the joined ones (step 927: first-true)
        if (key === 'talks') {
          for (const person of Object.keys(laterVal)) {
            if (!merged[key].hasOwnProperty(person)) {
              merged[key][person] = JSON.parse(JSON.stringify(laterVal[person]));
            } else {
              merged[key][person] = JSON.parse(JSON.stringify(laterVal[person])).concat(merged[key][person]);
            }
          }
          continue;
        }
        // Other objects: merge by key, error on duplicate
        for (const id of Object.keys(laterVal)) {
          if (merged[key].hasOwnProperty(id)) {
            throw ContentError(`${laterPath}: ${key} has the id "${id}", already in an earlier pack`, laterPath, key);
          }
          merged[key][id] = JSON.parse(JSON.stringify(laterVal[id]));
        }
        continue;
      }
    }
  }

  return merged;
}

// Put a file's list of item records into the table; a record without an id cannot be found again, so it is an error.
function _addItems(items, list, path, field) {
  if (!Array.isArray(list)) throw ContentError(`${path}: ${field} is not a list`, path, field);
  list.forEach((item, i) => {
    if (!item || typeof item.id !== 'string' || !item.id) throw ContentError(`${path}: ${field}.${i} has no id`, path, `${field}.${i}.id`);
    items[item.id] = item;
  });
}

/**
 * Load a JSON file via getJson, wrapping errors as ContentError.
 * @param {function(string): Promise<*>} getJson
 * @param {string} path
 * @returns {Promise<*>}
 */
async function _load(getJson, path) {
  try {
    return await getJson(path);
  } catch (e) {
    throw ContentError('cannot load "' + path + '"', path, null);
  }
}

/**
 * Check a loaded file has its version key set to 1.
 * @param {*} data
 * @param {string} path
 * @param {string} key
 */
function _checkVersion(data, path, key) {
  if (!data || data[key] !== 1) {
    throw ContentError(`${path}: ${key} is ${JSON.stringify(data && data[key])}, must be 1`, path, key);
  }
}

import { parseMap, placeOf } from './tiled.js';
import { checkPack } from './schema-check.js';

/**
 * Resolve a path relative to the map file's folder (data/maps/).
 * Each ".." drops one folder level from "data/maps".
 * @param {string} relPath
 * @returns {string}
 */
function resolvePath(relPath) {
  const parts = relPath.split('/');
  const result = 'data/maps'.split('/'); // start in the map file's folder: "room.png" is data/maps/room.png
  for (const part of parts) {
    if (part === '..') {
      if (result.length > 0) result.pop();
    } else if (part !== '.' && part !== '') {
      result.push(part);
    }
  }
  return result.join('/');
}

/**
 * Load a map by id, caching it in content.maps.
 * @param {Object} content
 * @param {string} id
 * @param {function(string): Promise<*>} getJson
 * @returns {Promise<Object>}
 */
export async function loadMap(content, id, getJson) {
  // Return cached map if already loaded
  if (content.maps[id]) return content.maps[id];

  // Check id is listed in game.maps
  if (!content.game.maps.includes(id)) {
    throw ContentError(`data/game.json: maps does not list "${id}"`, 'data/game.json', 'maps');
  }

  const path = 'data/maps/' + id + '.tmj';

  // Read the map file
  let tmj;
  try {
    tmj = await getJson(path);
  } catch (e) {
    throw ContentError('cannot load "' + path + '"', path, null);
  }

  // Parse it
  let map;
  try {
    map = parseMap(tmj);
  } catch (e) {
    throw ContentError(path + ': ' + e.message, path, null);
  }

  // Validate id matches
  if (map.id !== id) {
    throw ContentError(`${path}: id is "${map.id}", not "${id}"`, path, 'id');
  }

  // The map's ways (step 938, design door-conditions D5): every `shut` id is a line of data/texts.json `shut`, and an exit's own
  // `to` agrees with the pack gate's `to` for that exit when both give one; so a broken way stops here, not at the first walk.
  const shutLines = (content.texts && content.texts.shut) || {};
  for (const [kind, key] of [['door', 'doors'], ['exit', 'exits'], ['block', 'blocks']]) {
    for (const [name, obj] of Object.entries(map[key] || {})) {
      if (obj.shut && typeof shutLines[obj.shut] !== 'string') {
        throw ContentError(`${path}: ${kind} "${name}" has shut "${obj.shut}", not a line of data/texts.json shut`, path, 'shut');
      }
    }
  }
  const gates = (content.pack && content.pack.gates) || [];
  for (const [name, exit] of Object.entries(map.exits || {})) {
    if (!exit.to) continue;
    const gate = gates.find((g) => g.map === id && g.exit === name);
    if (gate && gate.to && gate.to !== exit.to) {
      throw ContentError(`${path}: exit "${name}" has to "${exit.to}", but the story's gate sends it to "${gate.to}"`, path, 'to');
    }
  }

  // Resolve image paths relative to data/maps/
  if (map.ground) {
    map.ground = resolvePath(map.ground);
  }
  if (map.over) {
    map.over = resolvePath(map.over);
  }

  content.maps[id] = map;
  return map;
}

/**
 * Resolve a place reference like "map#name" to {map, x, y, facing}.
 * @param {Object} content
 * @param {string} ref
 * @returns {{map:string, x:number, y:number, facing:string}}
 */
export function resolve(content, ref) {
  const hashIdx = ref.indexOf('#');
  if (hashIdx < 0) {
    throw new Error('no place in ref "' + ref + '"');
  }

  const mapName = ref.slice(0, hashIdx);
  const name = ref.slice(hashIdx + 1);

  const map = content.maps[mapName];
  if (!map) {
    throw new Error('map not loaded: "' + mapName + '"');
  }

  const { x, y, facing } = placeOf(map, name);
  return { map: mapName, x, y, facing };
}

export { ContentError, loadContent };
