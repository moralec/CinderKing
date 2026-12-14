// Review 6: pages/reader.js on the card's engine (Node stand-ins, real core files). (Its shop part went with pages/shop.js, removed
// by engine audit H1, 14 Dec: no story opened it.)
// Reader: B in a chapter goes back with the cursor on that chapter; the cover pushes its mode before its picture loads (the map's walk
// mode got the arrows meanwhile).
// Updated for card V2IC (27 Nov): the shop's second line no longer says what a ware changes (the item card does), and A on a ware
// opens the item card, A on the card buys; on the build folder's own data (test/fixtures/v2-items-card/tests/engine.mjs).
// Run from the build folder: node test/review/r29-shop-reader.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {load, harness} from './_lib.mjs';
const T = harness('review-r29-shop-reader');
const E = await import(pathToFileURL(path.resolve('test/fixtures/v2-items-card/tests/engine.mjs')).href); const F = E.F;
const R = await load('pages/reader.js');
const settle = async () => { for (let i = 0; i < 12; i++) await F.flush(); };

// --- book (card V2BR): B in the second book goes back to the shelf with the cursor on that book; B again closes
let e = await E.mkEngine(); const ids = Object.keys(e.content.pack.texts).filter((k) => e.content.pack.texts[k].chapters); const H = e.content.layouts.book.bookshelf || e.content.layouts.book.shelf;   // card V2IP: the shelf inline
let p = R.openBook(e, {shelf: ids}); await settle();
e.input.press('down'); await settle(); e.input.press('a'); await settle();
// card V2IP: no keys line in the book; an open book is the shelf's title gone, its pages drawn
T.must(!E.texts(e).some((t) => t.str === e.content.texts.book.shelf || t.str === e.content.texts.book.cursor) && E.texts(e).length > 0, 'A on the shelf opens the second book');
e.input.press('b'); await settle();
const cur = E.texts(e).find((t) => t.str === e.content.texts.book.cursor);
T.must(cur && cur.y === H.top + H.row, `B goes back to the shelf with the cursor on the book just read (got ${JSON.stringify(cur)})`);
e.input.press('b'); await p;

// --- cover: its mode is pushed before the picture loads
e = await E.mkEngine(); const walkKeys = []; e.input.top().press = (k) => walkKeys.push(k);
let release; const orig = e.screen.loadImage.bind(e.screen); e.screen.loadImage = (k, u) => new Promise((r) => { release = () => orig(k, u).then(r); });
p = R.openCover(e, {id: e.content.covers.covers[0].id}); await settle();
e.input.press('right'); e.input.press('a');
T.must(walkKeys.length === 0, `while the cover's picture loads the map gets no keys (walk got ${JSON.stringify(walkKeys)})`);
T.must(e.hud.calls[0] === 'hide', `and the HUD is hidden from the start (hud ${JSON.stringify(e.hud.calls)})`);
release(); await settle();
T.must(e.input.top().name === 'page:cover', 'the cover is open when its picture is in');
for (let i = 0; i < 12 && e.input.top().name === 'page:cover'; i++) { e.input.press('a'); await settle(); }
await p;
T.must(e.text.live().length === 0 && e.draw.live().length === 0, 'closing the cover frees everything it drew');
// a picture that fails: the mode does not stay on the stack
e = await E.mkEngine(); e.screen.loadImage = () => Promise.reject(new Error('404'));
let threw = null; await R.openCover(e, {id: e.content.covers.covers[0].id}).catch((x) => { threw = x.message; });
T.must(threw && e.input.top().name === 'walk', `a cover whose picture fails rejects and leaves the walk mode on top (got ${threw}, top ${e.input.top().name})`);
T.end();
