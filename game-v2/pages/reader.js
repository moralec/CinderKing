import { group, panel, label, list } from './parts.js';
import { rows } from '../core/textfit.js';

/**
 * Open a book from the bookshelf, chapter by chapter.
 */
export async function openBook(engine, { text }) {
  const book = engine.content.pack.texts[text];
  if (!book) throw new Error(`no such book: "${text}"`);

  const L = engine.content.layouts.book;
  const T = engine.content.texts.book;
  const soft = engine.content.layouts.parts.soft;

  // One page group; viewGroup is a sub-group that we destroy/rebuild on view switch.
  const pageGroup = group();
  pageGroup.add(panel(engine, L.panel, { style: engine.content.layouts.parts.card }));

  let viewGroup = group();
  pageGroup.add(viewGroup);

  // State
  let chapterView = true;
  let chapterIndex = 0;
  let pageIndex = 0;

  const chapterTitles = book.chapters.map(ch => ch.title);
  const listRows = [...chapterTitles, T.back];

  let listHandle = null;

  function buildChapterView(fromLastPage) {
    viewGroup.destroy();
    viewGroup = group();
    pageGroup.add(viewGroup);

    // Title
    viewGroup.add(label(engine, L.title, book.title));

    // Blurb in rows
    const blurbRows = rows(book.blurb, L.cols, L.cols, 0);
    for (let i = 0; i < blurbRows.length; i++) {
      const r = blurbRows[i];
      viewGroup.add(label(engine, [L.text[0] + (r.indent ? L.indent : 0), L.text[1] + i * L.gap], r.text));
    }

    // "Which chapter?" heading in soft
    viewGroup.add(label(engine, [L.list[0], L.list[1] - L.gap], T.which, { ink: soft }));

    // Chapter list
    listHandle = viewGroup.add(list(engine, L.list, listRows));

    // Set cursor: 0 at opening, chapterIndex after reading last page
    const targetCursor = fromLastPage ? chapterIndex : 0;
    listHandle.move(targetCursor);

    // Foot (empty on chapter view)
    viewGroup.add(label(engine, L.foot, ''));
  }

  function buildReadingView() {
    viewGroup.destroy();
    viewGroup = group();
    pageGroup.add(viewGroup);

    const ch = book.chapters[chapterIndex];
    viewGroup.add(label(engine, L.title, ch.title));

    const pageRows = rows(ch.pages[pageIndex], L.cols, L.cols, 0);
    for (let i = 0; i < pageRows.length; i++) {
      const r = pageRows[i];
      viewGroup.add(label(engine, [L.text[0] + (r.indent ? L.indent : 0), L.text[1] + i * L.gap], r.text));
    }

    viewGroup.add(label(engine, L.foot, T.turn, { ink: soft }));
  }

  buildChapterView(false);

  const mode = {
    name: 'page:book',
    press(action) {
      if (action === 'up' || action === 'down') {
        if (chapterView) {
          listHandle.move(action === 'down' ? 1 : -1);
        }
      } else if (action === 'a') {
        if (chapterView) {
          const idx = listHandle.index();
          if (idx < chapterTitles.length) {
            chapterIndex = idx;
            pageIndex = 0;
            chapterView = false;
            buildReadingView();
          } else {
            // "Put it back" — close the book
            close();
          }
        } else {
          const ch = book.chapters[chapterIndex];
          if (pageIndex < ch.pages.length - 1) {
            pageIndex++;
            buildReadingView();
          } else {
            // Last page — back to chapters, cursor on this chapter
            chapterView = true;
            buildChapterView(true);
          }
        }
      } else if (action === 'b') {
        if (chapterView) {
          close();
        } else {
          // B goes back to the chapters with the cursor on the chapter last read (card 659), not on the first.
          chapterView = true;
          buildChapterView(true);
        }
      }
    }
  };

  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  let resolvePromise;
  const promise = new Promise((resolve) => {
    resolvePromise = resolve;
  });

  function close() {
    pageGroup.destroy();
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
    for (const s of cover.chronicle) {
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
      } else if (pageIndex < chroniclePages.length - 1) {
        // Next chronicle page.
        pageIndex++;
        showChroniclePage();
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
    pageGroup.destroy();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
      engine.hud.show(true);
    }
    resolvePromise();
  }

  return promise;
}
