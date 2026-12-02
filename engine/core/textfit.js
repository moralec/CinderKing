// core/textfit.js — lay conversation text into rows for the box
// (part 1 of 2; rows() is the sole export for this step)
// (part 2 of 2; fitPage() added below)

/**
 * Lay words of a conversation page out as rows of letters.
 * @param {string} text
 * @param {number} cols      letters in a row beside the face
 * @param {number} colsWide  letters in a row under the face (or with no face)
 * @param {number} besideRows rows that sit beside the face
 * @returns {{text: string, indent: boolean}[]}
 */
export function rows(text, cols, colsWide, besideRows, hang = false) {
  if (!text || text.trim() === '') return [];

  // Split text into sentences using the golden-page pattern
  const sentencePattern = /[^.!?]+[.!?]+["')]*|[^.!?]+$/g;
  // Text with no sentence the pattern can read ("...", "?!") is one piece, as fit.py does; never drop it.
  const pieces = text.match(sentencePattern) || [text];

  // Trim each piece; drop empty ones
  const trimmed = pieces.map(p => p.trim()).filter(p => p.length > 0);
  if (trimmed.length === 0) return [];

  // Join pieces that start with a lower-case letter back to the previous sentence
  const sentences = [];
  for (const piece of trimmed) {
    if (piece[0] >= 'a' && piece[0] <= 'z') {
      if (sentences.length > 0) {
        sentences[sentences.length - 1] += ' ' + piece;
      } else {
        sentences.push(piece);
      }
    } else {
      sentences.push(piece);
    }
  }

  // Lay out each sentence as rows
  const result = [];
  let rowNum = 0; // global row counter (1-based), incremented per row

  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).filter(w => w.length > 0);
    let currentText = '';
    let currentIndent = false;
    let isFirstWord = true;

    for (const word of words) {
      if (currentText === '') {
        // Starting a new row — increment rowNum
        rowNum++;
        const isBeside = rowNum <= besideRows;
        const baseLimit = isBeside ? cols : colsWide;
        const limit = isFirstWord ? baseLimit : (hang ? baseLimit - 1 : baseLimit);

        currentText = word;
        currentIndent = !isFirstWord;
        isFirstWord = false;
      } else {
        // Row has content — try to add the word
        const isBeside = rowNum <= besideRows;
        const baseLimit = isBeside ? cols : colsWide;
        const limit = currentIndent && hang ? baseLimit - 1 : baseLimit;

        if (currentText.length + 1 + word.length <= limit) {
          currentText += ' ' + word;
        } else {
          // Finish current row, start a new (continuation) row
          result.push({ text: currentText, indent: currentIndent && hang });
          rowNum++;
          currentText = word;
          currentIndent = true;
        }
      }
    }

    // Push the last row of the sentence
    if (currentText !== '') {
      result.push({ text: currentText, indent: currentIndent && hang });
    }
  }

  return result;
}

/**
 * Lay a talk page out as at most two flush paragraphs (the author, 29 Nov: "Flush with a gap, but keep all conversations maximum
 * two paragraphs. for longer ones ... we join so its 2x Flowing"). Sentences split as rows() splits them; one sentence is one
 * paragraph, two are one each, three or more are joined into two at the sentence boundary that makes the two closest in letters
 * (the earlier boundary on a tie). Each paragraph flows: words wrap where the row ends, no indent.
 * @param {string} text
 * @param {number} cols      letters in a row beside the face
 * @param {number} colsWide  letters in a row under the face (or with no face)
 * @param {number} besideRows rows that sit beside the face
 * @returns {{text: string, indent: boolean, gap: boolean}[]}  gap: true on the first row of the second paragraph
 */
