import { group, panel, label, list } from './parts.js';
import { rows, remove, wear, takeOff } from '../core/bag.js';
import { derive, whatIf, healHero, outfit } from '../core/hero.js';
import { rows as textRows } from '../core/textfit.js';

/**
 * Can this item be worn? (has a slot, or kind is weapon/armor/shield)
 */
function canWear(item) {
  return item.slot || ['weapon', 'armor', 'shield'].includes(item.kind);
}

// The slot a thing is worn in (the same rule as bag.wear and hero.whatIf), or null.
function slotOf(item) {
  return item.slot || (['weapon', 'armor', 'shield'].includes(item.kind) ? item.kind : null);
}

// A potion is drunk only when it heals by dice. The Moonpetal Draught is a quest thing of kind 'potion' with no effect: A on it threw
// "Cannot read properties of undefined (reading 'heal')", and a potion that did something else would have been used up for nothing.
function drinkable(item) {
  return item.kind === 'potion' && !!item.effect && typeof item.effect.heal === 'string';
}

/**
 * Build entries for the list: headings + rows, worn first then bag.
 * If `onlyGear` is true, only include items that can be worn.
 */
function buildEntries(state, items, T, onlyGear) {
  const bagRows = rows(state, items);
  const entries = [];          // {type, text, id, worn, kind}
  const isHeading = [];        // boolean per entry index

  const worn = bagRows.filter(r => r.worn);
  if (worn.length > 0) {
    entries.push({ type: 'heading', text: T.worn });
    isHeading.push(true);
    for (const r of worn) {
      entries.push({ type: 'row', text: r.name, id: r.id, worn: true, kind: r.kind });
      isHeading.push(false);
    }
  }

  // On the Gear page only what can be worn; the heading only when a row follows it. A Bag heading with no rows under it left the
  // cursor nothing to rest on, and the opening loop below went round for ever (Gear with only a potion in the bag froze the game).
  const bag = bagRows.filter(r => !r.worn && !(onlyGear && !canWear(items[r.id])));
  if (bag.length > 0) {
    entries.push({ type: 'heading', text: T.bag });
    isHeading.push(true);
    for (const r of bag) {
      const text = r.count > 1 ? `${r.name} x${r.count}` : r.name;
      entries.push({ type: 'row', text, id: r.id, worn: false, kind: r.kind });
      isHeading.push(false);
    }
  }
  return { entries, isHeading };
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
  const hero = state.hero;
  const rules = engine.content.srd.rules;

  const { entries, isHeading } = buildEntries(state, items, T, onlyGear);
  const entryTexts = entries.map(e => e.text);

  // Push mode
  const mode = { name: modeName, press(action) { /* handled below */ } };
  engine.input.push(mode);

  if (engine.hud) engine.hud.show(false);

  // Create one group for everything
  const g = group();

  // Panel
  g.add(panel(engine, L.panel, { style: parts.card }));

  // Title
  g.add(label(engine, L.title, title));

  // List (drawn inside its own group so we can reference it)
  const listGroup = group();
  const theList = listGroup.add(list(engine, L.list, entryTexts));
  g.add(listGroup);

  // Box
  g.add(panel(engine, L.box, { style: parts.card }));

  // Three lines (empty at first)
  const lines = L.lines.map(at => g.add(label(engine, at, '')));

  // Empty bag: write "Nothing here." at list corner
  // (always there, '' while there are rows: drinking the last potion empties the page, card 653)
  const emptyLabel = g.add(label(engine, [L.list[0], L.list[1]], entries.length === 0 ? T.empty : ''));

  // Move cursor to first row (skip any leading heading)
  if (entries.length > 0) {
    skipHeadings(1);
    updateLine();
  }

  // Helper: update lines 0 and 1 based on item under cursor
  function updateLine() {
    if (entries.length === 0) return;
    const idx = theList.index();
    if (idx >= entries.length || isHeading[idx]) {
      lines[0].set('');
      lines[1].set('');
      return;
    }
    const entry = entries[idx];
    // First line: what action A will take
    const it = items[entry.id];
    if (entry.worn) {
      lines[0].set(T.do.off);
    } else if (!onlyGear && drinkable(it)) {
      lines[0].set(T.do.potion);
    } else if (!onlyGear && it.read !== undefined) {
      lines[0].set(T.do.note);
    } else if (slotOf(it)) {
      // A ring, cloak or other slot with no word of its own says the armour's word ("A: wear"), not "undefined".
      lines[0].set(T.do[slotOf(it)] ?? T.do.armor);
    } else {
      lines[0].set(T.do.none);
    }
    // Second line: what wearing gear would change
    if (entry.worn) {
      lines[1].set('');
    } else {
      const slot = slotOf(items[entry.id]);
      if (slot) {
        const d = derive(hero, items, rules);
        const w = whatIf(hero, entry.id, items, rules);
        const what = slot === 'weapon' ? T.atk : T.ac;
        const now = slot === 'weapon' ? d.attack : d.ac;
        const dif = slot === 'weapon' ? w.attack : w.ac;
        if (dif === 0) {
          lines[1].set(T.same);
        } else {
          lines[1].set(T.compare.replace('{what}', what).replace('{now}', now).replace('{then}', now + dif));
        }
      } else {
        lines[1].set('');
      }
    }
  }

  // Helper: rebuild entries list and update the list widget
  function rebuild() {
    const { entries: newEntries, isHeading: newIsHeading } = buildEntries(state, items, T, onlyGear);
    entries.length = 0;
    isHeading.length = 0;
    entries.push(...newEntries);
    isHeading.push(...newIsHeading);
    theList.setRows(entries.map(e => e.text));
    // The rows move (a worn thing goes to the top): the cursor never rests on a heading (card 654), going down, or up from the end.
    skipHeadings(theList.index() === entries.length - 1 ? -1 : 1);
    emptyLabel.set(entries.length === 0 ? T.empty : '');
  }

  // Helper: skip past headings in the given direction
  function skipHeadings(dir) {
    let attempts = entries.length;
    while (attempts > 0 && isHeading[theList.index()]) {
      theList.move(dir);
      attempts--;
    }
  }

  // Press handler (before wrapping with 'b' close)
  function press(action) {
    if (action === 'up' || action === 'down') {
      const dir = action === 'down' ? 1 : -1;
      theList.move(dir);
      skipHeadings(dir);
      updateLine();
      return;
    }
    if (entries.length === 0) return;
    if (action === 'a') {
      const idx = theList.index();
      if (idx >= entries.length || isHeading[idx]) return;
      const entry = entries[idx];

      if (!onlyGear && drinkable(items[entry.id])) {
        const item = items[entry.id];
        const d = derive(hero, items, rules);
        if (hero.hp === null) hero.hp = d.maxHp;
        const roll = engine.rng.roll(item.effect.heal);
        healHero(hero, roll, d.maxHp);
        remove(state, entry.id, 1);
        rebuild();
        lines[0].set(T.drank.replace('{hp}', hero.hp).replace('{max}', d.maxHp));
        lines[1].set('');
        lines[2].set('');
      } else if (!onlyGear && items[entry.id] && items[entry.id].read !== undefined) {
        const readText = items[entry.id].read;
        const noteRows = textRows(readText, L.cols, L.cols, 0);
        lines[0].set(noteRows[0] ? noteRows[0].text : '');
        lines[1].set(noteRows[1] ? noteRows[1].text : '');
        lines[2].set(noteRows[2] ? noteRows[2].text : '');
      } else if (entry.worn) {
        // Take off worn gear, from the slot it is actually worn in.
        const slot = Object.keys(hero.worn).find((k) => hero.worn[k] === entry.id);
        takeOff(state, slot);
        rebuild();
        lines[2].set('');
        updateLine();                  // card 655: "the entries and lines again" (they were left empty)
        engine.actors.setOutfit(outfit(hero, items, engine.content.cast));
      } else {
        // Wear gear from the bag
        const item = items[entry.id];
        if (slotOf(item)) {
          wear(state, entry.id, item);
          engine.triggers.fire('wear', { item: entry.id });
          rebuild();
          lines[2].set('');
          updateLine();
          engine.actors.setOutfit(outfit(hero, items, engine.content.cast));
        }
      }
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
        close();
        resolve();
        return;
      }
      press(action);
    };
  });
}

/**
 * Open the Items page (step 653).
 * Shows worn items first, then bag items, with a heading for each section.
 * The first line shows what action A will take with the item under the cursor.
 */
export async function openItems(engine) {
  const M = engine.content.texts.menu;
  return openPage(engine, 'page:items', M.items, false);
}

/**
 * Open the Gear page (step 656).
 * Same as Items but only shows worn gear and bag items that can be worn.
 */
export async function openGear(engine) {
  const M = engine.content.texts.menu;
  return openPage(engine, 'page:gear', M.gear, true);
}
