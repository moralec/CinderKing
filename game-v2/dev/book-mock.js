// dev/book-mock.js: DEV MOCK-UP for card CK-164 (the open-book reader). Standalone: plain Canvas 2D on a 320 x 240 canvas shown in
// whole steps (the rule of gfx/screen.js), the game's own bitmap font drawn glyph by glyph from its sheet (the layout gfx/text.js reads).
// Imports nothing from the engine. The text is story/BOOKS.md (approved 26 Nov) word for word; nothing here is new story text.

const W = 320, H = 240;
const FONT_IMG = 'assets/fonts/press-start-8.png';
const FONT_JSON = 'assets/fonts/press-start-8.json';
const G = 8, LINE = 10;   // glyph size, row pitch (the font's lineHeight)

// Colours: the talk box cream and ink, the approved name brown; the rest are warm shades chosen to sit with them.
const C = {
  table: '#181410', tableInk: '#a89c84',
  paper: '#f8f8e8', paperShade: ['#f0eedc', '#e6e2c8', '#d8d2b2'], edge: '#d0c8a8', edgeDark: '#a89c7c',
  ink: '#203020', brown: '#8a4a1c', grey: '#8c8474', foot: '#7a6a54',
  sheet: '#ece8d2', sheetLine: '#d4ceb4', shadow: 'rgba(0,0,0,0.28)',
};

// ---- the books: story/BOOKS.md, exactly (titles, chapters, paragraphs). `about` is the shelf's description of the object. ----
const BOOKS = [
  {
    title: "A Child's History of Aldermoor", cover: '#7a2e1e', coverDark: '#4e1a10',
    about: 'A small schoolbook with a cracked spine.',
    chapters: [
      {title: 'The Star That Fell', paras: [
        'Long ago, before anyone counted the years, a star fell in the south and burnt the sand into glass.',
        'The desert clans say tall people walked out of the glass, with eyes like the inside of a flame. They called them the Star-Kings.',
        'The scholars of Highmarrow say only that a star fell, and that its iron would melt in no forge. Whoever held it became a king.',
      ]},
      {title: 'The Barrow Kings', paras: [
        'After the Star-Kings came the barrow kings of the green north. They were buried in the hills with their gold and their horses.',
        'The book says they sleep.',
      ]},
      {title: 'Thornreach, the Kingdom of Roads', paras: [
        'Then came Thornreach: a ford, a fortress, and then a kingdom of roads. It paved the way from the sea to the mountains, and on every hill along the roads it built a stone beacon, so that a fire lit at the edge of the world could reach the capital before morning.',
        'For six hundred years, the book says, a traveller could walk from Saltmere to the ice and sleep safe every night.',
        'The last page has been torn out.',
      ]},
    ],
  },
  {
    title: "The Warden's Book of the Greenway", cover: '#2e5430', coverDark: '#1a321c',
    about: "Your father's old warden's book. Green leather, dusty along the top. You have never really opened it.",
    chapters: [
      {title: 'Reading a Trail', paras: [
        'A broken twig points the way its walker went. Bent grass stands up again in an hour; trodden moss in a day; a footprint in clay lasts a week of dry weather. Read the ground before the sky, and the sky before the people.',
      ]},
      {title: 'The Beacons', paras: [
        "The old kingdom's beacons still stand on the hills along the roads, most of them roofless. A warden keeps the near ones clear of brambles, in case they are ever needed again. No one alive has seen one lit.",
      ]},
      {title: 'What a Warden Owes', paras: [
        'A warden owes the road three things: to keep it open, to keep it honest, and to come home along it.',
      ]},
    ],
  },
  {
    title: 'The Hearth Book', cover: '#8a5a1e', coverDark: '#5a3810',
    about: 'Sayings of Mother Hesk, the Hearth. Every house in the village has a copy.',
    chapters: [
      {title: 'Why We Bury Our Dead', paras: [
        'Mother Hesk keeps the hearth, the harvest, and the dead laid to rest. A body given to the earth with the right words sleeps; a body left without them wanders. That is why the priests of Hesk keep the graveyards, and why to wake the dead is the worst thing a person can do.',
      ]},
      {title: 'The Day of the Dead', paras: [
        'In autumn, when the harvest is in, every village lights a candle for its dead. In Brindlemere the candles are set along the pond, and the children are told to be quiet and not to laugh. They laugh anyway. Mother Hesk, the book says, does not mind.',
      ]},
      {title: 'The Bell of Thornwood', paras: [
        'In the old graveyard of Thornwood hangs a bell that came out of a great burning long ago. Once a year, on the Day of the Dead, its keeper rings it at dusk, so that those who died in the fire stay asleep.',
      ]},
    ],
  },
];