export function paragraphRows(text, cols, colsWide, besideRows) {
  if (!text || text.trim() === '') return [];
  const pieces = (text.match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g) || [text]).map((p) => p.trim()).filter((p) => p.length > 0);
  if (pieces.length === 0) return [];
  const sentences = [];
  for (const piece of pieces) {
    if (piece[0] >= 'a' && piece[0] <= 'z' && sentences.length > 0) sentences[sentences.length - 1] += ' ' + piece;
    else sentences.push(piece);
  }
  let paragraphs;
  if (sentences.length <= 2) {
    paragraphs = sentences;
  } else {
    const len = (list) => list.join(' ').length;
    let best = 1;
    for (let k = 2; k < sentences.length; k++) {
      const d = Math.abs(len(sentences.slice(0, k)) - len(sentences.slice(k)));
      const b = Math.abs(len(sentences.slice(0, best)) - len(sentences.slice(best)));
      if (d < b) best = k;
    }
    paragraphs = [sentences.slice(0, best).join(' '), sentences.slice(best).join(' ')];
  }
  const result = [];
  paragraphs.forEach((para, p) => {
    let line = '';
    let first = true;
    const limit = () => (result.length < besideRows ? cols : colsWide);
    for (const word of para.split(/\s+/).filter((w) => w.length > 0)) {
      if (line === '') line = word;
      else if (line.length + 1 + word.length <= limit()) line += ' ' + word;
      else {
        result.push({ text: line, indent: false, gap: p > 0 && first });
        first = false;
        line = word;
      }
    }
    if (line !== '') result.push({ text: line, indent: false, gap: p > 0 && first });
  });
  return result;
}

/**
 * Does a conversation page fit inside the talk box?
 * @param {{name: string|null, text: string, replies?: string[], face: boolean}} page
 * @param {{cols_beside: number, cols_wide: number, rows_beside: number, row: number, reply: number, face: number, pad_top: number, pad_bottom: number, pad_replies: number, min_height: number, bottom: number, top_min: number, gap?: number}} measure
 * @returns {{rows: {text: string, indent: boolean, gap?: boolean}[], face: boolean, height: number, top: number, fits: boolean}}
 */
export function fitPage(page, measure) {
  const { name, text, replies, face: pageFace } = page;
  const replyList = replies || [];
  const nReplies = replyList.length;

  // Try drawing with the face first (only if page says it has one)
  const tryDraw = (withFace) => {
    const cols = withFace ? measure.cols_beside : measure.cols_wide;
    const colsWide = measure.cols_wide;
    // With the face, the name (when there is one) takes one of the rows beside it; a nameless page keeps them all.
    const besideRows = withFace ? measure.rows_beside - (name ? 1 : 0) : 0;
    // At most two flush paragraphs, `measure.gap` pixels between them (card V2PG)
    const textRows = paragraphRows(text, cols, colsWide, besideRows);

    // Build result rows: name first, then text rows
    const resultRows = [];
    if (name) {
      resultRows.push({ text: name, indent: false });
    }
    for (const tr of textRows) {
      resultRows.push(tr);
    }

    // head = max(face height when drawn, total result rows × row + gaps)
    const totalRows = resultRows.length;
    const gaps = resultRows.filter((r) => r.gap).length * (measure.gap || 0);
    const head = Math.max(withFace ? measure.face : 0, totalRows * measure.row + gaps);

    // height
    let height;
    if (nReplies > 0) {
      height = measure.pad_top + head + measure.pad_bottom + nReplies * measure.reply + measure.pad_replies;
    } else {
      height = Math.max(measure.min_height, measure.pad_top + head + measure.pad_bottom);
    }

    const top = measure.bottom - height;
    const fits = top >= measure.top_min;

    return { rows: resultRows, face: withFace, height, top, fits };
  };

  // Draw with face if page has one
  if (pageFace) {
    const withFace = tryDraw(true);
    if (withFace.fits) return withFace;
    // Does not fit with face — try without
    const withoutFace = tryDraw(false);
    return withoutFace;
  }

  // No face to begin with
  return tryDraw(false);
}
