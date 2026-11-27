import { group, panel, label, list } from './parts.js';
import { wares, buy, sell, sellPrice } from '../core/shop-rules.js';
import { rows as bagRows } from '../core/bag.js';
import { derive, whatIf } from '../core/hero.js';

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
  const titleLabel = g.add(label(engine, L.title, T.buy));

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

  // Question state: -1 means no question asked
  let askedIndex = -1;

  // Sell list state
  let sellList = false;

  function dropQuestion() {
    if (askedIndex >= 0) {
      lines[0].set('');
      askedIndex = -1;
    }
  }

  function updateGold() {
    goldLabel.set(tpl(T.gold, { gold: Math.floor(engine.state.gold) }));
  }

  /** Build Sell list rows from bag items (not worn), sorted by name. */
  function buildSellRows() {
    const allRows = bagRows(engine.state, items);
    const bagOnly = allRows.filter((r) => !r.worn);
    return bagOnly.map((r) => pricedRow(r.name + (r.count > 1 ? ' x' + r.count : ''), sellPrice(items[r.id]), L.cols));
  }

  /** Write the comparison line for a wearable item on the Buy list. */
  function writeComparison(idx) {
    if (sellList) {
      lines[1].set('');
      return;
    }
    const w = wareList[idx];
    if (!w) { lines[1].set(''); return; }
    const item = items[w.id];
    const slot = item.slot || (item.kind === 'weapon' || item.kind === 'armor' || item.kind === 'shield' ? item.kind : null);
    if (!slot) {
      lines[1].set('');
      return;
    }
    const d = derive(engine.state.hero, items, rules);
    const w2 = whatIf(engine.state.hero, w.id, items, rules);
    const isWeapon = item.kind === 'weapon';
    const diff = isWeapon ? w2.attack : w2.ac;
    const now = isWeapon ? d.attack : d.ac;
    const word = isWeapon ? I.atk : I.ac;
    if (diff === 0) {
      lines[1].set(I.same);
    } else {
      lines[1].set(tpl(I.compare, { what: word, now, then: now + diff }));
    }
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

  function switchToBuy() {
    sellList = false;
    dropQuestion();
    titleLabel.set(T.buy);
    const rows = wareList.map((w) => pricedRow(wareName(w), w.price, L.cols));
    theList.setRows(rows);
    theList.move(-theList.index());
    lines[0].set('');
    writeComparison(0);            // card 658: the second line is written again on switching lists (it was left empty)
    emptyLabel.set('');
  }

  // Third line always shows keys; the second, what the first ware changes, from the opening (card 658)
  lines[2].set(T.keys);
  writeComparison(0);

  function press(action) {
    if (action === 'up' || action === 'down') {
      theList.move(action === 'down' ? 1 : -1);
      dropQuestion();
      if (sellList) {
        lines[1].set('');
      } else {
        writeComparison(theList.index());
      }
      return;
    }
    if (action === 'a') {
      if (sellList) {
        // Sell at once
        const idx = theList.index();
        const allRows = bagRows(engine.state, items);
        const bagOnly = allRows.filter((r) => !r.worn);
        if (idx < bagOnly.length) {
          const r = bagOnly[idx];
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
      } else {
        const idx = theList.index();
        if (!wareList[idx]) return;  // a shop with no wares: nothing to ask about
        if (askedIndex === idx) {
          // Second A on same row: buy
          const w = wareList[idx];
          const result = buy(engine.state, w.id, items, w.pack);
          if (result.ok) {
            lines[0].set(tpl(T.bought, { name: wareName(w) }));
          } else {
            lines[0].set(T.poor);
          }
          updateGold();
          askedIndex = -1;
        } else {
          // First A (or different row): ask about current cursor
          dropQuestion();
          askedIndex = idx;
          const w = wareList[idx];
          lines[0].set(tpl(T.ask, { name: wareName(w), price: w.price }));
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
      if (askedIndex >= 0) {
        dropQuestion();
      } else {
        g.destroy();
        engine.input.pop(mode);
        if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
          engine.hud.show(true);
        }
        _resolve();
      }
    }
  }

  mode.press = press;

  return closed;
}
