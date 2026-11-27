// pages/menu.js — the Start menu (step 644 part 1 of 3).
// Named exports only. Draws only through the engine object.

import { group, panel, label, list } from './parts.js';
import { journal } from '../core/story.js';
import { rows } from '../core/textfit.js';
import { writeSave } from '../core/store.js';

/**
 * openMenu(engine) — the Start menu (mode name 'page:menu').
 */
export async function openMenu(engine) {
  const layouts = engine.content.layouts;
  const texts = engine.content.texts;
  const menu = layouts.menu;

  // Validate entries before doing anything.
  for (const entry of menu.entries) {
    if (!texts.menu || !texts.menu[entry]) {
      throw new Error(`menu entry "${entry}" has no texts.menu word`);
    }
    const openName = 'open' + entry.charAt(0).toUpperCase() + entry.slice(1);
    if (typeof engine.pages[openName] !== 'function') {
      throw new Error(`menu entry "${entry}" has no engine.pages.${openName}`);
    }
  }

  return new Promise((resolve) => {
    // Mutable references for redraw. `busy` while a page the menu opened is open: keys that still reach the menu do nothing (card 644);
    // without it a second A opened a second page and a B popped the menu from under the page ("not the top mode").
    let currentGroup, currentList, currentHelpLabel;
    let busy = false;

    // Draw the menu into currentGroup.
    function drawMenu(restoreIdx) {
      if (currentGroup) currentGroup.destroy();

      const g = group();
      g.add(panel(engine, menu.panel, { style: layouts.parts.card }));
      const names = menu.entries.map((e) => texts.menu[e]);
      const l = g.add(list(engine, menu.list, names, { gap: menu.gap }));
      g.add(panel(engine, menu.help.panel, { style: layouts.parts.card }));

      // Set the cursor index on the new list.
      const idx = restoreIdx !== undefined ? restoreIdx : 0;
      for (let i = 0; i < idx; i++) {
        l.move(1);
      }

      // Set the help text for the entry under the cursor.
      const entry = menu.entries[l.index()];
      const h = g.add(label(engine, menu.help.at, texts.menu_help[entry] || '', { ink: layouts.parts.ink }));

      currentGroup = g;
      currentList = l;
      currentHelpLabel = h;
    }

    // Build the mode object.
    const mode = {
      name: 'page:menu',
      async press(action) {
        if (busy) return;
        switch (action) {
          case 'up':
            currentList.move(-1);
            currentHelpLabel.set(texts.menu_help[menu.entries[currentList.index()]] || '');
            break;
          case 'down':
            currentList.move(1);
            currentHelpLabel.set(texts.menu_help[menu.entries[currentList.index()]] || '');
            break;
          case 'a': {
            // Destroy everything the menu drew.
            currentGroup.destroy();
            // Await the page (its own mode is on top, so menu gets no keys).
            const entry = menu.entries[currentList.index()];
            const openName = 'open' + entry.charAt(0).toUpperCase() + entry.slice(1);
            busy = true;
            try {
              await engine.pages[openName](engine);
            } finally {
              // Redraw the menu with the cursor on the same entry, even when the page failed (else the menu was left blank).
              busy = false;
              drawMenu(currentList.index());
            }
            break;
          }
          case 'b':
          case 'start':
            // Close the menu.
            currentGroup.destroy();
            engine.input.pop(mode);
            if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
              engine.hud.show(true);
            }
            resolve(undefined);
            break;
        }
      },
    };

    // Push the mode and hide the HUD.
    engine.input.push(mode);
    if (engine.hud) {
      engine.hud.show(false);
    }

    // Initial draw.
    drawMenu();
  });
}

/**
 * openJournal(engine) — the Journal page (mode name 'page:journal').
 */