// ---- the two layouts: where the paper and the text sit (all in game pixels) ----
const PAGE_Y = 4, PAGE_H = 218;           // the paper, top to bottom
const TEXT_Y = 12, ROWS = 19;             // first text row, rows per page (19 x 10 px; the foot row below them)
const FOOT_Y = 210;
const LAYOUTS = {
  spread: {label: '2 PAGES', pages: [{x: 5, w: 154}, {x: 161, w: 154}], margin: 9, cols: 17},   // 17 letters = 136 px of text
  single: {label: '1 PAGE', pages: [{x: 5, w: 310}], margin: 15, cols: 35},                      // 35 letters = 280 px of text
};
const CAP_COLS = 3;   // a drop capital is 16 px tall and wide; the two rows beside it start 3 letters in
const PARA_INDENT = 2;   // later paragraphs start 2 letters in

// ---- font ----
let sheet = null, glyphIndex = new Map(), perRow = 16;
const tinted = new Map();
function inked(color) {
  if (!tinted.has(color)) {
    const c = document.createElement('canvas');
    c.width = sheet.width; c.height = sheet.height;
    const g = c.getContext('2d');
    g.drawImage(sheet, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(sheet, 0, 0);
    tinted.set(color, c);
  }
  return tinted.get(color);
}

const cv = document.getElementById('screen');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
let drawnNow = [];   // the strings drawn this frame (for the test)

function text(str, x, y, color = C.ink, scale = 1) {
  const img = inked(color);
  let cx = x;
  for (const ch of str) {
    const i = glyphIndex.has(ch) ? glyphIndex.get(ch) : glyphIndex.get('?');
    if (ch !== ' ') ctx.drawImage(img, (i % perRow) * G, Math.floor(i / perRow) * G, G, G, cx, y, G * scale, G * scale);
    cx += G * scale;
  }
  drawnNow.push(str);
}
const rect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };

// ---- word wrap: never cuts a word (a word longer than a whole row would be split, but no approved word is) ----
// cap(i) = the letters row i of the paragraph may hold. Returns [{text, indent (letters), word (index of its first word)}].
function wrap(words, cap) {
  const rows = [];
  let i = 0;
  while (i < words.length) {
    const room = cap(rows.length);
    let line = words[i], first = i;
    i++;
    while (i < words.length && line.length + 1 + words[i].length <= room) { line += ' ' + words[i]; i++; }
    rows.push({text: line, word: first, room});
  }
  return rows;
}
const centred = (str, cols) => wrap(str.split(' '), () => cols).map(r => r.text);

// ---- pagination: a book becomes pages of rows for one layout ----
// A page: {kind: 'title'|'text'|'end', rows: [{text, col, ink, cap?}], pos (number of the first body word, for keeping the place)}.
function paginate(book, L) {
  const pages = [{kind: 'title', rows: [], pos: -1}];
  let wordNo = 0;
  for (const ch of book.chapters) {
    const rows = [];
    for (const t of centred(ch.title, L.cols)) rows.push({text: t, col: 0, ink: C.brown, pos: wordNo});
    rows.push({text: '', col: 0, pos: wordNo});
    ch.paras.forEach((p, pi) => {
      if (pi === 0) {
        // The drop capital: the paragraph's first letter, twice the size, two rows tall; the rest of the word follows it.
        const capLetter = p[0];
        const words = p.slice(1).split(' ');
        const wr = wrap(words, n => (n < 2 ? L.cols - CAP_COLS : L.cols));
        wr.forEach((r, n) => rows.push({text: r.text, col: n < 2 ? CAP_COLS : 0, ink: C.ink, pos: wordNo + r.word, cap: n === 0 ? capLetter : null}));
        wordNo += words.length;
      } else {
        const words = p.split(' ');
        const wr = wrap(words, n => (n === 0 ? L.cols - PARA_INDENT : L.cols));
        wr.forEach((r, n) => rows.push({text: r.text, col: n === 0 ? PARA_INDENT : 0, ink: C.ink, pos: wordNo + r.word}));
        wordNo += words.length;
      }
    });
    // A chapter starts on a fresh page; its rows fill whole pages (no half rows).
    for (let i = 0; i < rows.length; i += ROWS) {
      const chunk = rows.slice(i, i + ROWS);
      pages.push({kind: 'text', rows: chunk, pos: chunk.find(r => r.text)?.pos ?? chunk[0].pos});
    }
  }
  pages.push({kind: 'end', rows: [], pos: wordNo});
  return pages;
}

