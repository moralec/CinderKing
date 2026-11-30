// step 862 (pages/reader.js: a book opened from the shelf loads its own pictures): node plans/v2-book-pics/tests/step-862.mjs (build folder; exit 0 = pass)
// The real game, headless Chromium. The shelf page loads the pictures of the first book only (cursor 0); a later book with pictures
// (book 2 since 28 Nov) then throws `unknown key: "book:assets/books/greenway.png"` and its pages draw nothing. A on the shelf must
// load the chosen book's pictures before drawing it.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-862: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-862: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
try {
  await g.ev(`const e = __main.engine; const P = await import('/pages/reader.js'); Object.assign(e.pages, P); window.__P = P; return 1`);
  const two = await g.ev(`const t = __main.engine.content.pack.texts; return Object.keys(t).filter((id) => t[id].chapters.some((c) => c.pic)).slice(0, 2)`);
  must(two.length === 2, `set-up: two books with pictures in the pack (got ${JSON.stringify(two)})`);
  const pic = await g.ev(`return __main.engine.content.pack.texts['${two[1]}'].chapters.find((c) => c.pic).pic.src`);
  const err0 = g.errors.length;
  await g.ev(`window.__d = false; __P.openBook(__main.engine, {shelf: ${JSON.stringify(two)}}).then(() => { window.__d = true; }); return 1`);
  await g.wait(700);
  await g.press('ArrowDown'); await g.wait(200); await g.press('Space'); await g.wait(1200);
  must(await g.ev(`return __main.engine.screen.has('book:${pic}')`), `A on the second book loads its pictures ("book:${pic}")`);
  for (let i = 0; i < 4; i++) { await g.press('ArrowRight'); await g.wait(400); }
  const errs = g.errors.slice(err0).filter((e) => /unknown key/.test(e));
  must(!errs.length, `no "unknown key" while its pages turn (got ${JSON.stringify(errs.slice(0, 2))})`);
  await g.press('Escape'); await g.wait(500);
  const texts = await g.texts();
  must(texts.includes('The bookshelf'), `B goes back to the shelf (texts ${JSON.stringify(texts.slice(0, 4))})`);
  await g.press('Escape'); await g.wait(500);
  must(await g.ev('return window.__d') === true, 'B again closes the shelf');
} catch (x) { failed++; console.log(`FAIL step-862: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-862' : 'PASS step-862'); process.exit(failed ? 1 : 0);