export async function openJournal(engine) {
  const layouts = engine.content.layouts;
  const texts = engine.content.texts;
  const journalLayout = layouts.journal;
  const SCREEN = engine.config.SCREEN;

  // Build the full line list.
  const j = journal(engine.content.pack, engine.state);
  const lines = [];

  // Title in soft ink.
  lines.push({ text: texts.journal.title, ink: layouts.parts.soft, indent: false });

  if (j.now === null && j.quests.length === 0) {
    // Nothing to show.
    lines.push({ text: texts.journal.none, ink: layouts.parts.ink, indent: false });
  } else {
    // Rows of j.now.
    if (j.now) {
      const nowRows = rows(j.now, journalLayout.cols, journalLayout.cols, 0);
      for (const r of nowRows) {
        lines.push({ text: r.text, ink: layouts.parts.ink, indent: r.indent });
      }
    }
    // Each quest.
    for (const q of j.quests) {
      lines.push({ text: '', ink: layouts.parts.ink, indent: false });
      lines.push({ text: q.name, ink: layouts.parts.soft, indent: false });
      // Text rows.
      if (q.text) {
        const textRows = rows(q.text, journalLayout.cols, journalLayout.cols, 0);
        for (const r of textRows) {
          lines.push({ text: r.text, ink: layouts.parts.ink, indent: r.indent });
        }
      }
      // Notes, cut into rows like the rest (card 645): a note longer than a row ran off the panel.
      for (const note of q.notes) {
        for (const r of rows(note, journalLayout.cols, journalLayout.cols, 0)) {
          lines.push({ text: r.text, ink: layouts.parts.ink, indent: r.indent });
        }
      }
    }
  }

  // Mutable references.
  let currentGroup = null;
  let currentLabels = [];
  let top = 0;

  function drawVisible() {
    if (currentGroup) currentGroup.destroy();
    const g = group();
    // Back rect.
    g.add(engine.draw.rect('page', 0, 0, SCREEN.W, SCREEN.H, parseInt(journalLayout.back.slice(1), 16), 1));
    // Panel.
    g.add(panel(engine, journalLayout.panel, { style: layouts.parts.card }));

    currentLabels = [];
    const x = journalLayout.x;
    const y = journalLayout.y;
    const rowH = journalLayout.row;

    for (let i = 0; i < journalLayout.visible && top + i < lines.length; i++) {
      const line = lines[top + i];
      const lx = x + (line.indent ? journalLayout.indent : 0);
      const ly = y + i * rowH;
      const lbl = g.add(label(engine, [lx, ly], line.text, { ink: line.ink }));
      currentLabels.push(lbl);
    }

    currentGroup = g;
  }

  drawVisible();

  const mode = {
    name: 'page:journal',
    press(action) {
      if (action === 'down') {
        const maxTop = Math.max(0, lines.length - journalLayout.visible);
        if (top < maxTop) {
          top++;
          drawVisible();
        }
      } else if (action === 'up') {
        if (top > 0) {
          top--;
          drawVisible();
        }
      } else if (action === 'a' || action === 'b') {
        currentGroup.destroy();
        engine.input.pop(mode);
        if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
          engine.hud.show(true);
        }
        resolve(undefined);
      }
    },
  };

  let resolve;
  const promise = new Promise((r) => { resolve = r; });

  engine.input.push(mode);
  if (engine.hud) {
    engine.hud.show(false);
  }

  return promise;
}

/**
 * openSave(engine, args) — the Save page (mode name 'page:save').
 */
export async function openSave(engine, args) {
  const texts = engine.content.texts;

  // 1. Put the dice's seed into the state.
  engine.state.rng = engine.rng.seed();

  // 2. Write the save.
  const when = args && args.when ? args.when : new Date().toISOString();
  const ok = writeSave(engine.state, engine.storage, when);

  // 3. Push the mode and hide the HUD.
  const mode = {
    name: 'page:save',
    press() { /* ignore all keys — the talk box has them */ },
  };
  engine.input.push(mode);
  if (engine.hud) {
    engine.hud.show(false);
  }

  // 4. Tell the result via the conversation box.
  await engine.talk.say([{ text: ok ? texts.saved : texts.save.failed }], null, null);

  // 5. Close: pop the mode, show HUD if walk is back on top.
  engine.input.pop(mode);
  if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
    engine.hud.show(true);
  }

  return ok;
}
