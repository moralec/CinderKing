import { group, panel, label, list } from './parts.js';
import { rows } from '../core/textfit.js';
import { centred, paginate } from '../core/bookpages.js';

/**
 * Add an id to state.seen.ids, once.
 */
function markSeen(state, id) {
  if (!state.seen.ids) state.seen.ids = [];
  if (!state.seen.ids.includes(id)) state.seen.ids.push(id);
}

/**
 * Open a book from the bookshelf, chapter by chapter.
 */
export async function openBook(engine, { shelf, text }) {
  const pack = engine.content.pack.texts;
  const L = engine.content.layouts.book;
  const T = engine.content.texts.book;
  const K = L.colours;
  const H = L.bookshelf;   // the inline shelf (card V2IP)
  const P = L.pic;

  // Handles: one list for all handles; a redraw destroys them all and draws the view again.
  const handles = [];

  function destroyAll() {
    for (const h of handles) { h.destroy(); }
    handles.length = 0;
    destroySheet();
  }

  // where drawRect puts its handle: the view's list, or the turning sheet's own (engine audit F11: a turn's middle frames redraw
  // only the sheet and the spine)
  let into = handles;
  const sheetHandles = [];
  function destroySheet() { for (const h of sheetHandles) h.destroy(); sheetHandles.length = 0; }

  function drawRect(x, y, w, h, colour, alpha) {
    into.push(engine.draw.rect('page', x, y, w, h, parseInt(colour.slice(1), 16), alpha || 1));
  }

  function drawText(x, y, str, opts) {
    handles.push(engine.text.write('page', x, y, str, opts));
  }

  // ---- the shelf view ----
  // Inline since card V2IP (step 896, board/designs "The bookshelf"): the item screen's ground, panel and strip, the
  // capitals title, one row a book; the chosen book's line in the strip; no keys line (A and B are the same everywhere).
  function drawShelf() {
    destroyAll();
    const PT = engine.content.layouts.parts;
    drawRect(0, 0, 320, 240, H.ground);
    handles.push(panel(engine, H.panel, { style: PT.card }));
    handles.push(panel(engine, H.strip, { style: PT.card }));
    drawText(...H.title, T.shelf, { ink: PT.title_ink });

    for (let i = 0; i < shelf.length; i++) {
      const id = shelf[i];
      const y = H.top + i * H.row;
      const cv = L.covers[id];

      if (i === cursor) {
        drawText(H.cursor_x, y, T.cursor, { ink: K.ink });
      }

      for (const [dx, dy, w, h, c] of L.icon) {
        let colour;
        if (c === 'dark') colour = cv[1];
        else if (c === 'cover') colour = cv[0];
        else colour = K[c];
        drawRect(H.icon_x + dx, y + L.icon_dy + dy, w, h, colour);
      }

      drawText(H.name_x, y, pack[id].title, { ink: K.ink });
    }

    // the chosen book's line, in the strip, as many rows as the strip has
    const chosen = pack[shelf[cursor]];
    const about = rows(chosen.blurb || '', H.about_cols, H.about_cols, 0);
    for (let n = 0; n < about.length && n < H.lines.length; n++) {
      drawText(...H.lines[n], about[n].text, { ink: K.ink });
    }
  }

  // ---- the open book view ----
  let bookId = null;
  let page = 0;
  let pages = [];
  let total = 0;

  let pagesOf = null;   // the book `pages` was made for: a book is paginated once (engine audit F11, 14 Dec)

  function drawBook(turn, spread) {
    // a turn's later frames: the spread under the sheet is as it was, so only the sheet and the spine are drawn again
    if (turn && turn.frame > 0) {
      destroySheet();
      drawSheet(turn);
      advanceTurn(turn);
      return;
    }
    destroyAll();
    if (pagesOf !== bookId) {
      pages = paginate(pack[bookId], L);
      pagesOf = bookId;
    }
    total = pages.length;

    // 1. Table + cover.
    drawRect(0, 0, 320, 240, K.table);
    const cv = L.covers[bookId];
    drawRect(...L.cover, cv[1]);
    drawRect(L.cover[0] + 1, L.cover[1] + 1, L.cover[2] - 2, L.cover[3] - 2, cv[0]);

    // 2. Page edges.
    const [ex, ex2, en] = L.edges;
    const leftN = total > 1 ? Math.round(page / (total - 1) * en) : 0;
    const rightN = en - leftN;
    for (let n = 0; n < leftN; n++) {
      drawRect(ex - n, L.page_y + 1 + n, 1, L.page_h, n % 2 ? K.edge : K.edge_dark);
    }
    for (let n = 0; n < rightN; n++) {
      drawRect(ex2 + n, L.page_y + 1 + n, 1, L.page_h, n % 2 ? K.edge : K.edge_dark);
    }

    // 3. Left page: paper + content.
    drawPageContent(spread ? spread[0] : page, true);

    // 4. Right page: paper + content.
    drawPageContent(spread ? spread[1] : page + 1, false);

    // 5. Mark chapters as read when a spread lands on a chapter's last page.
    if (!turn) {
      for (const pi of [page, page + 1]) {
        const pg = pages[pi];
        if (!pg || pg.ch === null) continue;
        const next = pages[pi + 1];
        if (next && next.ch === pg.ch) continue;
        markSeen(engine.state, 'book:' + bookId + '.' + (pg.ch + 1));
      }
    }

    // 6. Sheet (turn animation) and the spine over it, in the sheet's own list.
    if (turn) drawSheet(turn);
    else drawRect(L.spine[0], L.page_y - 1, L.spine[1], L.page_h + 2, K.edge_dark);

    // 7. Hint on the first spread only.
    if (page === 0 && !turn) {
      drawText(...L.hint, T.hint, { ink: K.table_ink });
    }

    if (turn) advanceTurn(turn);
  }

  // The turning sheet at its frame, then the spine over it: in sheetHandles, so a later frame replaces only these.
  function drawSheet(turn) {
    into = sheetHandles;
    const w = L.turn_w[turn.frame];
    const right = (turn.dir === 1 && turn.frame < 2) || (turn.dir === -1 && turn.frame >= 2);
    const x = right ? 161 : 5 + 154 - w;
    drawRect(x, L.page_y - 1, w, L.page_h + 2, K.sheet);
    for (let n = 0; n < L.rows; n++) {
      drawRect(x + 3, L.text_y + 3 + n * L.gap, w - 6, 1, K.sheet_line);
    }
    // Free edge (dark line on the outer side of the sheet).
    drawRect(right ? x + w - 1 : x, L.page_y - 1, 1, L.page_h + 2, K.edge_dark);
    // Shadow beyond the free edge.
    drawRect(right ? x + w : x - 3, L.page_y, 3, L.page_h, K.shadow, L.shadow_alpha);
    // Spine (drawn over the sheet).
    drawRect(L.spine[0], L.page_y - 1, L.spine[1], L.page_h + 2, K.edge_dark);
    into = handles;
  }

  // Advance the turn animation.
  function advanceTurn(turn) {
    engine.clock.after(L.turn_ms).then(() => {
      if (turn.frame >= 3) {
        page = turn.to;
        turning = null;
        drawBook();
      } else {
        turn.frame++;
        const spread = turn.dir === 1 ? [page, turn.to + 1] : [turn.to, page + 1];
        drawBook(turn, spread);
      }
    });
  }

  function drawPageContent(i, isLeft) {
    if (i < 0 || i >= total) return;
    const pg = pages[i];
    const [x, w] = L.pages[isLeft ? 0 : 1];

    // Paper.
    drawRect(x, L.page_y, w, L.page_h, K.paper);
    // Three shade steps toward the spine.
    if (isLeft) {
      for (let n = 0; n < 3; n++) {
        const sx = x + w - (n + 1) * L.shade_w;
        drawRect(sx, L.page_y, L.shade_w, L.page_h, K.shade[n]);
      }
    } else {
      for (let n = 0; n < 3; n++) {
        const sx = x + n * L.shade_w;
        drawRect(sx, L.page_y, L.shade_w, L.page_h, K.shade[n]);
      }
    }

    // Content.
    drawPageContentInner(pg, i, x, w);
  }

  function drawPageContentInner(pg, i, x, w) {
    if (!pg) return;
    const kind = pg.kind;

    if (kind === 'endpaper' || kind === 'blank' || kind === 'end') return;

    if (kind === 'title') {
      const rows = centred(pack[bookId].title, L.cols);
      const top = L.title_y - rows.length * (L.gap / 2);
      for (let n = 0; n < rows.length; n++) {
        const mid = x + Math.floor(w / 2);
        const tx = mid - Math.floor(engine.text.width(rows[n]) / 2);
        drawText(tx, top + n * L.gap, rows[n], { ink: K.brown });
      }
      // Ornament.
      const oy = top + rows.length * L.gap + L.ornament_dy;
      const mid = x + Math.floor(w / 2);
      for (const [dx, dy, ow, oh, c] of L.ornament) {
        drawRect(mid + dx, oy + dy, ow, oh, K[c]);
      }
      return;
    }

    if (kind === 'pic') {
      const ch = pack[bookId].chapters[pg.ch];
      if (ch.pic) {
        const px = x + Math.floor((w - ch.pic.w) / 2);
        const py = P.y + Math.floor((P.h - ch.pic.h) / 2);
        handles.push(engine.draw.image('page', 'book:' + ch.pic.src, px, py));
      } else {
        // Framed placeholder box.
        const px = x + Math.floor((w - P.w) / 2);
        for (const [d, c] of P.frame) {
          drawRect(px + d, P.y + d, P.w - 2 * d, P.h - 2 * d, K[c]);
        }
        const rows = [...centred(ch.title, P.cols), ...T.pic_none];
        const top = P.y + Math.floor((P.h - rows.length * L.gap) / 2);
        for (let n = 0; n < rows.length; n++) {
          if (rows[n] === '') continue;
          const mid = x + Math.floor(w / 2);
          const tx = mid - Math.floor(engine.text.width(rows[n]) / 2);
          drawText(tx, top + n * L.gap, rows[n], { ink: K.grey });
        }
      }
    } else if (kind === 'text') {
      const tx = x + L.margin;
      for (let n = 0; n < pg.rows.length; n++) {
        const row = pg.rows[n];
        const y = L.text_y + n * L.gap;
        if (row.title) {
          // Title row: centred on the page.
          const mid = x + Math.floor(w / 2);
          const textX = mid - Math.floor(engine.text.width(row.text) / 2);
          drawText(textX, y, row.text, { ink: K.brown });
        } else {
          // Body row.
          if (row.cap) {
            drawText(tx, y + 1, row.cap, { ink: K.brown, scale: L.cap_scale });
          }
          if (row.text) {
            const textX = tx + row.col * engine.text.width(' ');
            drawText(textX, y, row.text, { ink: K.ink });
          }
        }
      }
    }

    // Page count on pic and text pages.
    if (kind === 'pic' || kind === 'text') {
      const count = T.count.replace('{n}', i + 1).replace('{total}', total);
      const mid = x + Math.floor(w / 2);
      const textX = mid - Math.floor(engine.text.width(count) / 2);
      drawText(textX, L.foot_y, count, { ink: K.foot });
    }
  }

  // ---- state ----
  let isShelf = false;
  let turning = null;
  let cursor = 0;

  // Load pictures for the target book.
  // engine audit E2: a book's pictures in one batch (they loaded one after another)
  async function loadBookPictures(id) {
    const book = pack[id];
    await Promise.all(book.chapters.filter((ch) => ch.pic).map((ch) => engine.screen.loadImage('book:' + ch.pic.src, ch.pic.src)));
  }
  // engine audit E2: while a book's pictures load every key is dropped (B drew the shelf, then the book over it)
  let loading = false;

  // Determine mode (the pictures load once the mode is pushed, below).
  if (text) {
    // Open a book directly (no shelf behind it).
    if (!pack[text]) throw new Error(`no such book: "${text}"`);
    bookId = text;
    isShelf = false;
  } else {
    // Show the bookshelf.
    if (!shelf) throw new Error('openBook needs shelf or text');
    for (const id of shelf) {
      if (!pack[id]) throw new Error(`no such book: "${id}"`);
    }
    isShelf = true;
    cursor = 0;
    bookId = shelf[cursor];
  }

  // Capture whether we came from the shelf (for 'b' key behavior).
  const fromShelf = isShelf;

  // Push the mode and hide the HUD.
  const mode = {
    name: 'page:book',
    busy: () => loading,
    press(action) {
      if (loading) return;
      if (isShelf) {
        // ---- shelf mode ----
        if (action === 'down') {
          cursor = (cursor + 1) % shelf.length;
          bookId = shelf[cursor];
          drawShelf();
        } else if (action === 'up') {
          cursor = (cursor - 1 + shelf.length) % shelf.length;
          bookId = shelf[cursor];
          drawShelf();
        } else if (action === 'a') {
          // Open the chosen book, once its pictures are loaded.
          // engine audit E2: keys dropped until it is drawn; a picture that fails goes back to the shelf, with its keys
          loading = true;
          loadBookPictures(bookId).then(() => { loading = false; isShelf = false; page = 0; drawBook(); }, (e) => {
            loading = false;
            console.warn('book: a picture of "' + bookId + '" did not load: ' + (e && e.message));
            drawShelf();
          });
        } else if (action === 'b') {
          close();
        }
      } else {
        // ---- book mode ----
        if (action === 'right') {
          if (turning) return;
          const to = page + 2;
          if (to < total) {
            turning = { dir: 1, frame: 0, to };
            drawBook(turning, [page, to + 1]);
          }
        } else if (action === 'left') {
          if (turning) return;
          const to = page - 2;
          if (to >= 0) {
            turning = { dir: -1, frame: 0, to };
            drawBook(turning, [to, page + 1]);
          }
        } else if (action === 'b') {
          if (turning) return;
          if (fromShelf) {
            // Back to the shelf with cursor on this book.
            isShelf = true;
            cursor = shelf.indexOf(bookId);
            if (cursor < 0) cursor = 0;
            drawShelf();
          } else {
            close();
          }
        }
      }
    }
  };

  // engine audit E2: the mode is pushed before the first picture loads (as openCover): the walk got the keys meanwhile
  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);
  loading = true;
  try {
    await loadBookPictures(bookId);
  } catch (e) {
    loading = false;
    if (engine.input.top() === mode) engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
    throw e;
  }
  loading = false;

  if (isShelf) {
    drawShelf();
  } else {
    drawBook();
  }

  let resolvePromise;
  const promise = new Promise((resolve) => {
    resolvePromise = resolve;
  });

  function close() {
    destroyAll();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
      engine.hud.show(true);
    }
    resolvePromise();
  }

  return promise;
}

