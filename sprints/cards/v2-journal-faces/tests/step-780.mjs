// step 780 (pages/menu.js openJournal part 2): node plans/v2-journal-faces/tests/step-780.mjs   (in the build folder; exit 0 = pass; about 20 s)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-780: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-780: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-journal-faces/assets', rel);
const dog = setTimeout(() => { console.log('FAIL step-780: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
let g = null;
try {
const {mkEngine, texts, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-journal-faces/tests/engine.mjs')).href);
const M = await load('pages/menu.js');
const TF = await load('core/textfit.js');
const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
const press = async (e, k) => { e.input.press(k); await flush(); };
const entry = (e, when) => e.content.pack.journal.find((x) => x.when === when).text;
const faces = (e) => e.draw.live().filter((h) => h.kind === 'image').map((h) => [h.key, h.x]);
const frame = (e) => { const f = e.draw.live().find((h) => h.kind === 'box' && h.style.edge === 0xa03028); return f ? f.x : null; };
const heading = (e) => { const t = texts(e).find((t) => t.y === 86); return t ? t.str : null; };
const body = (e) => texts(e).filter((t) => t.y >= 106).map((t) => t.str);
// the morning: the now line is no quest's words: Rowan's own page first, the journal opens on the quest in hand
const e = await mkEngine(); const s = e.state;
s.flags = ['morning']; s.quests = {'cellar-rats': {stage: 1, done: false}};
M.openJournal(e); await flush();
must(same(faces(e), [['portrait:rowan:calm', 14], ['portrait:pella-thrushcombe:calm', 52]]), `Rowan's own face first, then the quest's giver (got ${JSON.stringify(faces(e))})`);
must(e.screen.calls.some((c) => c.kind === 'image' && c.key === 'portrait:rowan:calm' && c.url === 'assets/portraits/rowan-calm.png'), 'Rowan\'s face is his calm portrait');
must(frame(e) === 50 && heading(e) === 'Rats in the Kettle', `the journal opens on the quest in hand, not on Rowan's page (frame at ${frame(e)}, heading ${heading(e)})`);
await press(e, 'left');
must(frame(e) === 12 && heading(e) === 'Where I am', `Left: Rowan's page, "Where I am" (frame at ${frame(e)}, heading ${heading(e)})`);
must(same(body(e), TF.rows(entry(e, 'morning'), 36, 36, 0).map((r) => r.text)), `with the now line (got ${JSON.stringify(body(e))})`);
// the now line is a quest's own words: no Rowan page, shown once
const e2 = await mkEngine(); e2.state.quests = {'lost-things': {stage: 4, done: true}};
M.openJournal(e2); await flush();
must(same(faces(e2), [['portrait:orwyn:calm', 14]]) && heading(e2) === 'Lost Things', `when now is a quest's words, no Rowan page (faces ${JSON.stringify(faces(e2))})`);
const w1 = TF.rows(entry(e2, 'done:lost-things'), 36, 36, 0)[0].text;
must(texts(e2).filter((t) => t.str === w1).length === 1, 'and the words are on the page once');
// nothing but the now line: Rowan's page alone, opened on it
const e3 = await mkEngine(); e3.state.flags = ['storm-night'];
M.openJournal(e3); await flush();
must(same(faces(e3), [['portrait:rowan:calm', 14]]) && heading(e3) === 'Where I am' && body(e3)[0] === TF.rows(entry(e3, 'storm-night'), 36, 36, 0)[0].text, `only the now line: Rowan's page (faces ${JSON.stringify(faces(e3))}, heading ${heading(e3)})`);
// a long page scrolls with Up and Down
const e4 = await mkEngine(); e4.state.quests = {'cellar-rats': {stage: 1, done: false}, 'lost-things': {stage: 4, done: true}};
e4.state.notes = {'cellar-rats': Array.from({length: 12}, (_, i) => `Note number ${i + 1}.`)};
M.openJournal(e4); await flush();
const all = [...TF.rows(entry(e4, 'stage:cellar-rats:1'), 36, 36, 0), ...Array.from({length: 12}, (_, i) => TF.rows(`Note number ${i + 1}.`, 36, 36, 0)[0])].map((r) => r.text);
must(heading(e4) === 'Rats in the Kettle' && same(body(e4), all.slice(0, 10)), `10 rows show (got ${body(e4).length}: ${JSON.stringify(body(e4).slice(0, 2))})`);
await press(e4, 'down');
must(same(body(e4), all.slice(1, 11)), `Down scrolls one row (first now ${JSON.stringify(body(e4)[0])})`);
for (let i = 0; i < 20; i++) await press(e4, 'down');
must(same(body(e4), all.slice(all.length - 10)), `and stops at the last row (last ${JSON.stringify(body(e4)[9])})`);
await press(e4, 'up'); must(same(body(e4), all.slice(all.length - 11, all.length - 1)), 'Up scrolls back');
must(texts(e4).filter((t) => t.y >= 106).every((t, i) => t.y === 106 + 12 * i), 'the rows shown start at y 106, 12 apart');
await press(e4, 'right'); must(heading(e4) === 'Lost Things' && body(e4)[0] === TF.rows(entry(e4, 'done:lost-things'), 36, 36, 0)[0].text, 'Right shows the next quest from its top');
await press(e4, 'left'); must(same(body(e4), all.slice(0, 10)), 'and Left comes back to the first rows');
// the real game: the approved picture (the main quest chosen, the side quest beside it)
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
const PX = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-journal-faces/tests/pics.mjs')).href);
g = await openReal(); await g.idle(10000);
await g.ev(`const e = __main.engine; e.state.quests = {'the-restless-crypt': {stage: 1, done: false}, 'cellar-rats': {stage: 1, done: false}, 'lost-things': {stage: 4, done: true}}; e.state.flags = [];
  const M = await import('/pages/menu.js?t=' + Date.now()); window.__j = 'open'; M.openJournal(e).then(() => { window.__j = 'closed'; }, (x) => { window.__j = 'threw ' + x.message; }); return 1;`);
await g.wait(600);
const shot = await PX.shot(g), ref = PX.mock(asset('quest-suggested-v3.png'), 3, 6, 6);
const pts = [[2, 120], [318, 120], [160, 2], [250, 50], [290, 200], [100, 230], [100, 75], [200, 75], [300, 100], [180, 60]];
const bad = pts.filter(([x, y]) => !PX.near(shot.at(x, y), ref.at(x, y), 24));
must(!bad.length, `the journal differs from the approved quest-suggested-v3.png (x1.25) at ${bad.map(([x, y]) => `(${x},${y}) ${shot.at(x, y).slice(0, 3)} vs ${ref.at(x, y).slice(0, 3)}`).join('; ')}`);
must(PX.near(shot.at(12, 50), [0xa0, 0x30, 0x28], 10) && PX.near(shot.at(13, 50), [0xa0, 0x30, 0x28], 10), `the chosen face's frame, 2 px of red at x 12-13 (got ${shot.at(12, 50).slice(0, 3)} ${shot.at(13, 50).slice(0, 3)})`);
must(PX.near(shot.at(17, 89), [0x8a, 0x4a, 0x1c], 10), `the heading's square in the approved brown (got ${shot.at(17, 89).slice(0, 3)})`);
let n = 0; for (let y = 34; y < 66; y++) for (let x = 14; x < 46; x++) if (!PX.near(shot.at(x, y), [248, 248, 232], 16)) n++;
must(n > 400, `a face is drawn in the frame (${n} pixels not cream)`);
const dr = await g.ev('return __main.engine.text.drawn().map((t) => [t.text, t.x, t.y, t.w]);');
must(dr.some((t) => t[0] === 'The Restless Crypt' && t[1] === 28 && t[2] === 86), 'the main quest\'s heading');
must(dr.filter((t) => t[0]).every((t) => t[1] + t[3] <= 306), `every text inside the panel (${JSON.stringify(dr.filter((t) => t[1] + t[3] > 306))})`);
await g.press('ArrowRight'); await g.wait(400);
const shot2 = await PX.shot(g);
must(PX.near(shot2.at(50, 50), [0xa0, 0x30, 0x28], 10) && !PX.near(shot2.at(12, 50), [0xa0, 0x30, 0x28], 30), 'Right moves the frame to the second face');
must((await g.ev('return __main.engine.text.drawn().map((t) => t.text);')).includes('Rats in the Kettle'), 'and shows Rats in the Kettle');
await g.press('Escape'); await g.wait(300);
must(await g.ev('return window.__j === "closed"'), 'Escape closes the journal');
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-780: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
console.log(failed ? 'FAIL step-780' : 'PASS step-780'); process.exit(failed ? 1 : 0);
