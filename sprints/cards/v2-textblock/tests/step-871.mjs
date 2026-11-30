// step 871 (pages/parts.js: textBlock, a heading with its rule and wrapped text): node plans/v2-textblock/tests/step-871.mjs
// Design systems-before-ch1, piece 6 (approved 29 Nov): the part the item card v3 and later screens are drawn with. A fake engine
// records what is written and drawn.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-871: ${msg}`); } };
const J = JSON.stringify, same = (a, b) => J(a) === J(b);
const layouts = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/layouts.json'), 'utf8'));
let made = [];
const handle = (rec) => { made.push(rec); return {destroy() { rec.gone = true; }, set() {}}; };
const engine = {content: {layouts},
  text: {write: (layer, x, y, text, o) => handle({k: 'text', layer, x, y, text, ink: o && o.ink, right: o && o.right}), width: (s) => s.length * 8},
  draw: {rect: (layer, x, y, w, h, c, a) => handle({k: 'rect', layer, x, y, w, h, c, a})}};
try {
  const P = await import(pathToFileURL(path.resolve(process.cwd(), 'pages/parts.js')).href + '?t=' + Date.now());
  must(typeof P.textBlock === 'function', 'pages/parts.js exports textBlock');
  const style = {heading: '#8a2a1c', rule: '#c0604a', ink: '#3a2a1a'};
  const texts = () => made.filter((m) => m.k === 'text');
  // 1. heading, rule, rows: w 80 is 10 letters a row, gap 10, h 52: (52 - 12) / 10 = 4 rows
  made = [];
  let b = P.textBlock(engine, [20, 30, 80, 52], 'Story', 'An old blade, nicked and oiled. It was his father\'s.', {style, gap: 10, layer: 'box'});
  const t = texts();
  must(t[0] && same([t[0].x, t[0].y, t[0].text, t[0].ink, t[0].layer], [20, 30, 'Story', '#8a2a1c', 'box']), `the heading at x, y in style.heading (got ${J(t[0])})`);
  const r = made.find((m) => m.k === 'rect');
  must(r && same([r.x, r.y, r.w, r.h, r.c, r.layer], [20, 38, 80, 1, 0xc0604a, 'box']), `the rule: y + gap - 2, the full width, 1 high, style.rule as a number (got ${J(r)})`);
  const rows = t.slice(1);
  must(same(rows.map((x) => x.text), ['An old', 'blade,', 'nicked and', 'oiled....']), `more than 4 rows: the 4th ends with "..." (cut to 7 letters, trailing spaces gone) (got ${J(rows.map((x) => x.text))})`);
  must(same(rows.map((x) => x.y), [42, 52, 62, 72]) && rows.every((x) => x.x === 20 && x.ink === '#3a2a1a' && x.layer === 'box'), `rows from y + gap + 2, gap apart, at x, in style.ink (got ${J(rows.map((x) => [x.x, x.y, x.ink]))})`);
  must(b.rows === 4 && b.cut === true, `returns rows 4 and cut true (got ${b.rows}, ${b.cut})`);
  b.destroy();
  must(made.every((m) => m.gone), 'destroy() destroys every handle it made');
  // 2. it fits: no "...", cut false; a long word is cut into pieces; \n ends a row; \n\n leaves an empty row
  made = [];
  b = P.textBlock(engine, [0, 0, 80, 100], 'Characteristics', 'Weight 2 lb.\nCost 25 gp.\n\nunbelievablylong', {style, gap: 10});
  const rows2 = texts().slice(1);
  must(same(rows2.map((x) => x.text), ['Weight 2', 'lb.', 'Cost 25', 'gp.', 'unbelievab', 'lylong']), `\\n ends a row, \\n\\n an empty row not written, a long word in 10-letter pieces (got ${J(rows2.map((x) => x.text))})`);
  must(same(rows2.map((x) => x.y), [12, 22, 32, 42, 62, 72]), `the empty row still takes its place (got ${J(rows2.map((x) => x.y))})`);
  must(b.rows === 7 && b.cut === false, `rows 7 (the empty one counted), cut false (got ${b.rows}, ${b.cut})`);
  must(texts().every((x) => x.layer === 'page'), 'the layer is "page" when not given');
  // 3. defaults: no style, no gap; no text
  made = [];
  b = P.textBlock(engine, [0, 0, 160, 60], 'Special features', '');
  must(texts().length === 1 && texts()[0].ink === layouts.parts.ink, `no text: only the heading, in layouts.parts.ink by default (got ${J(texts())})`);
  const r3 = made.find((m) => m.k === 'rect');
  must(r3 && r3.y === layouts.parts.row - 2 && r3.c === parseInt(layouts.parts.ink.slice(1), 16), `the gap defaults to layouts.parts.row (rule at ${r3 && r3.y})`);
  must(b.rows === 0 && b.cut === false, 'rows 0, cut false');
  made = [];
  P.textBlock(engine, [0, 0, 24, 40], 'H', 'abc def', {gap: 10, char: 4});
  must(same(texts().slice(1).map((x) => x.text), ['abc', 'def']), `char sets the letter width: w 24 / char 4 = 6 letters (got ${J(texts().slice(1).map((x) => x.text))})`);
} catch (x) { failed++; console.log(`FAIL step-871: ${x && x.stack || x}`); }
console.log(failed ? 'FAIL step-871' : 'PASS step-871'); process.exit(failed ? 1 : 0);
