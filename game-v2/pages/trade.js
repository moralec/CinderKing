// pages/trade.js — buying and selling (step 886) on the one item screen (pages/itemscreen.js). Two openers, one per talk reply
// (the author, 29 Nov: "for the buy and sell we can have different entries in the conversation to buy or sell"):
//   openBuy(engine, {shop}):  the shop's wares (data/shops.json), titled with the shop's name; A buys, asking first in the strip.
//   openSell(engine, {shop}): My bag, the things he carries, is not wearing and the shop will take; A sells, asking first.
// Prices and the bag change only through core/shop-rules.js (wares, buy, sell, sellPrice), as on pages/shop.js. Words: texts.trade.
// Named exports only. Draws only through the engine object (through openItemScreen). Pure engine code.
import { openItemScreen } from './itemscreen.js';
import { wares, buy, sell, sellPrice } from '../core/shop-rules.js';
import { rows as bagRows } from '../core/bag.js';
import { facts } from '../core/itemfacts.js';
import { derive } from '../core/hero.js';

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? String(v[k]) : ''));

// "Dagger" and "2 gp" on one line of `cols` characters, the price at the right
function priced(name, price, cols) {
  const room = cols - price.length - 1;
  const n = name.length > room ? name.slice(0, room) : name;
  return n + ' '.repeat(cols - n.length - price.length) + price;
}

function shopOf(engine, shop) {
  const s = engine.content.shops[shop];
  if (!s) throw new Error('unknown shop: "' + shop + '"');
  return s;
}

/** What wearing `id` would change, as one line ("Dmg 1d4+3, was 1d8+3." / "AC 14, was 13."), or null when it is not worn. */
export function compareLine(engine, id, T) {
  const items = engine.content.items, item = items[id], hero = engine.state.hero, rules = engine.content.srd.rules;
  const slot = item.slot || (['weapon', 'armor', 'shield'].includes(item.kind) ? item.kind : null);
  if (!slot) return null;
  const before = derive(hero, items, rules);
  const after = derive({ ...hero, worn: { ...hero.worn, [slot]: id } }, items, rules);
  if (slot === 'weapon') return fill(T.dmg, { now: after.damage, was: before.damage });
  return fill(T.ac, { now: after.ac, was: before.ac });
}

/** The words a shop's keeper goes by ("Mabel"): the cast's short name, else the name. */
function keeperName(engine, shop) {
  const p = engine.content.cast.people[shop.keeper];
  return p ? (p.short || p.name) : '';
}

/** openBuy(engine, {shop}) — the shop's wares; resolves when it closes. */
export async function openBuy(engine, { shop }) {
  const S = engine.state, C = engine.content, T = C.texts.trade, cols = C.layouts.itemscreen.ask_cols;
  const sh = shopOf(engine, shop);
  const list = wares(sh, C.items);
  let said = null;
  const name = (w) => (w.pack > 1 ? fill(T.pack, { name: w.name, n: w.pack }) : w.name);
  return openItemScreen(engine, {
    mode: 'page:buy',
    title: (T.titles && T.titles[shop]) || T.buy_title,
    back: T.leave,
    things: () => list.map((w) => ({ id: w.id, icon: facts(w.id, S, C).icon, count: w.pack, ware: w })),
    side: () => [fill(T.gold, { gold: Math.floor(S.gold) })],
    strip: (t) => {
      const w = t.ware;
      const second = said && said.id === w.id ? said.text : (compareLine(engine, w.id, T) || facts(w.id, S, C).facts[0] || '');
      return [priced(name(w), fill(T.price, { price: w.price }), cols), second];
    },
    action: (t) => {
      const w = t.ware;
      if (S.gold < w.price) return { verb: T.buy, run() { said = { id: w.id, text: T.poor }; } };
      return { verb: T.buy, ask: fill(T.ask_buy, { name: name(w), price: w.price }), run() {
        const r = buy(S, w.id, C.items, w.pack);
        said = { id: w.id, text: r.ok ? fill(T.bought, { name: name(w) }) : T.poor };
      } };
    },
  });
}

/** The things he can sell: carried, not worn, worth something to a shop (sellPrice > 0: not quest things or keepsakes). */
export function sellable(state, content) {
  return bagRows(state, content.items).filter((r) => !r.worn && sellPrice(content.items[r.id]) > 0);
}

/** openSell(engine, {shop}) — My bag, to sell from; resolves when it closes. */
export async function openSell(engine, { shop }) {
  const S = engine.state, C = engine.content, T = C.texts.trade, cols = C.layouts.itemscreen.ask_cols;
  const sh = shopOf(engine, shop);
  const keeper = keeperName(engine, sh);
  let said = null;
  return openItemScreen(engine, {
    mode: 'page:sell',
    title: T.sell_title,
    back: T.leave,
    things: () => sellable(S, C).map((r) => ({ id: r.id, icon: facts(r.id, S, C).icon, count: r.count })),
    side: () => [fill(T.gold, { gold: Math.floor(S.gold) })],
    strip: (t) => {
      const it = C.items[t.id];
      const nm = t.count > 1 ? fill(T.many, { name: it.name, n: t.count }) : it.name;
      const second = said && said.id === t.id ? said.text : fill(T.pays, { keeper, price: sellPrice(it) });
      return [nm, second];
    },
    action: (t) => {
      const it = C.items[t.id];
      return { verb: T.sell, ask: fill(T.ask_sell, { name: it.name, keeper, price: sellPrice(it) }), run() {
        const r = sell(S, t.id, C.items);
        said = { id: t.id, text: r.ok ? fill(T.sold, { name: it.name, gold: r.gold }) : T.cant_sell };
        if (!S.bag[t.id]) said = null;
      } };
    },
  });
}
