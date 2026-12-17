import { group, label, icon } from './parts.js';
import { hasSave } from '../core/store.js';
import { openControls } from './controls.js';
import { colour } from '../core/colour.js';

/**
 * openCredits(engine, key) — the credits/controls page.
 * Pushes mode 'page:' + key, shows scrollable rows from texts[key], resolves when closed.
 */
export async function openCredits(engine, key = 'credits') {
  const SCREEN = engine.config.SCREEN;
  const layouts = engine.content.layouts;
  const credits = layouts.credits;
  const rows = engine.content.texts[key];

  // Validate: no row longer than credits.cols
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].length > credits.cols) {
      throw new Error(`credits row ${i}: ${rows[i]}`);
    }
  }

  // 1. Push mode and hide HUD
  const mode = {
    name: 'page:' + key,
    press(action) {
      if (action === 'down') {
        top = Math.min(top + 1, Math.max(0, rows.length - credits.visible));
        updateLabels();
      } else if (action === 'up') {
        top = Math.max(0, top - 1);
        updateLabels();
      } else if (action === 'a' || action === 'b') {
        close();
      }
    },
  };
  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  // 2. Create one group for everything
  const g = group();

  // 3. Draw the back
  const backColor = colour(credits.back);
  const back = engine.draw.rect('page', 0, 0, SCREEN.W, SCREEN.H, backColor, 1);
  g.add(back);

  // 4. Draw visible labels
  let top = 0;
  const labelHandles = [];
  for (let i = 0; i < credits.visible; i++) {
    const row = rows[top + i] || '';
    const h = label(engine, [credits.x, credits.y + i * credits.row], row, { ink: credits.ink });
    g.add(h);
    labelHandles.push(h);
  }

  function updateLabels() {
    for (let i = 0; i < credits.visible; i++) {
      const row = rows[top + i] || '';
      labelHandles[i].set(row);
    }
  }

  // 5. Wait for resolution
  let active = true;
  let resolved = false;

  function close() {
    if (!active || resolved) return;
    active = false;
    resolved = true;
    g.destroy();
    engine.input.pop(mode);   // its HUD comes back through the walk's resumed (engine audit H2)
  }

  return new Promise((resolve) => {
    // Patch close to also resolve the promise
    const origClose = close;
    const patchedClose = () => {
      origClose();
      resolve(undefined);
    };
    // Replace mode.press to use patchedClose for 'a'/'b'
    const origPress = mode.press;
    mode.press = (action) => {
      if (action === 'a' || action === 'b') {
        patchedClose();
      } else {
        origPress(action);
      }
    };
  });
}

/**
 * openTitle(engine) — the title page.
 * Pushes mode 'title', draws the title screen, resolves to 'new' or 'continue'.
 */