// ---- state ----
const params = new URLSearchParams(location.search);
const TURN_MS = Math.max(16, Number(params.get('turnms')) || 60);
const S = {
  screen: 'shelf', pick: 0,          // the shelf and its cursor
  book: 0, layout: 'spread', page: 0, // the open book: the first page shown
  pages: [],
  turn: null,                         // {dir: +1|-1, from, to, t0}
};
function openBook(i) {
  S.book = i; S.screen = 'book'; S.page = 0; S.turn = null;
  S.pages = paginate(BOOKS[i], LAYOUTS[S.layout]);
}
const step = () => LAYOUTS[S.layout].pages.length;   // pages per view
function turn(dir) {
  const to = S.page + dir * step();
  if (to < 0 || to >= S.pages.length) return;
  S.turn = {dir, from: S.page, to, t0: performance.now()};
}
function switchLayout() {
  const pos = S.pages[S.page].pos;
  const wasEnd = S.pages[S.page].kind === 'end' || (step() === 2 && S.pages[S.page + 1]?.kind === 'end');
  S.layout = S.layout === 'spread' ? 'single' : 'spread';
  if (S.screen !== 'book') return;
  S.pages = paginate(BOOKS[S.book], LAYOUTS[S.layout]);
  // Keep the place: the last page that starts at or before the first word that was showing (the title stays the title,
  // the last page stays the last page).
  let p = 0;
  if (wasEnd) p = S.pages.length - 1;
  else if (pos >= 0) S.pages.forEach((pg, i) => { if (pg.kind === 'text' && pg.pos <= pos) p = i; });
  S.page = p - (p % step());
}

