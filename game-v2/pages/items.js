import { group, panel, label, list, icon } from './parts.js';
import { rows as bagRows, wear, takeOff, remove as bagRemove } from '../core/bag.js';
import { rows as textfitRows } from '../core/textfit.js';
import { openItemCard } from './itemcard.js';
import { facts } from '../core/itemfacts.js';
import { healHero, outfit, derive } from '../core/hero.js';

/**
 * Can this item be worn? (has a slot, or kind is weapon/armor/shield)
 */
function canWear(item) {
  return item.slot || ['weapon', 'armor', 'shield'].includes(item.kind);
}

/**
 * Open the Items page (step 775).
 * Shows a simple list: each item with its small picture, E for worn, xN for counts.
 * The box says "A: look  B: back". A opens the item card (step 776).
 */
export async function openItems(engine) {
  return openPage(engine, 'page:items', engine.content.texts.menu.items, false);
}

/**
 * Open the Gear page (step 775).
 * Same as Items but only shows worn gear and bag items that can be worn.
 */
export async function openGear(engine) {
  return openPage(engine, 'page:gear', engine.content.texts.menu.gear, true);
}

/**
 * Inner page builder shared by openItems and openGear.
 */
function openPage(engine, modeName, title, onlyGear) {
  const L = engine.content.layouts.items;
  const T = engine.content.texts.items;
  const parts = engine.content.layouts.parts;
  const items = engine.content.items;
  const state = engine.state;
  const cast = engine.content.cast;

  // Push mode
  const mode = { name: modeName, press(action) { /* handled below */ } };
  engine.input.push(mode);

  if (engine.hud) engine.hud.show(false);

  // One group for everything
  const g = group();

  // Panel
  g.add(panel(engine, L.panel, { style: parts.card }));

  // Title
  g.add(label(engine, L.title, title, { ink: engine.content.layouts.parts.title_ink }));

  // Picture group (inside the page group)
  let picGroup = group();
  g.add(picGroup);

  // List
  let visibleRows = []; // {id, name, count, worn, kind, text}
  let top = 0; // track scroll position ourselves
  // a row fills the list's width ("E" and "x2" end at its right edge), so the scroll markers go in their own column between the
  // list and the panel's edge (they were drawn over the last row's "x2")
  const theList = list(engine, L.list, [], { gap: L.gap, moreRight: L.panel[0] + L.panel[2] - 4 });
  g.add(theList);

  // Box
  g.add(panel(engine, L.box, { style: parts.card }));

  // Three lines
  const lines = L.lines.map(at => g.add(label(engine, at, '')));

  // Empty bag label
  const emptyLabel = g.add(label(engine, [L.list[0], L.list[1]], ''));

  // Build the entries (worn first, then bag)
  function buildEntries() {
    const bagRowsList = bagRows(state, items);
    const entries = [];
    for (const r of bagRowsList) {
      // Gear: what is worn, and the bag's things that can be worn. A bag row carries no `slot`, so ask the item itself (a ring,
      // kind 'magic' with slot 'ring', was left off the Gear page, and a worn ring vanished from it).
      if (onlyGear && !r.worn && !canWear(items[r.id])) continue;
      const mark = r.worn ? T.worn_mark : (r.count > 1 ? T.count_mark.replace('{n}', r.count) : '');
      const maxLen = L.row_cols - 3 - mark.length;
      const displayName = r.name.length > maxLen ? r.name.slice(0, maxLen) : r.name;
      const text = mark
        ? '  ' + displayName.padEnd(L.row_cols - 2 - mark.length) + mark
        : '  ' + r.name;
      entries.push({ id: r.id, name: r.name, count: r.count, worn: r.worn, kind: r.kind, text });
    }
    return entries;
  }

  // Determine icon key for a row
  function iconKey(row) {
    const it = items[row.id];
    if (!it) return null;
    if (it.icon) return it.icon;
    return L.icons[row.kind] || null;
  }

  // Adjust top to keep cursor visible
  function adjustTop() {
    const visible = Math.floor(L.list[3] / L.gap);
    if (visibleRows.length <= visible) { top = 0; return; }
    const idx = theList.index();
    if (idx < top) top = idx;
    if (idx > top + visible - 1) top = idx - visible + 1;
    const maxTop = visibleRows.length - visible;
    if (top > maxTop) top = maxTop;
    if (top < 0) top = 0;
  }

  // Busy flag: true while the card is open; keys reaching the page do nothing
  let busy = false;

  // Redraw pictures for currently visible rows
  let drawingId = 0; // counter to discard stale async icons

  function redrawPictures() {
    // Destroy old pictures, create a new group
    picGroup.destroy();
    const newGroup = group();
    g.add(newGroup);
    picGroup = newGroup;

    const visible = Math.floor(L.list[3] / L.gap);
    drawingId++;
    const myId = drawingId;

    for (let i = 0; i < visible; i++) {
      const rowIdx = top + i;
      if (rowIdx >= visibleRows.length) break;
      const row = visibleRows[rowIdx];
      const ik = iconKey(row);
      if (ik) {
        const x = L.list[0] + L.icon_dx;
        const y = L.list[1] + i * L.gap + L.icon_dy;
        const p = icon(engine, [x, y], ik);
        p.then(handle => {
          // stale, or arriving while the card is open (it would be drawn over the card): the card's close draws them again
          if (myId !== drawingId || busy) {
            handle.destroy();
          } else {
            newGroup.add(handle);
          }
        }).catch(() => {});
      }
    }
  }

  // Update the list and pictures
  function updateList() {
    visibleRows = buildEntries();
    theList.setRows(visibleRows.map(r => r.text));
    adjustTop();
    emptyLabel.set(visibleRows.length === 0 ? T.empty : '');
    redrawPictures();
  }

  updateList();

  // Write the box text (keys line)
  function writeBox() {
    lines[0].set(T.look);
    // Keepsake count: only on the Items page (not Gear), when the bag holds any keepsakes
    if (!onlyGear) {
      const all = Object.values(items).filter((it) => it.kind === 'keepsake').length;
      let n = 0;
      for (const id of Object.keys(state.bag)) {
        if (items[id] && items[id].kind === 'keepsake') n++;
      }
      if (n > 0) {
        lines[1].set(T.keepsakes.replace('{n}', n).replace('{all}', all));
      } else {
        lines[1].set('');
      }
    } else {
      lines[1].set('');
    }
    lines[2].set('');
  }

  writeBox();


  // Press handler
  function press(action) {
    if (busy) return; // page is busy while the card is open

    if (action === 'up' || action === 'down') {
      const dir = action === 'down' ? 1 : -1;
      theList.move(dir);
      adjustTop();
      redrawPictures();
      writeBox(); // reset box to keys
      return;
    }

    if (action === 'a') {
      const idx = theList.index();
      if (idx < 0 || idx >= visibleRows.length) return;
      const row = visibleRows[idx];
      busy = true;

      // Open the item card; when it resolves, perform the action if A was pressed
      openItemCard(engine, { id: row.id, ctx: 'bag' }).then((ok) => {
        busy = false;
        redrawPictures(); // the ones that arrived while the card was open were dropped
        if (!ok) return; // B was pressed on the card, nothing changed

        // ok is true — perform the action based on act
        const item = items[row.id];
        const f = facts(row.id, engine.state, engine.content);
        const act = f.act;

        if (act === 'drink') {
          // Set HP to max if null (full HP)
          const d = derive(state.hero, items, engine.content.srd.rules);
          const maxHp = d.maxHp;
          if (state.hero.hp === null) state.hero.hp = maxHp;
          // Roll the heal and heal the hero
          const healed = engine.rng.roll(item.effect.heal);
          healHero(state.hero, healed, maxHp);
          // Remove one from bag
          bagRemove(state, row.id, 1);
          // Update rows and show drank message
          updateList();
          lines[0].set(T.drank.replace('{hp}', state.hero.hp).replace('{max}', maxHp));
          lines[1].set('');
          lines[2].set('');
        } else if (act === 'read') {
          // Show the note text on the box lines
          const noteRows = textfitRows(item.read, L.cols, L.cols, 0);
          lines[0].set(noteRows[0]?.text || '');
          lines[1].set(noteRows[1]?.text || '');
          lines[2].set(noteRows[2]?.text || '');
        } else if (act === 'wield' || act === 'wear') {
          // Wear the item
          wear(state, row.id, item);
          // Fire the wear trigger
          engine.triggers.fire('wear', { item: row.id });
          // Update outfit
          engine.actors.setOutfit(outfit(state.hero, items, cast));
          // Update rows and box
          updateList();
          writeBox();
        } else if (act === 'off') {
          // Take off the item, from the slot it is worn in
          const slot = Object.keys(state.hero.worn).find((k) => state.hero.worn[k] === row.id);
          takeOff(state, slot);
          // Update outfit
          engine.actors.setOutfit(outfit(state.hero, items, cast));
          // Update rows and box
          updateList();
          writeBox();
        }
      }, () => { busy = false; }); // a card that cannot open (an unknown item) must not leave the page deaf to B
      return;
    }
  }

  // Close the page
  function close() {
    g.destroy();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
      engine.hud.show(true);
    }
  }

  // Wrap press with 'b' close and return promise
  return new Promise((resolve) => {
    mode.press = function(action) {
      if (action === 'b') {
        if (busy) return; // don't close while card is open
        close();
        resolve();
        return;
      }
      press(action);
    };
  });
}
