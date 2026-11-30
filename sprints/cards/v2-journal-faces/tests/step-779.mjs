// step 779 (pages/menu.js openJournal part 1): node plans/v2-journal-faces/tests/step-779.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-779: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-779: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { const r = await Promise.race([p.then(() => 'resolved'), new Promise((ok) => setTimeout(() => ok('pending'), 1500))]); return false; } catch (e) { return re.test(e && e.message); } };
try {
const {mkEngine, texts, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-journal-faces/tests/engine.mjs')).href);
const M = await load('pages/menu.js');
const TF = await load('core/textfit.js');
for (const f of ['openMenu', 'openJournal', 'openSave']) must(typeof M[f] === 'function', `pages/menu.js must export ${f}`);
const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
const press = async (e, k) => { e.input.press(k); await flush(); };
const pack = (e) => e.content.pack;
const entry = (e, when) => pack(e).journal.find((x) => x.when === when).text;
const faces = (e) => e.draw.live().filter((h) => h.kind === 'image').map((h) => [h.key, h.x, h.y, h.opts.scale, h.opts.alpha ?? 1]);
const frames = (e) => e.draw.live().filter((h) => h.kind === 'box' && h.style.edge === 0xa03028).map((h) => [h.x, h.y, h.w, h.h]);
const body = (e) => texts(e).filter((t) => t.y >= 106).map((t) => t.str);
// two side quests on: Lost Things (Orwyn) with a note, Rats in the Kettle (Pella)
const e = await mkEngine(); const s = e.state;
s.quests = {'lost-things': {stage: 2, done: false}, 'cellar-rats': {stage: 1, done: false}}; s.notes = {'lost-things': ['I found the key.']};
const p = M.openJournal(e); let closed = false; p.then(() => { closed = true; }); await flush();
must(e.input.top() && e.input.top().name === 'page:journal', 'the mode "page:journal" is pushed');
const bg = e.draw.live()[0]; must(bg && bg.kind === 'rect' && bg.w === 320 && bg.h === 240 && bg.colour === 0x203020, 'first the dark green over the screen');
const at = (str, x, y, ink, right) => { const t = texts(e).find((t) => t.str === str); must(t && t.x === x && t.y === y && (ink === undefined || t.ink === ink) && (right === undefined || t.right === right), `"${str}" at [${x}, ${y}]${ink ? ' in ' + ink : ''} (got ${JSON.stringify(t)})`); };
at('Quest', 15, 14, '#8a4a1c'); at('B: back', 304, 14, '#587058', true);
must(same(faces(e), [['portrait:orwyn:calm', 14, 34, 0.5, 1], ['portrait:pella-thrushcombe:calm', 52, 34, 0.5, 1]]), `a row of faces, the givers', at half size, 38 apart (got ${JSON.stringify(faces(e))})`);
must(e.screen.calls.some((c) => c.kind === 'image' && c.key === 'portrait:orwyn:calm' && c.url === 'assets/portraits/orwyn-calm.png'), 'a face is the giver\'s calm portrait');
must(same(frames(e), [[12, 32, 36, 36], [13, 33, 34, 34]]), `the chosen face framed: two 1 px rings in red (got ${JSON.stringify(frames(e))})`);
const rule = e.draw.live().find((h) => h.kind === 'rect' && h.x === 15 && h.y === 75 && h.w === 290 && h.h === 1);
must(rule && rule.colour === 0x203020, 'the rule across under the faces');
const sq = e.draw.live().find((h) => h.kind === 'rect' && h.x === 15 && h.y === 87 && h.w === 6 && h.h === 6);
must(sq && sq.colour === 0x8a4a1c, 'the small square before the heading, brown');
at('Lost Things', 28, 86, '#8a4a1c');
const words = TF.rows(entry(e, 'stage:lost-things:1-3'), 36, 36, 0);
const want = [...words, ...TF.rows('I found the key.', 36, 36, 0)];
must(same(body(e), want.map((r) => r.text)), `the page: the quest's summary in Rowan's words, then its note (want ${JSON.stringify(want.map((r) => r.text))}, got ${JSON.stringify(body(e))})`);
const rws = texts(e).filter((t) => t.y >= 106);
must(rws.every((t, i) => t.y === 106 + 12 * i && t.x === (want[i].indent ? 23 : 15)), `rows 12 apart from [15, 106], a follow-on row indented 8 (got ${JSON.stringify(rws.map((t) => [t.x, t.y]))})`);
// Right: the next quest
await press(e, 'right');
must(same(frames(e), [[50, 32, 36, 36], [51, 33, 34, 34]]), `Right frames the next face (got ${JSON.stringify(frames(e))})`);
must(texts(e).some((t) => t.str === 'Rats in the Kettle' && t.x === 28 && t.y === 86), 'and shows Rats in the Kettle');
must(same(body(e), TF.rows(entry(e, 'stage:cellar-rats:1'), 36, 36, 0).map((r) => r.text)), `its summary (got ${JSON.stringify(body(e))})`);
must(!texts(e).some((t) => t.str === 'Lost Things'), 'the other quest\'s heading is gone (one page at a time)');
await press(e, 'right'); must(texts(e).some((t) => t.str === 'Rats in the Kettle'), 'Right on the last stays there');
await press(e, 'left'); await press(e, 'left'); must(texts(e).some((t) => t.str === 'Lost Things'), 'Left goes back, and stays on the first');
must(faces(e).length === 2, `the faces are drawn again, not piled up (live faces ${faces(e).length})`);
await press(e, 'b'); must(closed && e.draw.live().length === 0 && texts(e).length === 0 && e.input.top().name === 'walk', 'B closes the journal, everything freed');
// the author's screenshot: Lost Things done; its words once only, never under a "Quest" heading as a now line too
const e2 = await mkEngine(); e2.state.quests = {'lost-things': {stage: 4, done: true}}; e2.state.notes = {'lost-things': ['I found the key.', 'I found the shield.', 'I found the draught.']};
M.openJournal(e2); await flush();
const first = TF.rows(entry(e2, 'done:lost-things'), 36, 36, 0)[0].text;
must(texts(e2).filter((t) => t.str === first).length === 1, `"${first}" is on the page once (it was twice) (got ${texts(e2).filter((t) => t.str === first).length})`);
must(same(faces(e2), [['portrait:orwyn:calm', 14, 34, 0.5, 0.4]]), `a done quest's face is faded (got ${JSON.stringify(faces(e2))})`);
// main quest first, done ones last
const e3 = await mkEngine(); e3.state.quests = {'lost-things': {stage: 4, done: true}, 'the-restless-crypt': {stage: 1, done: false}, 'cellar-rats': {stage: 1, done: false}};
M.openJournal(e3); await flush();
must(same(faces(e3).map((f) => [f[0], f[1], f[4]]), [['portrait:elder-maren:calm', 14, 1], ['portrait:pella-thrushcombe:calm', 52, 1], ['portrait:orwyn:calm', 90, 0.4]]), `the main quest first, then the side quests, the done one last and faded (got ${JSON.stringify(faces(e3))})`);
must(texts(e3).some((t) => t.str === 'The Restless Crypt' && t.y === 86), 'the journal opens on the main quest');
// nothing given yet
const e4 = await mkEngine(); e4.state.quests = {'lost-things': {stage: 0, done: false}};
M.openJournal(e4); await flush();
must(texts(e4).some((t) => t.str === 'Nothing to note yet.' && t.x === 15 && t.y === 106) && faces(e4).length === 0, 'with no quest given: "Nothing to note yet." and no faces');
// a giver with no face rejects before anything is pushed
const e5 = await mkEngine(); e5.state.quests = {'cellar-rats': {stage: 1, done: false}}; e5.content.pack.quests['cellar-rats'].giver = 'nobody-here';
must(await rejects(M.openJournal(e5), /nobody-here/), 'a giver who is not in the cast rejects naming them');
must(e5.input.top().name === 'walk' && e5.draw.live().length === 0, 'and nothing was pushed or drawn');
} catch (e) { failed++; console.log(`FAIL step-779: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/menu.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-779: pages/menu.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-779' : 'PASS step-779'); process.exit(failed ? 1 : 0);