export async function openTitle(engine) {
  const SCREEN = engine.config.SCREEN;
  const layouts = engine.content.layouts;
  const texts = engine.content.texts;
  const title = layouts.title;
  const sparksCfg = title.sparks;
  const t0 = engine.clock.now();

  // Keys are taken only once the entries are drawn: a key while the art loaded reached `cursor` and `entries` before their `let` and
  // `const` lines ran and threw a ReferenceError out of the input's press.
  let ready = false;

  // 0. The title's tune (audio.json `title`; docs/designs/music): it plays until New game's cover appears, where the place's tune
  // takes over (pages/reader.js). The browser plays sound only after a key (or, on the handheld, a pad press: input.js), so it is heard from then.
  const tune = engine.content.audio && engine.content.audio.title;
  if (tune && engine.audio && engine.audio.music) engine.audio.music(tune);

  // 1. Push mode and hide HUD
  const mode = {
    name: 'title',
    press(action) {
      if (!ready) return;
      if (action === 'up' || action === 'down') {
        cursor = cursor + (action === 'up' ? -1 : 1);
        if (cursor < 0) cursor = entries.length - 1;
        if (cursor >= entries.length) cursor = 0;
        drawEntries();
      } else if (action === 'a' || action === 'start') {
        handlePick();
      }
      // b, left, right do nothing
    },
  };
  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  // 2. Create one group for everything
  const g = group();

  // 3. Draw the back
  const backColor = colour(title.back);
  const back = engine.draw.rect('page', 0, 0, SCREEN.W, SCREEN.H, backColor, 1);
  g.add(back);

  // 4. Draw the art
  // A picture that fails must not leave the title's mode on the stack, taking every key for good: undo, then fail.
  let artHandle;
  try {
    artHandle = await icon(engine, title.art.at, title.art.icon);
  } catch (e) {
    g.destroy();
    engine.input.pop(mode);
    throw e;
  }
  g.add(artHandle);

  // 5. Draw the tagline (3 centred rows)
  const tagline = title.tagline;
  for (let i = 0; i < texts.title.tagline.length; i++) {
    const row = texts.title.tagline[i];
    const w = engine.text.width(row);
    const x = tagline.x - Math.floor(w / 2);
    const y = tagline.y + i * tagline.row;
    const h = label(engine, [x, y], row, { ink: tagline.ink });
    g.add(h);
  }

  // 6. Draw the entries
  const entries = hasSave(engine.storage, engine.content)
    ? ['continue', 'new', 'controls', 'credits']
    : ['new', 'controls', 'credits'];
  let cursor = 0;
  let entryHandles = [];

  function drawEntries() {
    for (const h of entryHandles) { h.destroy(); }
    entryHandles.length = 0;
    for (let i = 0; i < entries.length; i++) {
      const word = texts.title[entries[i]];
      const prefix = i === cursor ? layouts.parts.cursor : layouts.parts.blank;
      const h = label(engine, [title.list.x, title.list.y + i * title.list.row], prefix + word, { ink: title.list.ink });
      entryHandles.push(h);   // not in g as well: drawn again on every move (engine audit H5b); close() destroys them
    }
  }
  drawEntries();
  ready = true;

  // 7. Draw sparks
  const sparkColor = colour(sparksCfg.ink);
  const [ax, ay, aw, ah] = sparksCfg.area;
  const sparkHandles = [];
  for (let i = 0; i < sparksCfg.count; i++) {
    const x = ax + (i * 37) % aw;
    const d = (0 + i * (ah - sparksCfg.size) / sparksCfg.count) % (ah - sparksCfg.size);
    const y = ay + ah - sparksCfg.size - Math.floor(d);
    const h = engine.draw.rect('page', x, y, sparksCfg.size, sparksCfg.size, sparkColor, 1);
    g.add(h);
    sparkHandles.push(h);
  }

  // 8. Spark animation loop
  let running = true;
  (async () => {
    while (running) {
      await engine.clock.after(sparksCfg.every);
      if (!running) return;
      const t = engine.clock.now() - t0;
      for (let i = 0; i < sparksCfg.count; i++) {
        const x = ax + (i * 37) % aw;
        const d = (t * sparksCfg.speed / 1000 + i * (ah - sparksCfg.size) / sparksCfg.count) % (ah - sparksCfg.size);
        const y = ay + ah - sparksCfg.size - Math.floor(d);
        sparkHandles[i].move(x, y);
      }
    }
  })();

  // 9. Wait for resolution
  let active = true;
  let resolved = false;

  // Cleanup: destroy group, pop mode, show HUD if walking is on top
  function close() {
    running = false;
    for (const h of entryHandles) h.destroy();
    entryHandles.length = 0;
    g.destroy();
    engine.input.pop(mode);   // its HUD comes back through the walk's resumed (engine audit H2)
  }

  let pickResolve;
  function handlePick() {
    if (!active || resolved) return;
    const word = entries[cursor];
    if (word === 'credits') {
      active = false;
      engine.pages.openCredits(engine, 'credits').catch((e) => console.warn('title: a page did not open: ' + (e && e.message))).finally(() => {
        // engine audit E3: back to the title whether the page opened or failed (it left A dead on the title)
        active = true;
        running = true;
        drawEntries();
      });
    } else if (word === 'controls') {
      active = false;
      openControls(engine).catch((e) => console.warn('title: a page did not open: ' + (e && e.message))).finally(() => {
        // engine audit E3: back to the title whether the page opened or failed (it left A dead on the title)
        active = true;
        running = true;
        drawEntries();
      });
    } else {
      active = false;
      resolved = true;
      close();
      pickResolve(word);
    }
  }

  return new Promise((resolve) => {
    pickResolve = resolve;
  });
}
