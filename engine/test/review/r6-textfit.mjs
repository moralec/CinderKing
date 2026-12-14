// Review 2 fixes F2, F3 (core/textfit.js). Expected values are tools/story/fit.py's (the game's measure); D6 says fit.py is checked
// against textfit.js. Run from the build folder: node review-tests/r6-textfit.mjs
import fs from 'node:fs'; import {load, harness} from './_lib.mjs';
const T = harness('review-r6-textfit'); const X = await load('core/textfit.js');
const K = JSON.parse(fs.readFileSync('test/fixtures/v2-core-c/assets/measure.json', 'utf8'));
const texts = (p) => p.rows.map(r => r.text);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// F2: text the sentence pattern cannot read is one piece (step 420; fit.py: findall(...) or [said]).
// game/data/world.json: Ulf the Quiet's first line is "...". It vanished.
T.must(eq(X.rows('...', 22, 29, 4), [{text: '...', indent: false}]), `rows("...") is one row (got ${JSON.stringify(X.rows('...', 22, 29, 4))})`);
T.must(eq(texts(X.fitPage({name: 'Ulf', text: '...', replies: [], face: true}, K)), ['Ulf', '...']), 'Ulf\'s "..." page keeps its text row');
T.must(eq(texts(X.fitPage({name: null, text: '?!', replies: [], face: false}, K)), ['?!']), 'narration "?!" keeps its row');
T.must(eq(X.rows('', 22, 29, 4), []) && eq(X.rows('   ', 22, 29, 4), []), 'empty or blank text is still []');
// F3: drawn with the face and no name, all rows_beside rows sit beside the face (step 421: rows_beside - (name ? 1 : 0)).
// The old code gave 0 rows beside the face, so 29-letter rows ran under the 48 px face.
const t = 'Brindlemere has stood by its pond for three hundred years.';
const a = X.fitPage({name: null, text: t, replies: [], face: true}, K);
T.must(eq(texts(a), ['Brindlemere has stood', 'by its pond for three', 'hundred years.']) && a.face === true && a.height === 62,
  `nameless page with a face: rows of 22 beside it (got ${JSON.stringify(texts(a))}, height ${a.height})`);
const b = X.fitPage({name: 'Orwyn', text: t, replies: [], face: true}, K);
T.must(eq(texts(b), ['Orwyn', 'Brindlemere has stood', 'by its pond for three', 'hundred years.']), 'named page with a face unchanged');
const c = X.fitPage({name: null, text: t, replies: [], face: false}, K);
// card V2PG (the author, 29 Nov: "Flush with a gap ... 2x Flowing"): a page's sentences flow in one paragraph, no hanging rows
T.must(eq(texts(c), ['Brindlemere has stood by its', 'pond for three hundred years.']) && c.height === 44,
  `no face: 29 letters a row, flowing (got ${JSON.stringify(texts(c))}, height ${c.height})`);
T.end();
