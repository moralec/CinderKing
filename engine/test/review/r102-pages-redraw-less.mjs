// Review 102 (engine audit F11, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): pages redraw only what changed.
// (a) The book: each of the five frames of a page turn paginated the whole book again and drew the whole spread again; now the
// book is paginated once and the turn's middle frames draw only the sheet and the spine. (b) The item screen made every slot,
// count and icon again on every arrow press; now an arrow moves only the ring. Node, the card's stand-ins (as r86), the
// game's own clock on a hand-moved time. Run from the build folder.
import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {load, harness} from './_lib.mjs';
const T = harness('r102-pages-redraw-less');
const E = await import(pathToFileURL(path.resolve('test/fixtures/v2-items-card/tests/engine.mjs')).href); const F = E.F;
const R = await load('pages/reader.js');
const {makeClock} = await load('core/clock.js');
const e = await E.mkEngine();
const hc = F.handClock(makeClock); e.clock = hc.clock;
const texts = e.content.pack.texts;
const id = Object.keys(texts).filter((k) => (texts[k].chapters || []).length).sort((a, b) => JSON.stringify(texts[b]).length - JSON.stringify(texts[a]).length)[0];
// count how often the book's chapters are read (paginate reads them)
let reads = 0; const real = texts[id];
texts[id] = new Proxy(real, {get(t, k) { if (k === 'chapters') reads++; return t[k]; }});
let made = 0; const rc = e.draw.rect, tw = e.text.write;
e.draw.rect = (...a) => { made++; return rc(...a); }; e.text.write = (...a) => { made++; return tw(...a); };
const p = R.openBook(e, {text: id});
for (let i = 0; i < 12; i++) await F.flush();
const L = e.content.layouts.book;
e.input.press('right'); for (let i = 0; i < 5; i++) await F.flush();   // to the second spread, so the next is a plain one
for (let f = 0; f < 6; f++) await hc.advance(L.turn_ms);
made = 0; e.input.press('right'); for (let i = 0; i < 5; i++) await F.flush();
const spread = made;   // the turn's first frame: the whole spread and the sheet
made = 0; reads = 0;
for (let f = 0; f < 6; f++) await hc.advance(L.turn_ms);
T.must(spread > 20, `set-up: a spread draws many things (${spread}, book ${id})`);
T.must(made < spread * 2.5, `the rest of the turn draws the sheet and the new spread, not the whole spread every frame (${made} after the first frame's ${spread})`);
T.must(reads === 0, `the book is not paginated again while its pages turn (its chapters read ${reads} times)`);
e.input.press('b'); for (let i = 0; i < 5; i++) await F.flush();
e.input.press('b'); await Promise.race([p, hc.run(p)]);
texts[id] = real;
e.draw.rect = rc; e.text.write = tw;
// (b) the item screen: five arrows over a full grid make no slot again
const IS = await load('pages/itemscreen.js');
const e2 = await E.mkEngine();
let boxes = 0; const bx = e2.draw.box;
e2.draw.box = (...a) => { boxes++; return bx(...a); };
const things = Array.from({length: 9}, (_, k) => ({id: 'thing-' + k, count: k + 1}));
const q = IS.openItemScreen(e2, {title: 'Test', things: () => things, strip: (t) => [t.id, ''], action: () => null});
for (let i = 0; i < 5; i++) await F.flush();
const first = boxes; boxes = 0;
for (const k of ['right', 'right', 'down', 'left', 'up']) { e2.input.press(k); for (let i = 0; i < 3; i++) await F.flush(); }
T.must(first >= 9, `set-up: the grid drew its slots (${first})`);
T.must(boxes === 0, `five arrows make no slot again, only the ring moves (${boxes} boxes)`);
e2.input.press('b'); await q;
// (c) the list goes straight to a row
const PA = await load('pages/parts.js');
const e3 = await E.mkEngine();
let writes = 0; const w3 = e3.text.write;
const l = PA.list(e3, [10, 10, 100, 120], ['a', 'b', 'c', 'd', 'e', 'f'], {gap: 12});
e3.text.write = (...a) => { writes++; return w3(...a); };
T.must(typeof l.setIndex === 'function', 'the list has setIndex');
if (l.setIndex) { l.setIndex(4); T.must(l.index() === 4 && writes <= 8, `setIndex(4): on row 4, the list written once (${l.index()}, ${writes} writes)`); }
l.destroy();
T.end();
