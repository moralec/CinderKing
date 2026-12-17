// core/words.js: the two little word helpers the pages and systems each kept a copy of (engine audit H4b, 14 Dec).

/** fill('{n} gold', {n: 3}) -> '3 gold': each {key} from v; a key v lacks becomes ''. */
export function fill(s, v) {
  return s.replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? String(v[k]) : ''));
}

/** wrap(text, cols) -> rows of at most cols letters, broken at spaces (a longer word keeps its own row); no empty rows at the end. */
export function wrap(text, cols) {
  const out = [];
  let row = '';
  for (const w of text.split(' ')) {
    if (!row) row = w;
    else if (row.length + 1 + w.length <= cols) row += ' ' + w;
    else { out.push(row); row = w; }
  }
  if (row) out.push(row);
  while (out.length > 0 && out[out.length - 1] === '') out.pop();
  return out;
}
