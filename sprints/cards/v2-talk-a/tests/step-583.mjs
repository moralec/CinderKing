// step 583 (systems/talk.js): node plans/v2-talk-a/tests/step-583.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-583: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-583: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-a/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const {talkEngine, settle} = await import(pathToFileURL(asset('../tests/talkfix.mjs')).href);
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const {fitPage} = await load('core/textfit.js');
const Tk = await load('systems/talk.js');
must(typeof Tk.createTalk === 'function', 'systems/talk.js must export createTalk');
const {engine, F, L} = await talkEngine(), M = L.measure, hex = F.hex;
const talk = Tk.createTalk(engine);
must(typeof talk.say === 'function' && typeof talk.open === 'function', 'createTalk(engine) returns say() and open()');
must(talk.open() === false, 'open() is false before anything is said');
const texts = () => engine.text.drawn();
const boxes = () => engine.draw.drawn().filter((h) => h.kind === 'box');
// one page of Orwyn's, with his calm face
let done = false; const p = talk.say(['How are you getting on, lad?'], 'orwyn', 'calm').then(() => { done = true; }, (e) => { done = e; });
await settle();
must(done === false, `say() waits for A (it ended at once: ${done})`);
must(talk.open() === true, 'open() is true while the box is shown');
must(engine.input.top() && engine.input.top().name === 'talk', `while the box waits, a mode named 'talk' is on top of engine.input (top: ${engine.input.top() && engine.input.top().name})`);
const fit = fitPage({name: 'Orwyn', text: 'How are you getting on, lad?', replies: [], face: true}, M), top = fit.top, h = fit.height;
const load1 = engine.screen.calls.find((c) => c.kind === 'image');
must(load1 && load1.url === 'assets/portraits/orwyn-calm.png', `the portrait is loaded from the cast's path + '-<mood>.png' (got ${JSON.stringify(load1)})`);
const bx = boxes();
must(bx.length === 2, `the frame is two boxes (a 2 px edge): got ${bx.length}`);
must(bx[0] && bx[0].layer === 'box' && same([bx[0].x, bx[0].y, bx[0].w, bx[0].h], [3, top - 1, 314, h + 2]), `the outer box is at 3, top - 1, 314 x (height + 2), top and height from fitPage (${top}, ${h}) (got ${bx[0] && JSON.stringify([bx[0].x, bx[0].y, bx[0].w, bx[0].h])})`);
must(bx[1] && same([bx[1].x, bx[1].y, bx[1].w, bx[1].h], [4, top, 312, h]), `the inner box is at box.x, top, box.w x height (got ${bx[1] && JSON.stringify([bx[1].x, bx[1].y, bx[1].w, bx[1].h])})`);
must(bx[1] && bx[1].style && hex(bx[1].style.fill) === 0xf8f8e8 && hex(bx[1].style.edge) === 0x203020 && bx[1].style.radius === 4, `the boxes use the layout's fill, edge and radius as numbers (got ${JSON.stringify(bx[1] && bx[1].style)})`);
const rects = engine.draw.drawn().filter((h) => h.kind === 'rect');
must(rects.length === 2 && same([rects[0].x, rects[0].y, rects[0].w, rects[0].h], [8, top + 5, 66, 66]) && hex(rects[0].colour) === 0x203020, `the face's 1 px edge: a rect 8, top + 5, 66 x 66 in the ink (got ${JSON.stringify(rects.map((r) => [r.x, r.y, r.w, r.h, r.colour]))})`);
must(rects[1] && same([rects[1].x, rects[1].y, rects[1].w, rects[1].h], [9, top + 6, 64, 64]) && hex(rects[1].colour) === 0x3a3430, 'the face square: a rect 9, top + 6, 64 x 64 in face.back');
const img = engine.draw.drawn().find((h) => h.kind === 'image');
must(img && img.layer === 'box' && img.x === 9 && img.y === top + 6 && img.key === load1.key, `the portrait is drawn whole at 9, top + 6, on the box layer (got ${img && JSON.stringify([img.key, img.x, img.y, img.layer])})`);
must(same(texts().map((t) => [t.text, t.x, t.y, t.layer]), [['Orwyn', 80, top + 7, 'box'], ['How are you getting on, lad?', 80, top + 18, 'box']]), `the name and the row beside the face at x 80, rows 11 apart from top + 7 (got ${JSON.stringify(texts())})`);
must(engine.text.all.length === 2 && hex(engine.text.all[0].opts.ink) === 0x203020, 'text is written in the layout ink');
const order = engine.draw.all.map((h) => h.kind).join(',');
must(order === 'box,box,rect,rect,image', `drawn back to front: the two boxes, the face edge, the face square, the portrait (got ${order})`);
engine.input.press('up'); engine.input.press('b'); engine.input.press('start'); await settle();
must(done === false && texts().length === 2, 'keys other than A do nothing');
engine.input.press('a'); await settle();
must(done === true, `A on the last page resolves say() (got ${done})`);
must(engine.draw.drawn().length === 0 && texts().length === 0, `when it ends the box is gone: nothing left drawn (left: ${engine.draw.drawn().length} parts, ${texts().length} texts)`);
must(engine.input.top() === null && talk.open() === false, "the 'talk' mode is popped and open() is false");
// two pages: Pella's own words with her happy face (short name), then a narration page (no name, no face)
done = false; engine.screen.calls.length = 0;
const p2 = talk.say(['Bread and a heel of cheese. On the house... this once.', {text: "You eat at the bar. It's good."}], 'pella-thrushcombe', 'happy').then(() => { done = true; }, (e) => { done = e; });
await settle();
must(texts()[0] && texts()[0].text === 'Pella', `the name shown is the cast's short name when it has one (got ${texts()[0] && texts()[0].text})`);
must(engine.screen.calls.some((c) => c.url === 'assets/portraits/pella-thrushcombe-happy.png'), 'the mood picks the portrait file');
const f1 = fitPage({name: 'Pella', text: 'Bread and a heel of cheese. On the house... this once.', replies: [], face: true}, M);
must(same(texts().map((t) => [t.text, t.x, t.y]), f1.rows.map((r, i) => [r.text, 80 + (r.indent ? 8 : 0), f1.top + 7 + i * 11])), `each row of fitPage beside the face; a wrapped row is indented by 8 (got ${JSON.stringify(texts().map((t) => [t.text, t.x, t.y]))})`);
engine.input.press('a'); await settle();
must(done === false, 'A on a page that is not the last turns to the next page');
const f2 = fitPage({name: null, text: "You eat at the bar. It's good.", replies: [], face: false}, M);
must(f2.rows.length === 2 && same(texts().map((t) => [t.text, t.x, t.y]), f2.rows.map((r, i) => [r.text, 12, f2.top + 7 + i * 11])), `a narration page {text}: no name, each sentence a row at wide_x 12 (got ${JSON.stringify(texts().map((t) => [t.text, t.x, t.y]))})`);
must(!engine.draw.drawn().some((h) => h.kind === 'image' || h.kind === 'rect'), 'a narration page has no face');
must(boxes().length === 2 && boxes()[1].y === f2.top && boxes()[1].h === f2.height, `the box is redrawn at the narration page's own height (${f2.height}) (got ${JSON.stringify(boxes().map((b) => [b.y, b.h]))})`);
engine.input.press('a'); await settle();
must(done === true && engine.draw.drawn().length === 0, 'A on the last page ends it');
// many rows: the rows past the face go under it at wide_x
const long = "Rowan, lad. The wind took my things clean across the village: my old oak shield, a moonpetal draught, and a little brass key. The key matters most.";
done = false; talk.say([long], 'orwyn', null).then(() => { done = true; }, (e) => { done = e; }); await settle();
const f3 = fitPage({name: 'Orwyn', text: long, replies: [], face: true}, M);
must(engine.screen.calls.some((c) => c.url === 'assets/portraits/orwyn-calm.png'), 'mood null is the first of the person\'s moods (calm)');
must(f3.rows.length > 6 && same(texts().map((t) => [t.x, t.y]), f3.rows.map((r, i) => [(i < 6 ? 80 : 12) + (r.indent ? 8 : 0), f3.top + 7 + i * 11])), `rows 0 to 5 beside the face at 80, the rest under it at 12 (got ${JSON.stringify(texts().map((t) => [t.x, t.y]))})`);
engine.input.press('a'); await settle();
// a page with no speaker
done = false; talk.say(['Somebody speaks.'], null, null).then(() => { done = true; }, (e) => { done = e; }); await settle();
must(same(texts().map((t) => [t.text, t.x]), [['Somebody speaks.', 12]]) && !engine.draw.drawn().some((h) => h.kind === 'image'), 'who null: no name and no face');
engine.input.press('a'); await settle();
// errors and edges
must(await rejects(talk.say(['Hi.'], 'nobody-here', null), /nobody-here/), 'an unknown who rejects naming it');
must(await rejects(talk.say(['Hi.'], 'orwyn', 'angry'), /angry/), 'a mood the person does not have rejects naming it');
must(await rejects(talk.say([Array(40).fill('A very long sentence goes on.').join(' ')], 'orwyn', null), /fit/), 'a page that does not fit the box even without the face rejects (message says "fit")');
must(talk.open() === false && engine.input.top() === null && engine.draw.drawn().length === 0, 'after a failed say the box is closed, nothing is drawn and the mode is off');
const before = engine.input.log.length; await talk.say([], 'orwyn', null);
must(engine.input.log.length === before, 'say([]) resolves at once and pushes no mode');
// in the browser, with the real drawing layer: the frame, the face and the text where the page says
let st = null;
try {
  st = await B.openStage();
  await st.ev(`const e = __stage.engine; e.talk = (await __stage.use('systems/talk.js')).createTalk(e); __stage.p = e.talk.say(['How are you getting on, lad?'], 'orwyn', 'calm').then(() => 'done'); return true;`);
  await st.wait(400);
  const shot = await st.shot(), face = B.readPng(asset('game/assets/portraits/orwyn-calm.png'));
  let n = 0, m = 0;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (face.at(x, y)[3] > 200) { n++; if (B.near(shot.at(9 + x, top + 6 + y), face.at(x, y), 24)) m++; }
  must(n > 1000 && m >= 0.95 * n, `in the browser the portrait is whole at 9, ${top + 6}: ${m} of ${n} of its pixels match`);
  const ink = [0x20, 0x30, 0x20], paper = [0xf8, 0xf8, 0xe8];
  let e1 = 0, e2 = 0, pp = 0;
  for (let x = 20; x < 300; x += 7) { if (B.near(shot.at(x, top - 1), ink, 30) && B.near(shot.at(x, top), ink, 30)) e1++; if (B.near(shot.at(x, top + h), ink, 30)) e2++; if (B.near(shot.at(x, top + 3), paper, 30)) pp++; }
  must(e1 >= 38 && e2 >= 38 && pp >= 38, `the box has a 2 px ink edge on top (${e1}/40), its bottom edge (${e2}/40), paper inside (${pp}/40)`);
  must(B.near(shot.at(3, top + 30), ink, 30) && B.near(shot.at(4, top + 30), ink, 30) && B.near(shot.at(5, top + 30), paper, 30) && B.near(shot.at(316, top + 30), ink, 30), 'the left edge is x 3-4 and the right edge x 315-316, as in ref-talk.png');
  const tx = await st.ev(`return __stage.engine.text.drawn().map((t) => [t.text, t.x, t.y]);`);
  must(same(tx, [['Orwyn', 80, top + 7], ['How are you getting on, lad?', 80, top + 18]]), `the real text layer reports the rows where the page says (got ${JSON.stringify(tx)})`);
  let dark = 0; for (let y = top + 7; y < top + 15; y++) for (let x = 80; x < 120; x++) if (B.near(shot.at(x, y), ink, 40)) dark++;
  must(dark > 30, `the name's letters are drawn in the ink at 80, ${top + 7} (${dark} ink pixels)`);
  await st.press('Space'); await st.wait(150);
  must(await st.ev(`return await __stage.p;`) === 'done', 'a real Space (A) turns the last page and say() resolves');
  const left = await st.ev(`return __stage.engine.draw.drawn().length + __stage.engine.text.drawn().length;`);
  must(left === 0, `then nothing of the box is left drawn (${left} parts)`);
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (e) { must(false, 'browser: ' + (e && e.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-583: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/talk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-583: systems/talk.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-583' : 'PASS step-583'); process.exit(failed ? 1 : 0);