// ---- input: keyboard (codes, like config.KEYS) and the standard game pad ----
const KEYMAP = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Space: 'a', KeyZ: 'a', Escape: 'b', KeyX: 'b', Tab: 'select', Enter: 'start'};
const PADMAP = {0: 'a', 1: 'b', 8: 'select', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right'};
addEventListener('keydown', e => {
  const act = KEYMAP[e.code];
  if (!act) return;
  e.preventDefault();
  if (!e.repeat || act === 'left' || act === 'right') act && press(act);
});
const padDown = new Set();
function pollPad() {
  for (const pad of (navigator.getGamepads ? navigator.getGamepads() : [])) {
    if (!pad) continue;
    for (const [b, act] of Object.entries(PADMAP)) {
      const on = !!pad.buttons[b]?.pressed, key = pad.index + ':' + b;
      if (on && !padDown.has(key)) { padDown.add(key); press(act); }
      if (!on) padDown.delete(key);
    }
  }
}
function press(act) {
  if (S.turn) return;   // a page is in the air
  if (act === 'select') { switchLayout(); return; }
  if (S.screen === 'shelf') {
    if (act === 'up') S.pick = (S.pick + BOOKS.length - 1) % BOOKS.length;
    if (act === 'down') S.pick = (S.pick + 1) % BOOKS.length;
    if (act === 'a') openBook(S.pick);
  } else {
    if (act === 'right') turn(+1);
    if (act === 'left') turn(-1);
    if (act === 'b') { S.screen = 'shelf'; S.pick = S.book; }
  }
}

// ---- drawing: the shelf ----
function bookIcon(x, y, b) {
  rect(x, y, 11, 14, b.coverDark);          // back cover / outline
  rect(x + 1, y, 10, 13, b.cover);          // front cover
  rect(x + 1, y + 12, 10, 2, C.paper);      // the page block along the bottom
  rect(x + 1, y + 13, 10, 1, C.edge);
  rect(x + 2, y, 1, 12, b.coverDark);       // the spine's crease
  rect(x + 5, y + 3, 4, 1, '#e8c070');      // a gilt band
}
function drawShelf() {
  rect(0, 0, W, H, C.table);
  rect(8, 8, 304, 224, C.brown);
  rect(10, 10, 300, 220, C.paper);
  text('The bookshelf', 22, 22, C.brown);
  rect(22, 33, 104, 1, C.edge);
  BOOKS.forEach((b, i) => {
    const y = 50 + i * 24;
    if (i === S.pick) text('▶', 14, y, C.ink);
    bookIcon(25, y - 3, b);
    text(b.title, 40, y, C.ink);
  });
  // The chosen book, as the shelf describes it (BOOKS.md's line in italics, the object as Rowan sees it).
  centred(BOOKS[S.pick].about, 34).forEach((row, n) => text(row, 24, 136 + n * LINE, C.foot));
  text('A: open', 24, 212, C.grey);
}

// ---- drawing: the book ----
function paperAt(x, w, spineSide) {
  rect(x, PAGE_Y, w, PAGE_H, C.paper);
  // Shade toward the spine, in three steps (no blending: pixel colours only).
  C.paperShade.forEach((col, n) => {
    const sx = spineSide === 'right' ? x + w - (n + 1) * 2 : spineSide === 'left' ? x + n * 2 : null;
    if (sx !== null) rect(sx, PAGE_Y, 2, PAGE_H, col);
  });
}
function drawPage(pg, area, L, index, total) {
  const tx = area.x + L.margin;
  if (!pg) return;
  if (pg.kind === 'title') {
    const b = BOOKS[S.book];
    const rows = centred(b.title, L.cols);
    const top = 70 - rows.length * 5;
    rows.forEach((r, n) => text(r, area.x + Math.floor((area.w - r.length * G) / 2), top + n * LINE, C.brown));
    const oy = top + rows.length * LINE + 8, mid = area.x + Math.floor(area.w / 2);
    rect(mid - 24, oy, 48, 1, C.brown); rect(mid - 2, oy - 2, 4, 5, C.brown); rect(mid - 1, oy - 1, 2, 3, C.paper);
    return;
  }
  if (pg.kind === 'end') {
    const rows = [...centred('(more chapters to come)', L.cols), '', ...centred('[placeholder of the mock-up: not book text]', L.cols)];
    rows.forEach((r, n) => text(r, area.x + Math.floor((area.w - r.length * G) / 2), 90 + n * LINE, C.grey));
  } else {
    pg.rows.forEach((r, n) => {
      const y = TEXT_Y + n * LINE;
      if (r.ink === C.brown) { text(r.text, area.x + Math.floor((area.w - r.text.length * G) / 2), y, C.brown); return; }
      if (r.cap) text(r.cap, tx, y + 1, C.brown, 2);
      if (r.text) text(r.text, tx + r.col * G, y, r.ink);
    });
  }
  const foot = `${index + 1} / ${total}`;
  text(foot, area.x + Math.floor((area.w - foot.length * G) / 2), FOOT_Y, C.foot);
}
// A turning sheet: blank paper squeezed toward the spine, its rows of text a faint blur, with a shadow on its free edge.
function drawSheet(x, w, freeSide) {
  if (w <= 0) return;
  rect(x, PAGE_Y - 1, w, PAGE_H + 2, C.sheet);
  for (let n = 0; n < ROWS; n++) rect(x + 3, TEXT_Y + 3 + n * LINE, Math.max(0, w - 6), 1, C.sheetLine);
  rect(freeSide === 'right' ? x + w - 1 : x, PAGE_Y - 1, 1, PAGE_H + 2, C.edgeDark);
  ctx.fillStyle = C.shadow;
  ctx.fillRect(freeSide === 'right' ? x + w : x - 3, PAGE_Y, 3, PAGE_H);
}
function drawBook() {
  const b = BOOKS[S.book], L = LAYOUTS[S.layout], total = S.pages.length;
  rect(0, 0, W, H, C.table);
  // The cover, and the stacked page edges: thicker on the side that holds more pages.
  rect(1, 1, 318, 226, b.coverDark);
  rect(2, 2, 316, 224, b.cover);
  const read = S.page / Math.max(1, total - 1), left = Math.round(read * 3), right = 3 - left;
  for (let n = 0; n < left; n++) rect(4 - n, PAGE_Y + 1 + n, 1, PAGE_H, n % 2 ? C.edge : C.edgeDark);
  for (let n = 0; n < right; n++) rect(315 + n, PAGE_Y + 1 + n, 1, PAGE_H, n % 2 ? C.edge : C.edgeDark);

  let shown = S.page, frame = -1, tr = S.turn;
  if (tr) {
    frame = Math.floor((performance.now() - tr.t0) / TURN_MS);
    const frames = L.pages.length === 2 ? 4 : 3;
    if (frame >= frames) { S.page = tr.to; S.turn = tr = null; shown = S.page; frame = -1; }
  }
  if (L.pages.length === 2) {
    const [lp, rp] = L.pages;
    if (!tr) {
      paperAt(lp.x, lp.w, 'right'); drawPage(S.pages[shown], lp, L, shown, total);
      paperAt(rp.x, rp.w, 'left'); drawPage(S.pages[shown + 1], rp, L, shown + 1, total);
    } else {
      // Forward: the right sheet lifts and falls to the left; under it the next right page; the old left page stays until covered.
      const fwd = tr.dir > 0;
      const underL = fwd ? tr.from : tr.to, underR = fwd ? tr.to + 1 : tr.from + 1;
      paperAt(lp.x, lp.w, 'right'); drawPage(S.pages[underL], lp, L, underL, total);
      paperAt(rp.x, rp.w, 'left'); drawPage(S.pages[underR], rp, L, underR, total);
      const frac = [2 / 3, 1 / 3, 1 / 3, 2 / 3][frame];
      const onRight = fwd ? frame < 2 : frame >= 2;
      const w = Math.round(rp.w * frac);
      if (onRight) drawSheet(rp.x, w, 'right'); else drawSheet(lp.x + lp.w - w, w, 'left');
    }
    rect(159, PAGE_Y - 1, 2, PAGE_H + 2, C.edgeDark);   // the spine
  } else {
    const [p] = L.pages;
    if (!tr) { paperAt(p.x, p.w, null); drawPage(S.pages[shown], p, L, shown, total); }
    else {
      // Forward: the page lifts from its right edge and sweeps off to the left, the next page under it. Back: the reverse.
      const fwd = tr.dir > 0, under = fwd ? tr.to : tr.from;
      paperAt(p.x, p.w, null); drawPage(S.pages[under], p, L, under, total);
      const frac = fwd ? [3 / 4, 1 / 2, 1 / 4][frame] : [1 / 4, 1 / 2, 3 / 4][frame];
      drawSheet(p.x, Math.round(p.w * frac), 'right');
    }
  }
  // Below the book: the hint (first view only) and the layout's corner label.
  if (S.page === 0 && !tr) text('B: close   </>: turn', 6, 230, C.tableInk);
  text(L.label, W - 4 - L.label.length * G, 230, C.grey);
  return frame;
}

// ---- scaling: whole steps only, counted in the display's own pixels (gfx/screen.js) ----
function fit() {
  const dpr = devicePixelRatio || 1;
  const scale = Math.max(1, Math.min(Math.floor(innerWidth * dpr / W), Math.floor(innerHeight * dpr / H)));
  cv.style.width = `${W * scale / dpr}px`;
  cv.style.height = `${H * scale / dpr}px`;
  cv.style.left = `${Math.floor((innerWidth * dpr - W * scale) / 2) / dpr}px`;
  cv.style.top = `${Math.floor((innerHeight * dpr - H * scale) / 2) / dpr}px`;
  window.__book && (window.__book.scale = scale);
}
addEventListener('resize', fit);

// ---- the loop, and what the test reads ----
window.__book = {ready: false, error: null};
function frameLoop() {
  pollPad();
  drawnNow = [];
  let turnFrame = -1;
  if (S.screen === 'shelf') drawShelf(); else turnFrame = drawBook();
  Object.assign(window.__book, {
    screen: S.screen, pick: S.pick, book: S.book, layout: S.layout, page: S.page, total: S.pages.length,
    turning: !!S.turn, turnFrame, drawn: drawnNow.slice(),
    pageKinds: S.pages.map(p => p.kind),
  });
  requestAnimationFrame(frameLoop);
}

async function boot() {
  try {
    const [img, data] = await Promise.all([
      new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('font picture did not load')); i.src = FONT_IMG; }),
      fetch(FONT_JSON).then(r => { if (!r.ok) throw new Error('font data did not load'); return r.json(); }),
    ]);
    sheet = img; perRow = data.charsPerRow;
    [...data.chars].forEach((ch, i) => glyphIndex.set(ch, i));
    // Every letter of every book must be in the font (as gfx/text.js insists).
    const all = BOOKS.flatMap(b => [b.title, b.about, ...b.chapters.flatMap(c => [c.title, ...c.paras])]).join('');
    const missing = [...new Set([...all].filter(ch => !glyphIndex.has(ch)))];
    if (missing.length) throw new Error('no letter in the font: ' + missing.join(''));
    window.__book.paginate = (bi, layout) => paginate(BOOKS[bi], LAYOUTS[layout]);
    window.__book.books = BOOKS;
    fit();
    window.__book.ready = true;
    requestAnimationFrame(frameLoop);
  } catch (e) {
    window.__book.error = String(e && e.message || e);
    console.error(e);
  }
}
boot();
