import { group, panel, label, list } from './parts.js';
import { wares, buy, sell, sellPrice } from '../core/shop-rules.js';
import { rows as bagRows } from '../core/bag.js';
import { openItemCard } from './itemcard.js';

/** Substitute {key} placeholders in a template string. */
function tpl(s, v) {
  return s.replace(/\{(\w+)\}/g, (_, k) => v[k] !== undefined ? String(v[k]) : '');
}

/** Return the display name for a ware: "Name (xN)" when it's a pack. */
function wareName(w) {
  return w.pack > 1 ? w.name + ' (x' + w.pack + ')' : w.name;
}

/** Build one priced row: name padded to cols - price.length, then price. */
function pricedRow(name, price, cols) {
  const priceStr = String(price);
  const pad = cols - priceStr.length;
  if (name.length > pad) {
    return name.slice(0, pad - 1) + ' ' + priceStr;
  }
  return name.padEnd(pad) + priceStr;
}

/**
 * openShop(engine, {shop}) — open the shop page.
 */
export async function openShop(engine, { shop }) {
  const shopData = engine.content.shops[shop];
  if (!shopData) {
    throw new Error('unknown shop: "' + shop + '"');
  }

  const L = engine.content.layouts.shop;
  const T = engine.content.texts.shop;
  const I = engine.content.texts.items;
  const items = engine.content.items;
  const rules = engine.content.srd.rules;
  const wareList = wares(shopData, items);

  let _resolve;
  const closed = new Promise((r) => { _resolve = r; });

  const mode = { name: 'page:shop', press() {} };

  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  const g = group();

  // Cream panel
  g.add(panel(engine, L.panel, { style: engine.content.layouts.parts.card }));

  // Title (starts as "Buy")
  const titleLabel = g.add(label(engine, L.title, T.buy, { ink: engine.content.layouts.parts.title_ink }));

  // Gold (right-aligned)
  const goldLabel = g.add(label(engine, [L.gold.right, L.gold.y],
    tpl(T.gold, { gold: Math.floor(engine.state.gold) }), { right: true }));

  // List of wares
  const theList = g.add(list(engine, L.list,
    wareList.map((w) => pricedRow(wareName(w), w.price, L.cols))));

  // Info box
  g.add(panel(engine, L.box, { style: engine.content.layouts.parts.card }));

  // Three lines in the info box
  const lines = L.lines.map((at) => g.add(label(engine, at, '')));

  // Empty-list label at the list corner
  const emptyLabel = g.add(label(engine, [L.list[0], L.list[1]], ''));

  // Sell list state
  let sellList = false;

  function updateGold() {
    goldLabel.set(tpl(T.gold, { gold: Math.floor(engine.state.gold) }));
  }

  /** Sell price helper: sellPrice(item) — item is from items[id]. */
  function sellPriceFor(id) {
    return sellPrice(items[id]);
  }

  /** Build Sell list rows from bag items (not worn), sorted by name. */
  function buildSellRows() {
    const allRows = bagRows(engine.state, items);
    const bagOnly = allRows.filter((r) => !r.worn);
    return bagOnly.map((r) => pricedRow(r.name + (r.count > 1 ? ' x' + r.count : ''), sellPrice(items[r.id]), L.cols));
  }



  function switchToSell() {
    sellList = true;
    dropQuestion();
    titleLabel.set(T.sell);
    const rows = buildSellRows();
    theList.setRows(rows);
    theList.move(-theList.index());
    lines[0].set('');
    lines[1].set('');
    emptyLabel.set(rows.length === 0 ? I.empty : '');
  }

  function dropQuestion() {
    lines[0].set('');
  }

  function switchToBuy() {
    sellList = false;
    dropQuestion();
    titleLabel.set(T.buy);
    const rows = wareList.map((w) => pricedRow(wareName(w), w.price, L.cols));
    theList.setRows(rows);
    theList.move(-theList.index());
    lines[0].set('');
    lines[1].set('');
    emptyLabel.set('');
  }

  // Third line always shows keys
  lines[2].set(T.keys);

  // The card over the list: the page is busy (keys that reach it do nothing) while it is open, and a card that cannot open
  // (a bad price) counts as B instead of an unhandled rejection from a key press.
  let busy = false;
  async function openCard(args) {
    busy = true;
    try { return await openItemCard(engine, args); } catch (e) { return false; } finally { busy = false; }
  }

  async function press(action) {
    if (busy) return;
    if (action === 'up' || action === 'down') {
      theList.move(action === 'down' ? 1 : -1);
      dropQuestion();
      return;
    }
    if (action === 'a') {
      if (sellList) {
        // Sell: open item card
        const idx = theList.index();
        const allRows = bagRows(engine.state, items);
        const bagOnly = allRows.filter((r) => !r.worn);
        if (idx < bagOnly.length) {
          const r = bagOnly[idx];
          const ok = await openCard({ id: r.id, ctx: 'sell', price: sellPriceFor(r.id) });
          if (ok) {
            const result = sell(engine.state, r.id, items);
            if (result.ok) {
              lines[0].set(tpl(T.sold, { name: r.name, gold: result.gold }));
            } else {
              lines[0].set(T.cant_sell);
            }
            updateGold();
            // Rebuild rows (cursor stays inside new rows via setRows)
            const newRows = buildSellRows();
            theList.setRows(newRows);
            emptyLabel.set(newRows.length === 0 ? I.empty : '');
          }
        }
      } else {
        // Buy: open item card
        const idx = theList.index();
        if (!wareList[idx]) return;  // a shop with no wares: nothing to ask about
        const w = wareList[idx];
        const ok = await openCard({ id: w.id, ctx: 'buy', price: w.price, pack: w.pack });
        if (ok) {
          const result = buy(engine.state, w.id, items, w.pack);
          if (result.ok) {
            lines[0].set(tpl(T.bought, { name: wareName(w) }));
          } else {
            lines[0].set(T.poor);
          }
          updateGold();
        }
      }
      return;
    }
    if (action === 'right' && !sellList) {
      switchToSell();
      return;
    }
    if (action === 'left' && sellList) {
      switchToBuy();
      return;
    }
    if (action === 'b') {
      g.destroy();
      engine.input.pop(mode);
      if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
        engine.hud.show(true);
      }
      _resolve();
    }
  }

  mode.press = press;

  return closed;
}
