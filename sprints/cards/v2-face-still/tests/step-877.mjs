// step 877 (systems/talk.js: the face holds still through a conversation): node plans/v2-face-still/tests/step-877.mjs (build folder)
// The author, 29 Nov: "make sure the character pictures (when they speak) don't move around every screen."
// With layouts talk.measure.stick_ms set, the box keeps its top through a conversation: a say measures all its pages first and draws
// them all at the tallest one's top; a say or choose that opens within stick_ms of the last box closing keeps that top or grows taller
// (never shorter); one that opens later starts afresh. The face is drawn at top + face.y, so it holds still. Self-contained.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-877: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-877: no answer in 150 s'); process.exit(1); }, 150000);
const g = await openReal();
const LONG = 'Gran carved her. She said a lady knight slept at the old waystation once, on her way south, the year after the fire, and that she carried a sword with no edge left on it and a shield she would not put down, even to eat.';
const SHORT = 'Morning, Rowan.';
try {
  await g.ev(`const e = __main.engine; e.content.layouts.talk.measure.stick_ms = 400; window.__faces = []; const im = e.draw.image.bind(e.draw);
    e.draw.image = (layer, key, x, y, ...r) => { if (layer === 'box' && String(key).startsWith('face:')) __faces.push(y); return im(layer, key, x, y, ...r); }; return 1`);
  // run a call, pressing A until it resolves; the face tops drawn, in order
  const run = async (call, presses = 8) => {
    await g.ev(`__faces.length = 0; window.__r = undefined; (${call}).then((r) => { window.__r = 'ok'; }, (e) => { window.__r = 'threw ' + e; }); return 1`);
    await g.wait(900);
    for (let i = 0; i < presses && (await g.ev('return window.__r')) === undefined; i++) { await g.press('Space'); await g.wait(500); }
    return { faces: await g.ev('return __faces.slice()'), r: await g.ev('return window.__r') };
  };
  const P = `'pella-thrushcombe'`;
  // a lone short page: where the face sits in a short box
  let o = await run(`__main.engine.talk.say([${JSON.stringify(SHORT)}], ${P})`);
  must(o.r === 'ok' && o.faces.length === 1, `set-up: a short page draws one face (${JSON.stringify(o)})`);
  const shortY = o.faces[0];
  await g.wait(1200);
  // one say: a long page then a short one: the face holds still
  o = await run(`__main.engine.talk.say([${JSON.stringify(LONG)}, ${JSON.stringify(SHORT)}], ${P})`);
  must(o.r === 'ok' && o.faces.length === 2, `set-up: two pages, two faces (${JSON.stringify(o)})`);
  must(o.faces.length === 2 && o.faces[0] === o.faces[1], `long page then short page in one say: the face holds still (tops ${o.faces})`);
  must(o.faces[0] < shortY, `the long page's box is taller than a short one's (face ${o.faces[0]} above ${shortY})`);
  // short page first, long page second: the face holds still too (the say measured both first)
  await g.wait(1200);
  o = await run(`__main.engine.talk.say([${JSON.stringify(SHORT)}, ${JSON.stringify(LONG)}], ${P})`);
  must(o.faces.length === 2 && o.faces[0] === o.faces[1], `short page then long page in one say: the face holds still (tops ${o.faces})`);
  // a conversation: the replies, then an answer right after: the face holds still
  await g.wait(1200);
  o = await run(`__main.engine.talk.choose(${JSON.stringify(SHORT)}, ['Anything to eat?', 'Rats?', 'Orwyn?', 'See you'], ${P}).then(() => __main.engine.talk.say([${JSON.stringify(SHORT)}], ${P}))`);
  must(o.r === 'ok' && o.faces.length === 2, `set-up: replies then an answer (${JSON.stringify(o)})`);
  must(o.faces.length === 2 && o.faces[0] === o.faces[1], `replies, then a short answer right after: the face holds still (tops ${o.faces})`);
  // later, a fresh box: back to the short box's place
  await g.wait(1500);
  o = await run(`__main.engine.talk.say([${JSON.stringify(SHORT)}], ${P})`);
  must(o.faces.length === 1 && o.faces[0] === shortY, `a new conversation later starts afresh: the face is back at ${shortY} (got ${o.faces})`);
  // without stick_ms the box sizes each page as today
  await g.wait(1200);
  await g.ev(`delete __main.engine.content.layouts.talk.measure.stick_ms; return 1`);
  o = await run(`__main.engine.talk.say([${JSON.stringify(LONG)}, ${JSON.stringify(SHORT)}], ${P})`);
  must(o.faces.length === 2 && o.faces[1] === shortY, `no stick_ms: each page sized as today (tops ${o.faces}, short ${shortY})`);
  must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { must(false, `threw: ${x && x.stack || x}`); }
clearTimeout(dog); await g.close();
console.log(failed ? 'FAIL step-877' : 'PASS step-877'); process.exit(failed ? 1 : 0);
