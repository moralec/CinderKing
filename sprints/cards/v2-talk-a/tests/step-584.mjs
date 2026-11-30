// step 584 (systems/talk.js): node plans/v2-talk-a/tests/step-584.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-584: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-584: ${msg}`); } };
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
const {engine, F, L} = await talkEngine(), M = L.measure, hex = F.hex;
const talk = Tk.createTalk(engine);
must(typeof talk.choose === 'function' && typeof talk.say === 'function', 'createTalk(engine) returns choose() (and keeps say)');
const texts = () => engine.text.drawn();
const ask = 'How are you getting on, lad?', R3 = ['Any idea where they went?', 'Tell me about my father', "I'll keep looking"];
let got; const pick = () => { got = undefined; return talk.choose(ask, R3, 'orwyn', 'calm').then((i) => { got = i; }, (e) => { got = e; }); };
pick(); await settle();
const fit = fitPage({name: 'Orwyn', text: ask, replies: R3, face: true}, M), top = fit.top, head = Math.max(64, fit.rows.length * 11);
must(got === undefined && talk.open() === true && engine.input.top() && engine.input.top().name === 'talk', "choose() waits, open() is true, the 'talk' mode is on top");
const bx = engine.draw.drawn().filter((h) => h.kind === 'box');
must(bx.length === 2 && bx[1].y === top && bx[1].h === fit.height, `the box is the height fitPage gives with the replies (${fit.height}, top ${top}) (got ${JSON.stringify(bx.map((b) => [b.y, b.h]))})`);
must(top === 114 && fit.height === 122, `this is ref-talk.png's page: top 114, height 122 (got ${top}, ${fit.height})`);
const rule = engine.draw.drawn().filter((h) => h.kind === 'rect').find((r) => r.h === 1);
must(rule && same([rule.x, rule.y, rule.w, rule.h], [12, top + 6 + head + 3, 296, 1]) && hex(rule.colour) === 0xa8b0a0, `a rule 12, top + pad_top + head + 3 (${top + 6 + head + 3}), 296 x 1 in rule.ink (got ${rule && JSON.stringify([rule.x, rule.y, rule.w, rule.h, rule.colour])})`);
const ry = (i) => top + 6 + head + 8 + i * 14;
const tx = texts().map((t) => [t.text, t.x, t.y]);
must(same(tx.slice(0, 2), [['Orwyn', 80, top + 7], [ask, 80, top + 18]]), `the ask page is drawn as say draws it (got ${JSON.stringify(tx.slice(0, 2))})`);
must(same(tx.slice(2, 5), R3.map((r, i) => [r, 16, ry(i)])), `the replies at x 16, 14 apart from top + pad_top + head + pad_bottom (${ry(0)}) (got ${JSON.stringify(tx.slice(2, 5))})`);
const cur = () => texts().find((t) => t.text === '▶');
must(cur() && cur().x === 7 && cur().y === ry(0), `the cursor '▶' at x 7 beside the first reply (got ${JSON.stringify(cur())})`);
engine.input.press('down'); await settle();
must(cur() && cur().y === ry(1), `down moves the cursor to the next reply (y ${ry(1)}; got ${cur() && cur().y})`);
engine.input.press('down'); engine.input.press('down'); await settle();
must(cur() && cur().y === ry(0), 'down from the last reply goes back to the first');
engine.input.press('up'); await settle();
must(cur() && cur().y === ry(2), 'up from the first reply goes to the last');
engine.input.press('left'); engine.input.press('start'); await settle();
must(got === undefined && cur().y === ry(2), 'left, right and START do nothing');
engine.input.press('a'); await settle();
must(got === 2, `A picks the reply the cursor is on: resolves 2 (got ${got})`);
must(engine.draw.drawn().length === 0 && texts().length === 0 && engine.input.top() === null && talk.open() === false, 'then the box is gone, the mode popped, open() false');
pick(); await settle(); engine.input.press('a'); await settle();
must(got === 0, `A at once picks the first reply (got ${got})`);
pick(); await settle(); engine.input.press('down'); engine.input.press('b'); await settle();
must(got === 2, `B picks the last reply, wherever the cursor is (got ${got})`);
// a narration ask (a thing's choice), and no ask at all
got = undefined; talk.choose({text: 'Go to sleep?'}, ['Yes', 'Not yet'], null, null).then((i) => { got = i; }, (e) => { got = e; }); await settle();
const fn = fitPage({name: null, text: 'Go to sleep?', replies: ['Yes', 'Not yet'], face: false}, M);
must(same(texts().map((t) => [t.text, t.x, t.y]), [['Go to sleep?', 12, fn.top + 7], ['Yes', 16, fn.top + 6 + 11 + 8], ['Not yet', 16, fn.top + 6 + 11 + 8 + 14], ['▶', 7, fn.top + 6 + 11 + 8]]), `a narration ask: its row at 12, no face, the replies under it (got ${JSON.stringify(texts().map((t) => [t.text, t.x, t.y]))})`);
engine.input.press('b'); await settle();
must(got === 1, 'B on a two-reply choice picks 1');
got = undefined; talk.choose(null, ['Eat', 'Not now'], null, null).then((i) => { got = i; }, (e) => { got = e; }); await settle();
const f0 = fitPage({name: null, text: '', replies: ['Eat', 'Not now'], face: false}, M);
must(engine.draw.drawn().filter((h) => h.kind === 'box')[1].h === f0.height && same(texts().map((t) => t.text), ['Eat', 'Not now', '▶']), `ask null: only the replies (box height ${f0.height}) (got ${JSON.stringify(texts().map((t) => t.text))})`);
engine.input.press('a'); await settle();
must(await rejects(talk.choose(ask, [], 'orwyn', null), /repl/), 'no replies rejects (message says "repl...")');
must(await rejects(talk.choose(ask, ['a', 'b', 'c', 'd', 'e'], 'orwyn', null), /5/), 'more replies than measure.replies_max (4) rejects naming how many');
must(talk.open() === false && engine.input.top() === null, 'after a failed choose the box is closed and the mode off');
// in the browser: ref-talk.png's page, real keys
let st = null;
try {
  st = await B.openStage();
  await st.ev(`const e = __stage.engine; e.talk = (await __stage.use('systems/talk.js')).createTalk(e);
    __stage.p = e.talk.choose(${JSON.stringify(ask)}, ${JSON.stringify(R3)}, 'orwyn', 'calm'); return true;`);
  await st.wait(400);
  const shot = await st.shot(), ref = B.readPng(asset('ref-talk.png'));
  const refAt = (x, y) => ref.at(x * 2 + 1, y * 2 + 1);
  // every pixel of the box but the text rows and the cursor: the frame, the paper, the face, the rule
  const skip = (x, y) => (x >= 76 && y >= 119 && y <= 141) || (x >= 6 && y >= 190 && y <= 230 && x <= 312);
  let n = 0, m = 0;
  for (let y = 113; y <= 236; y++) for (let x = 3; x <= 316; x++) { if (skip(x, y)) continue; n++; if (B.near(shot.at(x, y), refAt(x, y), 24)) m++; }
  must(m >= 0.97 * n, `against ref-talk.png (the approved box), the frame, paper, face square, portrait and rule match: ${m} of ${n} pixels (${(100 * m / n).toFixed(1)}%)`);
  const ink = [0x20, 0x30, 0x20];
  const rowInk = (y0, x0 = 16) => { let k = 0; for (let y = y0; y < y0 + 8; y++) for (let x = x0; x < x0 + 120; x++) if (B.near(shot.at(x, y), ink, 40)) k++; return k; };
  must(rowInk(192) > 40 && rowInk(206) > 40 && rowInk(220) > 40, `the three replies are written at y 192, 206, 220 as in the picture (${rowInk(192)}, ${rowInk(206)}, ${rowInk(220)} ink pixels)`);
  let c0 = 0; for (let y = 192; y < 200; y++) for (let x = 7; x < 15; x++) if (B.near(shot.at(x, y), ink, 40)) c0++;
  must(c0 > 8, `the cursor is drawn beside the first reply (${c0} ink pixels at 7..14, 192..199)`);
  await st.press('ArrowDown'); await st.wait(60); await st.press('ArrowDown'); await st.wait(60);
  const cy = await st.ev(`return __stage.engine.text.drawn().find((t) => t.text === '▶').y;`);
  must(cy === 220, `two real ArrowDown presses move the cursor to the third reply (y 220; got ${cy})`);
  await st.press('Space'); await st.wait(100);
  must(await st.ev(`return await __stage.p;`) === 2, 'a real Space (A) picks it: choose() resolves 2');
  await st.ev(`__stage.p = __stage.engine.talk.choose(null, ['Eat', 'Not now'], null, null); return true;`); await st.wait(200);
  await st.press('Escape'); await st.wait(100);
  must(await st.ev(`return await __stage.p;`) === 1, 'a real Escape (B) picks the last reply');
  must(await st.ev(`return __stage.engine.input.top().name;`) === 'walk', "afterwards the stage's own mode is on top again");
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (e) { must(false, 'browser: ' + (e && e.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-584: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/talk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-584: systems/talk.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-584' : 'PASS step-584'); process.exit(failed ? 1 : 0);
