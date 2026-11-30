// step 659 (pages/reader.js): node plans/v2-pages-b/tests/step-659.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-659: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-659: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const R = await load('pages/reader.js');
const TF = await load('core/textfit.js');
must(typeof R.openBook === 'function', 'pages/reader.js must export openBook');
const e0 = await mkEngine();
must(await rejects(R.openBook(e0, {text: 'no-such-book'}), /no-such-book/), 'a text the pack lacks rejects naming it');
const book = (await mkEngine()).content.pack.texts['hearth-book'];
const e = await mkEngine();
const p = R.openBook(e, {text: 'hearth-book'}); let closed = false; p.then(() => { closed = true; });
for (let i = 0; i < 10; i++) await F.flush();
must(e.input.top() && e.input.top().name === 'page:book', `openBook pushes the mode "page:book" (top: ${JSON.stringify(e.input.top() && e.input.top().name)})`);
must(e.hud.calls[0] === 'hide', 'the HUD is hidden');
const pn = e.draw.live().find((b) => b.kind === 'box' && b.x === 8 && b.y === 8 && b.w === 304 && b.h === 224);
must(pn && pn.style.fill === 0xf8f8e8, 'the cream panel at layouts.book.panel [8, 8, 304, 224]');
const at = (str, x, y, soft) => { const t = texts(e).find((t) => t.str === str); must(t && t.x === x && t.y === y && (!soft || t.ink === '#587058'), `"${str}" at [${x}, ${y}]${soft ? ' in parts.soft' : ''} (got ${JSON.stringify(t)})`); };
at('The Hearth Book', 20, 18);
TF.rows(book.blurb, 34, 34, 0).forEach((r, i) => at(r.text, 20 + (r.indent ? 8 : 0), 36 + 12 * i));
at('Which chapter?', 20, 120, true);
const listed = () => texts(e).filter((x) => x.x === 20 && x.y >= 132 && x.y < 192).map((x) => x.str);
must(same(listed(), ['>Why We Bury Our Dead', ' The Day of the Dead', ' The Bell of Thornwood', ' Put it back']), `the chapters and texts.book.back as a list at layouts.book.list (got ${JSON.stringify(listed())})`);
const press = async (k) => { e.input.press(k); for (let i = 0; i < 5; i++) await F.flush(); };
await press('down'); await press('a');
const ch = book.chapters[1];
at('The Day of the Dead', 20, 18);
TF.rows(ch.pages[0], 34, 34, 0).forEach((r, i) => at(r.text, 20 + (r.indent ? 8 : 0), 36 + 12 * i));
at('A: turn the page  B: close', 20, 214, true);
must(!texts(e).some((t) => t.str === 'Which chapter?' || /Put it back/.test(t.str) || t.str === 'The Hearth Book'), `while a chapter is read the list, its heading, the book's title and blurb are gone (drawn ${JSON.stringify(texts(e).map((t) => t.str))})`);
await press('a');
must(listed().includes('>The Day of the Dead') && texts(e).some((t) => t.str === 'The Hearth Book'), `A after a chapter's last page goes back to the chapters, the cursor on that chapter (got ${JSON.stringify(listed())})`);
await press('b');
must(closed, 'B on the chapters closes the book');
must(e.draw.live().length === 0 && texts(e).length === 0 && e.input.top().name === 'walk' && e.hud.calls[e.hud.calls.length - 1] === 'show', 'everything freed, the mode off, the HUD back');
// a chapter of two pages; B while reading; "Put it back"
const e2 = await mkEngine(); const hb = e2.content.pack.texts['history-of-aldermoor'];
const p2 = R.openBook(e2, {text: 'history-of-aldermoor'}); let c2 = false; p2.then(() => { c2 = true; }); for (let i = 0; i < 10; i++) await F.flush();
const k2 = async (k) => { e2.input.press(k); for (let i = 0; i < 5; i++) await F.flush(); };
const first = (s) => TF.rows(s, 34, 34, 0)[0].text, has = (s) => texts(e2).some((t) => t.str === s);
await k2('a');
must(has(first(hb.chapters[0].pages[0])), 'A on the first chapter shows its first page');
await k2('a');
must(has(first(hb.chapters[0].pages[1])) && !has(first(hb.chapters[0].pages[0])), 'A turns to its second page (the first page\'s rows are gone)');
await k2('b');
must(has('Which chapter?') && !c2, 'B while reading goes back to the chapters, not out of the book');
await k2('up'); await k2('a');
must(c2, 'A on "Put it back" (the last row; up from the first wraps to it) closes the book');
must(e2.draw.live().length === 0 && texts(e2).length === 0, 'and frees all it drew');
} catch (e) { failed++; console.log(`FAIL step-659: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/reader.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/reader.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-659: pages/reader.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-659' : 'PASS step-659'); process.exit(failed ? 1 : 0);