/**
 * Open a chapter cover and its chronicle, page by page.
 */
export async function openCover(engine, { id }) {
  const covers = engine.content.covers.covers;
  const cover = covers.find((c) => c.id === id);
  if (!cover) throw new Error(`no such cover: "${id}"`);

  const L = engine.content.layouts.cover;
  const C = L.chronicle;
  const W = engine.config.SCREEN.W;
  const H = engine.config.SCREEN.H;

  // Helper: hex string to number.
  const hex = (s) => parseInt(s.slice(1), 16);
  const T = engine.content.texts;

  // Pre-compute chronicle pages from sentences using the packing rule.
  const chroniclePages = [];
  {
    let page = [], y = C.text[1];
    for (const s of cover.chronicle || []) {   // engine audit E3: a cover with no chronicle (it threw here)
      const h = rows(s, C.cols, C.cols, 0).length * C.row;
      if (page.length && y + h > C.bottom) {
        chroniclePages.push(page);
        page = [];
        y = C.text[1];
      }
      page.push(s);
      y += h + C.gap;
    }
    if (page.length) chroniclePages.push(page);
  }

  // The page contract: push the mode and hide the HUD first. They came after the picture's load, so for that time the arrows still
  // walked Rowan on the map under the cover and the HUD stayed up. Keys are ignored until the cover is drawn (card 660).
  let coverDrawn = false;
  const mode = { name: 'page:cover', press(action) { onPress(action); } };
  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);
  // The title's tune stops as the cover appears (the author, 10 Dec: "change to the map music the moment the chapter screen appears"):
  // a cover with its own `music` (the narrator's bed, card V2CV) plays it from here until the cover closes, then the place's tune
  // (the author agreed, 10 Dec: two changes, not three); a cover without one starts the place's tune now (systems/walk.js placeSounds).
  let before;                 // the tune playing when the cover opened (undefined: cover.music not started)
  if (engine.audio && cover.music && typeof engine.audio.music === 'function') {
    before = engine.audio.playing ? (engine.audio.playing().music || null) : null;
    engine.audio.music(cover.music);
  } else if (engine.walk && engine.walk.placeSounds) engine.walk.placeSounds();

  const pageGroup = group();

  // 1. Black background (stays through the whole page). Keep its handle so we can destroy it on first A.
  const black = engine.draw.rect('page', 0, 0, W, H, hex(L.back), 1);
  pageGroup.add(black);

  // 2. Cover group: image, band, label, title, strip, line text.
  const coverGroup = group();
  pageGroup.add(coverGroup);

  // Load and draw the cover picture.
  // A picture that fails to load must not leave the mode on the stack (nothing would ever pop it): undo, then fail naming it.
  try {
    await engine.screen.loadImage('cover:' + id, cover.image);
  } catch (e) {
    pageGroup.destroy();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
    throw new Error(`cover "${id}": cannot load ${cover.image}: ${e && e.message}`);
  }
  coverGroup.add(engine.draw.image('page', 'cover:' + id, L.image[0], L.image[1]));

  // Dark band over the picture top.
  coverGroup.add(engine.draw.rect('page', ...L.band.rect, hex(L.band.fill), L.band.alpha));

  // Label and title.
  coverGroup.add(label(engine, L.label, cover.label, { ink: L.label_ink }));
  coverGroup.add(label(engine, L.title, cover.title, { ink: L.title_ink }));

  // Dark strip at the bottom.
  coverGroup.add(engine.draw.rect('page', ...L.line.rect, hex(L.line.fill), 1));

  // Line text.
  coverGroup.add(label(engine, L.line.at, cover.line, { ink: L.line.ink }));

  // 3. Remember the cover as seen (unless already there).
  if (!engine.state.seen.covers.includes(id)) {
    engine.state.seen.covers.push(id);
  }

  // Chronicle page state.
  let chronicleGroup = null;
  let pageIndex = 0;
  coverDrawn = true;
  // A cover opened by a map's enter script comes up while the screen is still black from the road's fade out (nothing fades in
  // while a script runs), so the fade layer hid it and only the narrator was heard (the author, 11 Dec: "the chapter 1 image does
  // not appear, or the text. However the narration does sound"). The cover has its own black under it, so the fade goes at once.
  if (engine.fx && typeof engine.fx.isBlack === 'function' && engine.fx.isBlack()) engine.fx.fade('in', 0);

  // The narrator (play notes 9 Dec #1; the author: "A stops and skips that narration. The next page then starts with narration
  // until A is hit again"): with cover.voice, each chronicle page speaks its sentences one after another (one file a sentence,
  // audio.voiceFor(cover.voice, sentence); a sentence with no file is skipped); A cuts it and the next page speaks its own. With
  // cover.music, that tune plays from the cover's first sight until it closes (see above), then the place's tune.
  const audio = engine.audio || null;
  function narrate() {
    if (!audio || !cover.voice || typeof audio.voice !== 'function') return;
    const ids = chroniclePages[pageIndex].map((s) => audio.voiceFor(cover.voice, s)).filter(Boolean);
    audio.voice(ids.length ? ids : null);
  }

  function showChroniclePage() {
    if (chronicleGroup) chronicleGroup.destroy();
    chronicleGroup = group();
    pageGroup.add(chronicleGroup);

    // 1. The veil: dark see-through panel over the whole screen.
    chronicleGroup.add(engine.draw.rect('page', 0, 0, W, H, hex(C.veil), C.veil_alpha));

    // 2. The red ribbon with a notch cut in its bottom.
    chronicleGroup.add(engine.draw.rect('page', ...C.ribbon, hex(C.ribbon_ink), 1));
    for (const nr of C.notch) {
      chronicleGroup.add(engine.draw.rect('page', ...nr, hex(C.veil), 1));
    }

    // 3. The heading (use label when there is no heading).
    const headingText = cover.heading || cover.label;
    chronicleGroup.add(label(engine, C.heading, headingText, { ink: C.heading_ink }));

    // 4. The thin light rule down the left.
    chronicleGroup.add(engine.draw.rect('page', ...C.rule, hex(C.rule_ink), 1));

    // 5. The page's paragraphs: each sentence's rows, flush left.
    const page = chroniclePages[pageIndex];
    let y = C.text[1];
    for (const sentence of page) {
      const sentenceRows = rows(sentence, C.cols, C.cols, 0);
      for (let k = 0; k < sentenceRows.length; k++) {
        const r = sentenceRows[k];
        const x = C.text[0] + (r.indent ? C.indent : 0);
        chronicleGroup.add(label(engine, [x, y + k * C.row], r.text, { ink: C.ink }));
      }
      y += sentenceRows.length * C.row + C.gap;
    }

    // 6. The prompt: disc, "A", "Continue...".
    const pc = C.prompt;
    chronicleGroup.add(engine.draw.box('page', ...pc.circle, { fill: hex(pc.circle_ink), edge: hex(pc.circle_ink), alpha: 1, radius: pc.circle[2] / 2 }));
    chronicleGroup.add(label(engine, pc.a, T.cover.more, { ink: pc.a_ink }));
    chronicleGroup.add(label(engine, pc.at, T.cover.continue, { ink: pc.ink }));
  }

  function onPress(action) {
    if (action !== 'a' || !coverDrawn) return;

    if (cover.chronicle && cover.chronicle.length > 0) {
      if (!chronicleGroup) {
        // First 'a': destroy cover group AND black (the map shows through), show first chronicle page.
        coverGroup.destroy();
        black.destroy();
        showChroniclePage();
        narrate();
      } else if (pageIndex < chroniclePages.length - 1) {
        // Next chronicle page.
        pageIndex++;
        showChroniclePage();
        narrate();
      } else {
        // Last chronicle page: close.
        close();
      }
    } else {
      // No chronicle: close immediately.
      close();
    }
  }

  let resolvePromise;
  const promise = new Promise((resolve) => {
    resolvePromise = resolve;
  });

  function close() {
    if (audio && cover.voice && typeof audio.voice === 'function') audio.voice(null);
    if (audio && before !== undefined) {
      if (engine.walk && engine.walk.placeSounds) engine.walk.placeSounds(); else audio.music(before);
    }
    pageGroup.destroy();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
      engine.hud.show(true);
    }
    resolvePromise();
  }

  return promise;
}
