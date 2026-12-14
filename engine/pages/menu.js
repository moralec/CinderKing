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
      if (idx) l.setIndex(idx);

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
 * openJournal(engine) — the Journal page (mode name 'page:journal'), part 1 of 2.
 */
export async function openJournal(engine) {
  const layouts = engine.content.layouts;
  const texts = engine.content.texts;
  const cast = engine.content.cast;
  const pack = engine.content.pack;
  const L = layouts.journal;
  const F = L.faces;
  const T = texts.journal;
  const j = journal(pack, engine.state);

  // Build pages: one per quest, sorted: main not-done first, then side not-done, then done.
  const pages = [];
  for (const q of j.quests) {
    const giver = pack.quests[q.id].giver;
    // Validate giver before anything is pushed or drawn.
    if (giver !== cast.hero.id && !cast.people[giver]) {
      throw new Error('journal: no face for "' + giver + '"');
    }
    pages.push({
      id: q.id,
      who: giver,
      heading: q.name,
      words: q.text,
      notes: q.notes,
      done: q.status === 'done',
      kind: pack.quests[q.id].kind,
    });
  }

  // Sort: not-done main first, not-done side next, done last (each group in original order).
  const notDone = pages.filter((p) => !p.done);
  const done = pages.filter((p) => p.done);
  const main = notDone.filter((p) => p.kind === 'main');
  const side = notDone.filter((p) => p.kind === 'side');
  const sorted = [...main, ...side, ...done];

  // Rowan's own page: when j.now is not null and no quest has text === j.now, put a page at the front.
  const ownPage = (j.now && !sorted.some((p) => p.words === j.now))
    ? { who: cast.hero.id, heading: T.now, words: j.now, notes: [], done: false, kind: 'main' }
    : null;
  if (ownPage) sorted.unshift(ownPage);

  // Where it opens: first quest page (not Rowan's own) that is not done; when there is none, on 0.
  let sel = sorted.findIndex((p) => !p.done && p.id !== undefined);
  if (sel < 0) sel = 0;

  // Scroll position for the chosen page's rows.
  let top = 0;
  let currentGroup = null;

  // Draw everything into one group.
  async function drawPage() {
    // the faces in the row, asked for together before anything is drawn (engine audit F11, 14 Dec: each was awaited in turn on
    // every redraw, a scrolled line too); a face that fails to load is left out
    const faces = new Map();
    if (sorted.length) {
      const first = Math.max(0, sel - F.max + 1);
      await Promise.all(sorted.slice(first, first + F.max).map((page) => {
        const who = page.who;
        const portrait = who === cast.hero.id ? cast.hero.portrait : cast.people[who].portrait;
        const key = 'portrait:' + who + ':calm';
        return engine.screen.loadImage(key, portrait + '-calm.png').then(() => faces.set(who, key), () => {});
      }));
    }
    if (currentGroup) currentGroup.destroy();
    const g = group();

    // Background.
    g.add(engine.draw.rect('page', 0, 0, engine.config.SCREEN.W, engine.config.SCREEN.H, parseInt(L.back.slice(1), 16), 1));
    // Panel.
    g.add(panel(engine, L.panel, { style: layouts.parts.card }));

    // Title and back key.
    g.add(label(engine, L.title, T.title, { ink: L.title_ink }));
    g.add(label(engine, [L.back_key.right, L.back_key.y], T.back, { ink: layouts.parts.soft, right: true }));

    if (sorted.length === 0) {
      g.add(label(engine, [L.x, L.y], T.none, { ink: layouts.parts.ink }));
      currentGroup = g;
      return;
    }

    // Faces row.
    const first = Math.max(0, sel - F.max + 1);
    for (let i = 0; i < F.max && first + i < sorted.length; i++) {
      const page = sorted[first + i];
      const idx = i;
      const x = F.x + idx * F.step;
      const y = F.y;

      // Frame for the selected page.
      if (first + i === sel) {
        g.add(engine.draw.box('page', x - F.pad, y - F.pad, F.size + 2 * F.pad, F.size + 2 * F.pad, {
          fill: parseInt(layouts.parts.card.fill.slice(1), 16),
          edge: parseInt(L.frame_ink.slice(1), 16),
          alpha: 1,
          radius: 0,
        }));
        g.add(engine.draw.box('page', x - F.pad + 1, y - F.pad + 1, F.size + 2 * F.pad - 2, F.size + 2 * F.pad - 2, {
          fill: parseInt(layouts.parts.card.fill.slice(1), 16),
          edge: parseInt(L.frame_ink.slice(1), 16),
          alpha: 1,
          radius: 0,
        }));
      }

      // Portrait (loaded above; a face that failed is left out: the page is pushed already and must still close with B).
      const key = faces.get(page.who);
      if (key) g.add(engine.draw.image('page', key, x, y, { scale: F.scale, alpha: page.done ? F.faded : 1 }));
    }

    // Rule.
    g.add(engine.draw.rect('page', L.rule[0], L.rule[1], L.rule[2], L.rule[3], parseInt(layouts.parts.ink.slice(1), 16), 1));

    // Heading of selected page.
    const selPage = sorted[sel];
    g.add(engine.draw.rect('page', L.heading.square[0], L.heading.square[1], L.heading.square[2], L.heading.square[3], parseInt(L.title_ink.slice(1), 16), 1));
    g.add(label(engine, L.heading.at, selPage.heading, { ink: L.title_ink }));

    // Page rows: combined list of entry text rows + all rows of each note.
    const entryRows = selPage.words !== null ? rows(selPage.words, L.cols, L.cols, 0) : [];
    const combinedRows = [...entryRows];
    for (const note of selPage.notes) {
      combinedRows.push(...rows(note, L.cols, L.cols, 0));
    }
    const totalRows = combinedRows.length;
    const maxTop = Math.max(0, totalRows - L.visible);
    if (top > maxTop) top = maxTop;
    for (let i = 0; i < L.visible; i++) {
      const ri = top + i;
      if (ri >= totalRows) break;
      const r = combinedRows[ri];
      g.add(label(engine, [L.x + (r.indent ? L.indent : 0), L.y + i * L.row], r.text, { ink: layouts.parts.ink }));
    }

    currentGroup = g;
  }

  // Keys are ignored while the page is being drawn (the faces load one by one): a second draw started meanwhile left the first
  // one's group on the screen for good, and B during the first draw threw (no group yet) or closed under a group still being drawn.
  let drawing = false;
  async function redraw() {
    drawing = true;
    try { await drawPage(); } finally { drawing = false; }
  }

  const mode = {
    name: 'page:journal',
    async press(action) {
      if (drawing) return;
      if (action === 'left' && sel > 0) {
        sel--;
        top = 0;
        await redraw();
      } else if (action === 'right' && sel < sorted.length - 1) {
        sel++;
        top = 0;
        await redraw();
      } else if (action === 'up' && top > 0) {
        top--;
        await redraw();
      } else if (action === 'down' && sorted[sel]) {
        // engine audit E3: on a journal with no page there is nothing to scroll (it read sorted[sel] of an empty list)
        const selPage = sorted[sel];
        const entryRows = selPage.words !== null ? rows(selPage.words, L.cols, L.cols, 0) : [];
        const combinedRows = [...entryRows];
        for (const note of selPage.notes) {
          combinedRows.push(...rows(note, L.cols, L.cols, 0));
        }
        const totalRows = combinedRows.length;
        const maxTop = Math.max(0, totalRows - L.visible);
        if (top < maxTop) {
          top++;
          await redraw();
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

  await redraw();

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
  const ok = writeSave(engine.state, engine.storage, when, engine.content);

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
  // "Game saved." goes by itself (layouts.talk.game.auto_ms; play notes 7 Dec #7); the failure waits for A
  const autoMs = ((engine.content.layouts.talk || {}).game || {}).auto_ms;
  await engine.talk.say([{ text: ok ? texts.saved : texts.save.failed }], null, null, ok ? { auto: autoMs } : {});

  // 5. Close: pop the mode, show HUD if walk is back on top.
  engine.input.pop(mode);
  if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
    engine.hud.show(true);
  }

  return ok;
}
