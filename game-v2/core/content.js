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
  err.field = field;
  return err;
}

/**
 * Load the game's content. getJson(path) returns a promise of the parsed JSON.
 * @param {function(string): Promise<*>} getJson
 * @returns {Promise<Object>}
 */
async function loadContent(getJson) {
  // 1. Read the manifest
  let game;
  try {
    game = await getJson('data/game.json');
  } catch (e) {
    throw ContentError('cannot load "data/game.json"', 'data/game.json', null);
  }
  if (game.game !== 1) {
    throw ContentError('bad game version', 'data/game.json', 'game');
  }

  // 2. Read every file listed in game.files
  const f = game.files;
  const cast = await _load(getJson, f.cast);
  const itemsStory = await _load(getJson, f.items);
  const shops = await _load(getJson, f.shops);
  const texts = await _load(getJson, f.texts);
  const layouts = await _load(getJson, f.layouts);
  const audio = await _load(getJson, f.audio);
  const overlays = await _load(getJson, f.overlays);
  const covers = await _load(getJson, f.covers);
  const backdrops = await _load(getJson, f.backdrops);
  const battle = await _load(getJson, f.battle);
  const defeat = await _load(getJson, f.defeat);
  const srdRules = await _load(getJson, f.srd.rules);
  const srdItems = await _load(getJson, f.srd.items);
  const srdMonsters = await _load(getJson, f.srd.monsters);

  // 3. Read the first pack
  const pack = await _load(getJson, game.packs[0].file);

  // 4. Version checks on files that have versions
  _checkVersion(cast, f.cast, 'cast');
  _checkVersion(itemsStory, f.items, 'items');
  _checkVersion(shops, f.shops, 'shops');
  _checkVersion(texts, f.texts, 'texts');
  _checkVersion(layouts, f.layouts, 'layouts');
  _checkVersion(audio, f.audio, 'audio');
  _checkVersion(overlays, f.overlays, 'overlays');
  _checkVersion(pack, game.packs[0].file, 'pack');

  // 5. Check start.at map exists in game.maps
  const startMap = game.start.at.split('#')[0];
  if (!game.maps.includes(startMap)) {
    throw ContentError('unknown start map', 'data/game.json', 'start.at');
  }

  // 6. Merge items: SRD items + story items, story replaces SRD on same id
  const items = {};
  for (const item of srdItems.items) {
    items[item.id] = item;
  }
  for (const item of itemsStory.list) {
    items[item.id] = item;
  }

  return {
    game,
    cast,
    items,
    shops,
    texts,
    layouts,
    audio,
    overlays,
    covers,
    backdrops,
    battle,
    defeat,
    srd: {
      rules: srdRules,
      items: srdItems,
      monsters: srdMonsters,
    },
    pack,
    maps: {},
  };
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
    throw ContentError('bad version', path, key);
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
  const baseParts = 'data/maps'.split('/');
  const parts = relPath.split('/');
  const result = [];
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
    throw ContentError('unknown map "' + id + '"', 'data/game.json', 'maps');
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
    throw ContentError(e.message, path, null);
  }

  // Validate id matches
  if (map.id !== id) {
    throw ContentError('map id mismatch', path, 'id');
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
