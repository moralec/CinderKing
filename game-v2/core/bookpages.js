// core/bookpages.js — pure, named exports only (D0)
// chapter rows for the book reader (step 792)

/** Wrap *str*'s words into rows of at most *cols* letters. */
function centred(str, cols) {
  const words = str.split(' ');
  const rows = [];
  let row = '';
  for (const word of words) {
    if (row === '') {
      row = word;
    } else if (row.length + 1 + word.length <= cols) {
      row += ' ' + word;
    } else {
      rows.push(row);
      row = word;
    }
  }
  if (row !== '') rows.push(row);
  return rows;
}

/** Wrap *words* into rows. *firstRoom* for the first *firstN* rows, *laterRoom* for the rest. */
function _wrap(words, firstRoom, laterRoom, firstN) {
  const rows = [];
  let row = '';
  let ri = 0;
  for (const word of words) {
    const room = ri < (firstN || 1) ? firstRoom : laterRoom;
    if (row === '') {
      row = word;
    } else if (row.length + 1 + word.length <= room) {
      row += ' ' + word;
    } else {
      rows.push(row);
      row = word;
      ri++;
    }
  }
  if (row !== '') rows.push(row);
  return rows;
}

/** A chapter as the rows the book prints. */
function chapterRows(ch, L) {
  if (!ch.paras || ch.paras.length === 0) {
    throw new Error(ch.title + ' has no paragraphs');
  }

  const rows = [];

  // 1. Title rows
  const titleRows = centred(ch.title, L.cols);
  for (const t of titleRows) {
    rows.push({ text: t, col: 0, title: true, cap: null });
  }

  // 2. Blank row
  rows.push({ text: '', col: 0, title: false, cap: null });

  // 3. First paragraph with drop capital
  const p0 = ch.paras[0];
  const cap = p0[0];
  const rest = p0.slice(1);
  let restWords = rest.split(' ');
  // Empty first word means the row starts with a space (e.g. "A broken" -> " broken")
  if (restWords[0] === '' && restWords.length > 1) {
    restWords[1] = ' ' + restWords[1];
    restWords.shift();
  }
  const capRows = _wrap(restWords, L.cols - L.cap_cols, L.cols, 2);
  for (let i = 0; i < capRows.length; i++) {
    rows.push({
      text: capRows[i],
      col: i < 2 ? L.cap_cols : 0,
      title: false,
      cap: i === 0 ? cap : null,
    });
  }

  // 4. Later paragraphs
  for (let pi = 1; pi < ch.paras.length; pi++) {
    const p = ch.paras[pi];
    const words = p.split(' ');
    const paraRows = _wrap(words, L.cols - L.indent, L.cols, 1);
    for (let i = 0; i < paraRows.length; i++) {
      rows.push({
        text: paraRows[i],
        col: i === 0 ? L.indent : 0,
        title: false,
        cap: null,
      });
    }
  }

  return rows;
}

/** Check if a book has any chapter with a `pic` key. */
function _hasPictures(book) {
  return book.chapters.some(function (ch) { return 'pic' in ch; });
}

/** Split *rows* into chunks of *maxRows*. */
function _splitRows(rows, maxRows) {
  const pages = [];
  for (let i = 0; i < rows.length; i += maxRows) {
    pages.push(rows.slice(i, i + maxRows));
  }
  return pages;
}

/** Paginate a book: a list of pages for the two-page spread view. */
function paginate(book, L) {
  if (!book.chapters || book.chapters.length === 0) {
    throw new Error(book.title + ' has no chapters');
  }

  const pages = [];
  const hasPic = _hasPictures(book);

  // 1. Front matter
  if (hasPic) {
    pages.push({ kind: 'endpaper', ch: null, rows: [] });
    pages.push({ kind: 'title', ch: null, rows: [] });
  } else {
    pages.push({ kind: 'title', ch: null, rows: [] });
  }

  // 2. Chapters
  for (let ci = 0; ci < book.chapters.length; ci++) {
    const ch = book.chapters[ci];

    // With pictures: blank right page if next page would be right (odd page count)
    if (hasPic && pages.length % 2 === 1) {
      pages.push({ kind: 'blank', ch: ci, rows: [] });
    }

    // Picture page (always left page)
    if (hasPic) {
      pages.push({ kind: 'pic', ch: ci, rows: [] });
    }

    // Text pages for this chapter
    const chRows = chapterRows(ch, L);
    const chunks = _splitRows(chRows, L.rows);
    for (const chunk of chunks) {
      pages.push({ kind: 'text', ch: ci, rows: chunk });
    }
  }

  // 3. End
  pages.push({ kind: 'end', ch: null, rows: [] });

  return pages;
}

export { centred, chapterRows, paginate };
