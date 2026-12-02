/** Shop rules: what shops sell, at what price, and what items sell back for. */
import {count, add, remove, addGold} from './bag.js';

/**
 * Returns the whole-gp price for a pack of the item.
 * @param {number} cost - unit cost in gp
 * @param {number} pack - pack size (whole number >= 1)
 * @returns {number} price in whole gp
 */
export function packPrice(cost, pack = 1) {
  if (!Number.isInteger(pack) || pack < 1) {
    throw new Error('bad pack: ' + JSON.stringify(pack));
  }
  return Math.max(1, Math.ceil(Math.round(cost * pack * 100) / 100));
}

/**
 * Returns the list of wares a shop sells: [{id, name, price, pack}].
 * @param {Object} shop - {keeper, wares: [item id or {id, pack}]}
 * @param {Object} items - map from item id to item data
 * @returns {{id: string, name: string, price: number, pack: number}[]}
 */
export function wares(shop, items) {
  return shop.wares.map(function (entry) {
    const id = typeof entry === 'string' ? entry : entry.id;
    const pack = typeof entry === 'string' ? 1 : (entry.pack != null ? entry.pack : 1);
    if (!items[id]) {
      throw new Error('unknown item: "' + id + '"');
    }
    var item = items[id];
    if (item.cost_gp == null) {
      throw new Error('not for sale: "' + id + '"');
    }
    if (!Number.isInteger(pack) || pack < 1) {
      throw new Error('bad pack: ' + JSON.stringify(pack));
    }
    if (item.kind === 'weapon' && pack > 1) {
      throw new Error('no packs of weapons: "' + id + '"');
    }
    return {id: id, name: item.name, price: packPrice(item.cost_gp, pack), pack: pack};
  });
}

/**
 * Returns the sell-back price: half the cost_gp, rounded down.
 * @param {Object} item - item data
 * @returns {number}
 */
export function sellPrice(item) {
  if (item.cost_gp == null) {
    return 0;
  }
  return Math.floor(item.cost_gp / 2);
}

/**
 * Buy a pack of id from a shop's wares.
 * @param {Object} state - game state with gold and bag
 * @param {string} id - item id to buy
 * @param {Object} items - map from item id to item data
 * @param {number} pack - pack size (whole number >= 1, default 1)
 * @returns {{ok: boolean, why: string|null}}
 */
export function buy(state, id, items, pack = 1) {
  if (!items[id]) {
    throw new Error('unknown item: "' + id + '"');
  }
  const item = items[id];
  if (item.cost_gp == null) {
    throw new Error('not for sale: "' + id + '"');
  }
  if (!Number.isInteger(pack) || pack < 1) {
    throw new Error('bad pack: ' + JSON.stringify(pack));
  }
  if (item.kind === 'weapon' && pack > 1) {
    throw new Error('no packs of weapons: "' + id + '"');
  }
  const price = packPrice(item.cost_gp, pack);
  if (state.gold < price) {
    return {ok: false, why: 'gold'};
  }
  addGold(state, -price);
  add(state, id, pack);
  return {ok: true, why: null};
}

/**
 * Sell one of id back to the shop.
 * @param {Object} state - game state with gold and bag
 * @param {string} id - item id to sell
 * @param {Object} items - map from item id to item data
 * @returns {{ok: boolean, gold: number}}
 */
export function sell(state, id, items) {
  if (!items[id]) {
    return {ok: false, gold: 0};
  }
  if (count(state, id) === 0) {
    return {ok: false, gold: 0};
  }
  const sp = sellPrice(items[id]);
  if (sp === 0) {
    return {ok: false, gold: 0};
  }
  remove(state, id, 1);
  addGold(state, sp);
  return {ok: true, gold: sp};
}
