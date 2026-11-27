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
  const W = engine.config.SCREEN.W;
  const H = engine.config.SCREEN.H;

  // Helper: hex string to number.
  const hex = (s) => parseInt(s.slice(1), 16);

  // The page contract: push the mode and hide the HUD first. They came after the picture's load, so for that time the arrows still
  // walked Rowan on the map under the cover and the HUD stayed up. Keys are ignored until the cover is drawn (card 660).
  let coverDrawn = false;
  const mode = { name: 'page:cover', press(action) { onPress(action); } };
  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  const pageGroup = group();

  // 1. Black background (stays through the whole page).
  pageGroup.add(engine.draw.rect('page', 0, 0, W, H, hex(L.back), 1));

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

  // State for chronicle pages.
  let chronicleGroup = null;
  let pageIndex = 0;
  coverDrawn = true;

  function showChroniclePage() {
    if (chronicleGroup) chronicleGroup.destroy();
    chronicleGroup = group();
    pageGroup.add(chronicleGroup);

    const chapter = cover.chronicle[pageIndex];
    const chapterRows = rows(chapter, L.cols, L.cols, 0);
    for (let i = 0; i < chapterRows.length; i++) {
      const r = chapterRows[i];
      const x = L.text[0] + (r.indent ? L.indent : 0);
      const y = L.text[1] + i * L.gap;
      chronicleGroup.add(label(engine, [x, y], r.text, { ink: L.ink }));
    }
  }

  function onPress(action) {
      if (action !== 'a' || !coverDrawn) return;

      if (cover.chronicle && cover.chronicle.length > 0) {
        if (!chronicleGroup) {
          // First 'a': destroy cover group, show first chronicle page.
          coverGroup.destroy();
          showChroniclePage();
        } else if (pageIndex < cover.chronicle.length - 1) {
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
