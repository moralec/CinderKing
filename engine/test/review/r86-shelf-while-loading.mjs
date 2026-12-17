// Review 86 (engine audit E2, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the bookshelf while a book loads.
// pages/reader.js opened a book from the shelf with `isShelf = false; loadBookPictures(bookId).then(drawBook)`: no loading flag, no
// catch. B before the pictures arrived drew the shelf, then the open book over it with the shelf's keys gone; a picture that failed
// left the book's keys on the shelf. The mode was pushed only after the first pictures loaded (the walk got the keys meanwhile), and
// a book's pictures loaded one after another. Node, the card's stand-ins (as r29). Run from the build folder.
import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {load, harness} from './_lib.mjs';
const T = harness('r86-shelf-while-loading');
const E = await import(pathToFileURL(path.resolve('test/fixtures/v2-items-card/tests/engine.mjs')).href); const F = E.F;
const R = await load('pages/reader.js');
const settle = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
const withPics = (e) => Object.keys(e.content.pack.texts).filter((k) => (e.content.pack.texts[k].chapters || []).filter((c) => c.pic).length >= 2);
// hold every picture until released; count how many are asked for at once
function holdPictures(e) {
  const orig = e.screen.loadImage.bind(e.screen), held = [];
  let now = 0, most = 0;
  e.screen.loadImage = (k, u) => new Promise((res, rej) => { now++; most = Math.max(most, now); held.push({ go: () => orig(k, u).then((v) => { now--; res(v); }), fail: () => { now--; rej(new Error('404 ' + u)); } }); });
  return { held, most: () => most, releaseAll: async () => { while (held.length) { held.shift().go(); await settle(); } }, failAll: async () => { while (held.length) { held.shift().fail(); await settle(); } } };
}
const shelfShown = (e) => E.texts(e).some((t) => t.str === e.content.texts.book.cursor);
// (a) the mode is pushed before the first picture loads, the walk gets no keys
let e = await E.mkEngine();
const ids = withPics(e);
T.must(ids.length >= 1, 'set-up: a book with two or more pictures (' + ids.length + ')');
const walkKeys = []; e.input.top().press = (k) => walkKeys.push(k);
let h = holdPictures(e);
let p = R.openBook(e, {shelf: ids}); await settle();
e.input.press('down');
T.must(walkKeys.length === 0 && e.input.top().name === 'page:book', `while the shelf's first pictures load the walk gets no keys (walk got ${JSON.stringify(walkKeys)}, top ${e.input.top().name})`);
await h.releaseAll();
// (b) A on the shelf, B before the pictures arrive: the keys are dropped, the book is drawn once, no shelf under it
e.input.press('a'); await settle();
const asked = h.held.length;
T.must(h.most() >= 2 && asked >= 2, `a book's pictures are asked for together (${h.most()} at once)`);
e.input.press('b'); await settle();
await h.releaseAll();
T.must(!shelfShown(e) && e.input.top().name === 'page:book', 'B while the book loads is dropped: the book is open, no shelf drawn under it');
e.input.press('b'); await settle();
T.must(shelfShown(e), 'B in the open book goes back to the shelf');
// (c) a picture that fails: back on the shelf, with the shelf's keys
e.input.press('a'); await settle();
await h.failAll();
T.must(shelfShown(e) && e.input.top().name === 'page:book', 'a book whose picture fails goes back to the shelf');
const before = JSON.stringify(E.texts(e).map((t) => t.str));
e.input.press('down'); await settle();
T.must(JSON.stringify(E.texts(e).map((t) => t.str)) !== before && shelfShown(e), 'and the shelf\'s keys work (Down moves the cursor)');
e.input.press('b'); await p;
T.must(e.input.top().name === 'walk' && e.text.live().length === 0 && e.draw.live().length === 0, 'B closes the shelf and frees everything');
// (d) a book opened directly whose picture fails: rejects, the walk on top
e = await E.mkEngine(); e.screen.loadImage = () => Promise.reject(new Error('404'));
let threw = null; await R.openBook(e, {text: ids[0]}).catch((x) => { threw = x.message; });
T.must(threw && e.input.top().name === 'walk', `a book whose picture fails rejects and leaves the walk on top (got ${threw}, top ${e.input.top().name})`);
T.end();
