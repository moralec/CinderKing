// step 872 (systems/talk.js: Rowan's face on the right; the dark game-message box): node plans/v2-looks/tests/step-872.mjs
// The author, 29 Nov (board/designs/message-looks/): a person's face on the left, Rowan's on the right of the same solid box; a
// page with no speaker is one dark box (layouts talk.game), white text, the words in [brackets] yellow, the brackets not drawn.
// The real game; engine.text.write and engine.draw.box are wrapped to record the inks and styles talk.js asks for.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-872: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-872: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
try {
  const L = await g.ev(`return __main.engine.content.layouts.talk`), G = L.game, num = (h) => parseInt(h.slice(1), 16);
  must(G && L.hero_face, 'set-up: data/layouts.json talk.game and talk.hero_face');
  await g.ev(`const e = __main.engine; window.__rec = [];
    const w = e.text.write.bind(e.text), b = e.draw.box.bind(e.draw), im = e.draw.image.bind(e.draw);
    e.text.write = (layer, x, y, t, o) => { if (layer === 'box') __rec.push({k: 'text', x, y, t, ink: o && o.ink}); return w(layer, x, y, t, o); };
    e.draw.box = (layer, x, y, ww, h, s) => { if (layer === 'box') __rec.push({k: 'box', x, y, w: ww, h, fill: s && s.fill, alpha: s && s.alpha}); return b(layer, x, y, ww, h, s); };
    e.draw.image = (layer, key, x, y, o) => { if (layer === 'box') __rec.push({k: 'img', key, x, y}); return im(layer, key, x, y, o); };
    return 1`);
  const show = async (call) => { await g.ev(`__rec.length = 0; window.__r = undefined; ${call}.then((r) => { window.__r = r; }, (e) => { window.__r = 'threw ' + e; }); return 1`); await g.wait(900); return g.ev('return __rec.slice()'); };
  const close = async () => { for (let i = 0; i < 4 && (await g.ev('return window.__r')) === undefined; i++) { await g.press('Space'); await g.wait(400); } };
  // 1. a person: unchanged (face on the left, rows at text_x, cream box)
  let r = await show(`__main.engine.talk.say(['Feel that wind? A big storm is coming, lad.'], 'orwyn', 'happy')`);
  let img = r.find((x) => x.k === 'img');
  must(img && img.x === L.face.x, `a person's face on the left, at x ${L.face.x} (got ${J(img)})`);
  must(r.some((x) => x.k === 'text' && /storm/.test(x.t) && x.x === L.text_x), `a person's rows at text_x ${L.text_x}`);
  must(r.filter((x) => x.k === 'box').every((x) => x.fill === num(L.box.fill)), `a person's box is the cream box (${J(r.filter((x) => x.k === 'box'))})`);
  await close();
  // 2. Rowan: the same box, his face on the right, his rows at wide_x
  r = await show(`__main.engine.talk.say(['Another morning in Brindlemere. Orwyn will be down at the pond already.'], 'rowan', 'calm')`);
  img = r.find((x) => x.k === 'img');
  must(img && img.x === L.hero_face.x, `Rowan's face on the right, at x ${L.hero_face.x} (got ${J(img)})`);
  const rows = r.filter((x) => x.k === 'text');
  must(rows.length >= 2 && rows.every((x) => x.x === L.wide_x || x.x === L.wide_x + L.indent), `Rowan's name and rows start at wide_x ${L.wide_x} (an indented row ${L.indent} further) (got ${J(rows.map((x) => [x.t, x.x]))})`);
  must(r.filter((x) => x.k === 'box').every((x) => x.fill === num(L.box.fill)), 'Rowan\'s box is the same cream box');
  must(rows.every((x) => x.x + x.t.length * 8 <= L.hero_face.x - 1), 'his rows end before his face');
  await close();
  // 3. a game message: the dark box, white text, [bracketed] words yellow, no brackets drawn
  r = await show(`__main.engine.talk.say(['Walk with the [arrow keys], use [A] to interact, and press [START] for options.'])`);
  const boxes = r.filter((x) => x.k === 'box');
  must(boxes.length === 2 && boxes.every((x) => x.fill === num(G.fill) && x.alpha === G.alpha), `the two boxes are the game look (fill ${G.fill}, alpha ${G.alpha}) (got ${J(boxes)})`);
  const t = r.filter((x) => x.k === 'text');
  must(!t.some((x) => /[\[\]]/.test(x.t)), `no bracket is drawn (${J(t.map((x) => x.t))})`);
  const yellow = t.filter((x) => x.ink === num(G.mark) || x.ink === G.mark).map((x) => x.t.trim());
  must(J(yellow) === J(['arrow keys', 'A', 'START']), `the bracketed words are yellow: arrow keys, A, START (got ${J(yellow)})`);
  must(t.filter((x) => !yellow.includes(x.t.trim())).every((x) => x.ink === num(G.ink) || x.ink === G.ink), 'every other piece is white');
  const row0 = t.filter((x) => x.y === Math.min(...t.map((q) => q.y))).sort((a, b) => a.x - b.x);
  const line0 = row0.map((x) => x.t).join('');
  must(row0.every((x, i) => i === 0 || x.x === row0[i - 1].x + row0[i - 1].t.length * 8), `the pieces of a row sit side by side, 8 px a letter (got ${J(row0.map((x) => [x.t, x.x]))})`);
  must(/^Walk with the arrow keys/.test(line0) && row0[0].x === L.wide_x, `the first row reads "Walk with the arrow keys..." from wide_x (got ${J(line0)})`);
  await close();
  // 4. a highlight that runs over two rows; and an ask with no speaker: rule, replies and cursor white
  r = await show(`__main.engine.talk.say(['Rowan received [an old brass key with a ribbon tied through its bow, and a little note].'])`);
  const t4 = r.filter((x) => x.k === 'text'), ys = [...new Set(t4.map((x) => x.y))];
  must(ys.length >= 2, 'set-up: the line takes two rows');
  must(ys.length >= 2 && t4.some((x) => x.y === ys[0] && (x.ink === num(G.mark) || x.ink === G.mark)) && t4.some((x) => x.y === ys[1] && (x.ink === num(G.mark) || x.ink === G.mark)), `a highlight that wraps is yellow on both rows (${J(t4.map((x) => [x.t, x.y, x.ink]))})`);
  await close();
  r = await show(`__main.engine.talk.choose(null, ['Yes', 'Not yet'])`);
  const t5 = r.filter((x) => x.k === 'text');
  must(t5.length >= 3 && t5.every((x) => x.ink === num(G.ink) || x.ink === G.ink), `replies and cursor of a no-speaker choice are white (got ${J(t5.map((x) => [x.t, x.ink]))})`);
  await g.press('Space'); await g.wait(500);
  // 5. a speaker's line keeps its brackets and the cream box
  r = await show(`__main.engine.talk.say(['I said [maybe].'], 'rowan', 'calm')`);
  must(r.some((x) => x.k === 'text' && x.t.includes('[maybe]')), 'brackets in a speaker\'s line are left as they are');
  await close();
  must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { failed++; console.log(`FAIL step-872: ${x && x.stack || x}`); }
clearTimeout(dog); await g.close();
console.log(failed ? 'FAIL step-872' : 'PASS step-872'); process.exit(failed ? 1 : 0);
