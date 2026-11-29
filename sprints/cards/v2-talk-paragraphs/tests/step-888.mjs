// step 888 (core/textfit.js, systems/talk.js: at most two flush paragraphs with a gap): node plans/v2-talk-paragraphs/tests/step-888.mjs
// (in the build folder; exit 0 = pass). The author, 29 Nov: "lets move to Flush with a gap, but keep all conversations maximum two
// paragraphs. for longer ones e.g mabel fenn, we join so its 2x Flowing". A talk page is at most two paragraphs: one sentence is one,
// two are one each, three or more are joined into two at the sentence boundary that makes them closest in letters (the earlier on a
// tie). Each paragraph flows with no indent; `talk.measure.gap` pixels sit between the two. rows() is unchanged (the menu uses it).
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-888: ${msg}`); } };
const J = (x) => JSON.stringify(x);
const dog = setTimeout(() => { console.log('FAIL step-888: the test froze (a say never settled)'); process.exit(1); }, 20000);
try {
  for (const f of ['core/textfit.js', 'systems/talk.js']) {
    const src = fs.readFileSync(path.resolve(process.cwd(), f), 'utf8');
    must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), `${f}: named exports only, no Phaser, window or document (not even in a comment)`);
  }
  const X = await import(pathToFileURL(path.resolve(process.cwd(), 'core/textfit.js')).href + '?t=' + Date.now());
  must(typeof X.paragraphRows === 'function', 'core/textfit.js exports paragraphRows(text, cols, colsWide, besideRows)');
  const P = X.paragraphRows || (() => []);
  const T = (rs) => rs.map((r) => r.text), G = (rs) => rs.map((r) => !!r.gap);

  // 1. rows() is as it was: sentence per row, hanging rows when asked (pages/menu.js and the reader use it)
  must(J(X.rows('Not one of mine, dear. Toys do not sell at all, no.', 12, 12, 0, true)) ===
    J([{ text: 'Not one of', indent: false }, { text: 'mine, dear.', indent: true }, { text: 'Toys do not', indent: false }, { text: 'sell at', indent: true }, { text: 'all, no.', indent: true }]),
    `rows() unchanged (got ${J(X.rows('Not one of mine, dear. Toys do not sell at all, no.', 12, 12, 0, true))})`);

  // 2. one sentence: one paragraph, flowing, no gap, no indent
  const oneB = P('Another morning in Brindlemere, and Orwyn will be at the pond.', 28, 37, 6);
  must(J(T(oneB)) === J(['Another morning in', 'Brindlemere, and Orwyn will', 'be at the pond.']), `one sentence flows in rows of 28 (got ${J(T(oneB))})`);
  must(oneB.every((r) => r.indent === false && !r.gap), `one sentence: no indent, no gap (got ${J(oneB)})`);

  // 3. two sentences: a paragraph each; the gap on the first row of the second
  const two = P('Another morning in Brindlemere. Orwyn will be down at the pond already.', 28, 37, 6);
  must(J(T(two)) === J(['Another morning in', 'Brindlemere.', 'Orwyn will be down at the', 'pond already.']), `two sentences, a paragraph each (got ${J(T(two))})`);
  must(J(G(two)) === J([false, false, true, false]), `the gap on the second paragraph's first row only (got ${J(G(two))})`);
  must(two.every((r) => r.indent === false), 'no row is indented');

  // 4. four sentences (Mabel's): two paragraphs, split where the letters are closest (22+1+16=39 | 27+1+28=56 vs 61 | 28 vs 89 | ...)
  const mabel = "Not one of mine, dear. Toys don't sell. That's old carving, though. Pella's gran did work like that.";
  const m = P(mabel, 28, 37, 6);
  must(J(T(m)) === J(["Not one of mine, dear. Toys", "don't sell.", "That's old carving, though.", "Pella's gran did work like", 'that.']),
    `Mabel's four sentences make two flowing paragraphs (got ${J(T(m))})`);
  must(J(G(m)) === J([false, false, true, false, false]), `one gap, before "That's old carving" (got ${J(G(m))})`);
  // closest letters: "Ab. C(22). Def." -> 3 | 28 (25 apart) or 27 | 4 (23 apart): the second boundary
  const k = P('Ab. Cccccccccccccccccccccc. Def.', 37, 37, 0);
  must(J(T(k)) === J(['Ab. Cccccccccccccccccccccc.', 'Def.']), `the boundary with the closest letter counts (got ${J(T(k))})`);
  // a tie takes the earlier boundary: "Aa. Bb. Cc. Dd." -> 3 | 11 or 7 | 7 (k=2) or 11 | 3: k=2
  must(J(T(P('Aa. Bb. Cc. Dd.', 37, 37, 0))) === J(['Aa. Bb.', 'Cc. Dd.']), `"Aa. Bb. Cc. Dd." splits in the middle (got ${J(T(P('Aa. Bb. Cc. Dd.', 37, 37, 0)))})`);
  must(J(T(P('Aaa. Bb. Cc.', 37, 37, 0))) === J(['Aaa.', 'Bb. Cc.']), `a tie (4 | 6 and 8 | 3: 2 vs 5) takes the closest, here the first (got ${J(T(P('Aaa. Bb. Cc.', 37, 37, 0)))})`);
  must(J(T(P('Ab. Cd. Ef.', 37, 37, 0))) === J(['Ab.', 'Cd. Ef.']), `an exact tie (3 | 7 and 7 | 3) takes the earlier boundary (got ${J(T(P('Ab. Cd. Ef.', 37, 37, 0)))})`);
  // a piece that starts lower-case stays with the sentence before (as rows() does): two sentences, not three
  const low = P('On the house... this once. Go on.', 37, 37, 0);
  must(J(T(low)) === J(['On the house... this once.', 'Go on.']) && J(G(low)) === J([false, true]), `"... this once" stays one sentence (got ${J(low)})`);
  // the rows beside the face keep their width; the rows under it the wide one
  const w = P('Aaaa bbbb cccc dddd eeee ffff gggg hhhh.', 9, 20, 2);
  must(J(T(w)) === J(['Aaaa bbbb', 'cccc dddd', 'eeee ffff gggg hhhh.']), `rows beside the face at cols, the rest at colsWide (got ${J(T(w))})`);
  must(J(P('', 28, 37, 6)) === '[]' && J(P('   ', 28, 37, 6)) === '[]', 'empty text is []');
  must(J(T(P('...', 28, 37, 6))) === J(['...']), 'text the pattern cannot read is one row');

  // 5. fitPage: the paragraphs, and the gap in the height
  const meas = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/layouts.json'), 'utf8')).talk.measure;
  const M = { ...meas, gap: 7 };
  const f = X.fitPage({ name: 'Mabel', text: mabel, replies: [], face: true }, M);
  must(J(T(f.rows)) === J(['Mabel', ...T(m)]), `fitPage: the name, then the paragraphs (got ${J(T(f.rows))})`);
  const head = Math.max(M.face, 6 * M.row + 7);
  must(f.height === Math.max(M.min_height, M.pad_top + head + M.pad_bottom), `fitPage: the head counts the gap (height ${f.height}, wanted ${Math.max(M.min_height, M.pad_top + head + M.pad_bottom)})`);
  const f0 = X.fitPage({ name: 'Mabel', text: mabel, replies: [], face: true }, { ...meas, gap: undefined });
  must(f0.height === Math.max(M.min_height, M.pad_top + Math.max(M.face, 6 * M.row) + M.pad_bottom), `fitPage: no gap in the data, no gap pixels (height ${f0.height})`);

  // 6. the box (systems/talk.js): rows `row` apart, `gap` more before the second paragraph, every row at one x; replies below it
  const { mkEngine, F } = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-talk-paragraphs/tests/engine.mjs')).href);
  const { createTalk } = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/talk.js')).href + '?t=' + Date.now());
  const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
  const boxTexts = (e) => e.text.live().filter((h) => h.visible && h.layer === 'box' && h.str.trim() !== '').map((h) => ({ s: h.str, x: h.x, y: h.y }));
  const L = (e) => e.content.layouts.talk;
  {
    const e = await mkEngine(); delete e.clock; L(e).measure.gap = 7; delete L(e).measure.stick_ms;
    const t = createTalk(e);
    let done = false; t.say([mabel], 'mabel-fenn').then(() => { done = true; }, (x) => { must(false, `say threw: ${x && x.message}`); done = true; });
    await flush();
    const tx = boxTexts(e), rowsAt = T(m).map((s) => tx.find((h) => h.s === s));
    must(rowsAt.every(Boolean), `every row of Mabel's page is drawn (drawn ${J(tx.map((h) => h.s))})`);
    if (rowsAt.every(Boolean)) {
      const R = L(e).measure.row, dy = rowsAt.slice(1).map((h, i) => h.y - rowsAt[i].y);
      must(J(dy) === J([R, R + 7, R, R]), `rows ${R} apart and ${R + 7} before the second paragraph (got ${J(dy)})`);
      must(new Set(rowsAt.map((h) => h.x)).size === 1, `every row at one x: no indent (got ${J(rowsAt.map((h) => h.x))})`);
    }
    e.input.press('a'); await flush();
    must(done, 'A closes the page');
  }
  {
    // a game message (no speaker): the same paragraphs and gap
    const e = await mkEngine(); delete e.clock; L(e).measure.gap = 7; delete L(e).measure.stick_ms;
    const t = createTalk(e);
    let done = false; t.say(['Barrels hold things. Search them with [A]. Crates too.'], null).then(() => { done = true; }, (x) => { must(false, `game message threw: ${x && x.message}`); done = true; });
    await flush();
    const tx = boxTexts(e).sort((a, b) => a.y - b.y || a.x - b.x);
    const ys = [...new Set(tx.map((h) => h.y))];
    must(ys.length === 2 && ys[1] - ys[0] === L(e).measure.row + 7, `a game message: two paragraphs, a gap between (rows at ${J(ys)}, ${J(tx.map((h) => h.s))})`);
    e.input.press('a'); await flush();
    must(done, 'A closes the game message');
  }
  {
    // replies sit under the head, gap included: the first reply at top + pad_top + head + pad_bottom
    const e = await mkEngine(); delete e.clock; L(e).measure.gap = 7; delete L(e).measure.stick_ms;
    const t = createTalk(e);
    const text = 'Aaaa. Bbbb. Cccc. Dddd. Eeee. Ffff. Gggg.';
    const p = t.choose(text, ['Yes', 'No'], 'mabel-fenn');
    await flush();
    const tx = boxTexts(e), yes = tx.find((h) => h.s === 'Yes'), first = tx.find((h) => h.s.startsWith('Aaaa'));
    const fit = X.fitPage({ name: 'Mabel', text, replies: ['Yes', 'No'], face: true }, { ...L(e).measure, gap: 7 });
    const M2 = L(e).measure, rowsN = fit.rows.length;
    const headH = Math.max(fit.face ? M2.face : 0, rowsN * M2.row + 7);
    must(yes && yes.y === fit.top + M2.pad_top + headH + M2.pad_bottom, `the first reply under the head with the gap (at ${yes && yes.y}, wanted ${fit.top + M2.pad_top + headH + M2.pad_bottom})`);
    must(!!first, `the page's first row is drawn (${J(tx.map((h) => h.s))})`);
    e.input.press('a'); await flush(); await p.catch(() => {});
  }
} catch (err) { failed++; console.log(`FAIL step-888: ${err && err.stack || err}`); }
clearTimeout(dog);
if (failed) { console.log(`FAIL step-888 (${failed})`); process.exit(1); }
console.log('PASS step-888'); process.exit(0);
