/** Shop rules: what shops sell, at what price, and what items sell back for. */
import {count, add, remove, addGold} from './bag.js';

/**
 * Returns the list of wares a shop sells: [{id, name, price}].
 * @param {Object} shop - {keeper, wares: [item ids]}
 * @param {Object} items - map from item id to item data
 * @returns {{id: string, name: string, price: number}[]}
 */
export function wares(shop, items) {
  return shop.wares.map(function (id) {
    if (!items[id]) {
      throw new Error('unknown item: "' + id + '"');
    }
    var item = items[id];
    if (item.cost_gp == null) {
      throw new Error('not for sale: "' + id + '"');
    }
    return {id: id, name: item.name, price: item.cost_gp};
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
 * Buy one of id from a shop's wares.
 * @param {Object} state - game state with gold and bag
 * @param {string} id - item id to buy
 * @param {Object} items - map from item id to item data
 * @returns {{ok: boolean, why: string|null}}
 */
export function buy(state, id, items) {
  if (!items[id]) {
    throw new Error('unknown item: "' + id + '"');
  }
  const item = items[id];
  if (item.cost_gp == null) {
    throw new Error('not for sale: "' + id + '"');
  }
  const price = item.cost_gp;
  if (state.gold < price) {
    return {ok: false, why: 'gold'};
  }
  addGold(state, -price);
  add(state, id, 1);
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
