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
 * @param {function(string): Promise<*>} getJson
 * @returns {Promise<Object>}
 */
async function loadContent(getJson) {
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
  const packPath = pathOf(game.packs[0].file, 'packs.0.file');
  if (!Array.isArray(game.maps)) throw ContentError(`${GAME}: maps is missing`, GAME, 'maps');
  const at = game.start && game.start.at;
  if (typeof at !== 'string' || !at.includes('#')) throw ContentError(`${GAME}: start.at is ${JSON.stringify(at)}, not "map#place"`, GAME, 'start.at');

  // 3. Read the files, the SRD's three and the first pack
  const got = {};
  for (const k of FILES) got[k] = await _load(getJson, f[k]);
  const srd = {};
  for (const k of SRD) srd[k] = await _load(getJson, f.srd[k]);
  const pack = await _load(getJson, packPath);

  // 4. Version checks on files that have versions
  for (const k of VERSIONED) _checkVersion(got[k], f[k], k);
  _checkVersion(pack, packPath, 'pack');

  // 5. The start map must be one of the maps
  const startMap = at.split('#')[0];
  if (!game.maps.includes(startMap)) {
    throw ContentError(`${GAME}: start.at names the map "${startMap}", which is not in maps`, GAME, 'start.at');
  }

  // 6. Items as one table by id (A5): SRD items, then story items, story replaces SRD on the same id
  const items = {};
  _addItems(items, srd.items && srd.items.items, f.srd.items, 'items');
  _addItems(items, got.items.list, f.items, 'list');

  return {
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
    maps: {},
  };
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
