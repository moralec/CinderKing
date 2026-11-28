// step 791 (data): node plans/v2-book-reader/tests/step-791.mjs   (in the build folder; exit 0 = pass)
// layouts.book and texts.book become the approved mock-up's numbers, colours and words (dev/book-mock.js), exactly as the asset gives them.
import path from 'node:path'; import fs from 'node:fs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-791: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rd = (rel) => { try { return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8')); } catch (e) { must(false, `${rel} is not valid JSON: ${e.message}`); return null; } };
try {
const want = rd('plans/v2-book-reader/assets/data-791.json');
const lay = rd('data/layouts.json'), texts = rd('data/texts.json');
if (lay) {
  const B = lay.book || {}, W = want['layouts.book'];
  // (28 Nov: Orwyn's library adds books, so the covers may hold more than the asset's three; those three stay as they were)
  const off = Object.keys(W).filter((k) => k === 'covers' ? !Object.keys(W.covers).every((id) => same((B.covers || {})[id], W.covers[id])) : !same(B[k], W[k]));
  must(!off.length, `data/layouts.json "book" is the asset's "layouts.book" (differs at ${off.slice(0, 6).join(', ')})`);
  const extra = Object.keys(B).filter((k) => !(k in W));
  must(!extra.length, `no old key is left in layouts.book (${extra.join(', ')})`);
  must(lay.cover && same(lay.cover.image, [32, 24]) && lay.card && lay.journal && lay.items, 'the other layouts are kept (cover, card, journal, items)');
  const keepL = ["layouts","parts","hud","talk","menu","title","credits","journal","sheet","items","card","shop","book","cover","battle"];
  const lostL = keepL.filter((k) => !(k in lay));
  must(!lostL.length, `no key of data/layouts.json is lost (missing: ${lostL.join(', ')})`);
  must(lay.parts && lay.parts.card && lay.parts.card.fill === '#f8f8e8' && lay.parts.ink === '#203020', 'layouts.parts is kept');
}
if (texts) {
  must(same(texts.book, want['texts.book']), `data/texts.json "book" is the asset's "texts.book" (got ${JSON.stringify(texts.book)})`);
  must(texts.cover !== undefined && texts.items && texts.card && texts.journal, 'the other words of texts.json are kept');
  // every top-level key of texts.json before the card stays (a model once wrote the file anew with only seven keys)
  const keep = ["texts","received","quest_added","level_up","saved","menu","title","credits","shop","nobody_home","save","menu_help","journal","sheet","items","card","book","cover","battle"];
  const lost = keep.filter((k) => !(k in texts));
  must(!lost.length, `no key of data/texts.json is lost (missing: ${lost.join(', ')})`);
}
} catch (x) { failed++; console.log(`FAIL step-791: ${x && x.message}`); }
console.log(failed ? 'FAIL step-791' : 'PASS step-791'); process.exit(failed ? 1 : 0);
