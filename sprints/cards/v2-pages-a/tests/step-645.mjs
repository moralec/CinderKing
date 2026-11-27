// step 645 (pages/menu.js): node plans/v2-pages-a/tests/step-645.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-645: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-645: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const M = await load('pages/menu.js');
for (const f of ['openMenu', 'openJournal']) must(typeof M[f] === 'function', `pages/menu.js must export ${f}`);
const {newState} = await load('core/state.js');
const content = F.loadGame(asset('game'));
const mk = (st) => { const input = F.fakeInput(); input.push({name: 'walk', press() {}});
  return {config: {SCREEN: {W: 320, H: 240}}, content, state: st, screen: F.fakeScreen(asset('game')), draw: F.fakeDraw(), text: F.fakeText(), input, hud: F.fakeHud(), pages: {}}; };
const lines = (e) => e.text.live().filter((h) => h.layer === 'page').sort((a, b) => a.y - b.y);
const open = async (e) => { const r = {v: 'open'}; M.openJournal(e).then((v) => { r.v = v; }); await F.flush(); await F.flush(); return r; };
// nothing yet
let st = newState(content.game, {}); let e = mk(st); let r = await open(e);
must(e.input.top() && e.input.top().name === 'page:journal' && e.hud.calls[0] === 'hide', 'openJournal pushes "page:journal" and hides the HUD');
const back = e.draw.all[0];
must(back && back.kind === 'rect' && back.w === 320 && back.h === 240 && back.colour === 0x203020, 'the back: a rect over the screen in 0x203020');
must(e.draw.live().some((b) => b.kind === 'box' && b.x === 5 && b.y === 5 && b.w === 310 && b.h === 230 && b.style.fill === 0xf8f8e8), 'the cream panel at [5, 5, 310, 230]');
let L = lines(e);
must(L.length === 2 && L[0].str === 'Quest' && L[0].x === 14 && L[0].y === 14 && L[0].opts.ink === '#587058', `first the title "Quest" at 14,14 in the soft ink (got ${JSON.stringify(L.map((h) => [h.str, h.x, h.y, h.opts.ink]))})`);
must(L[1] && L[1].str === 'Nothing to note yet.' && L[1].y === 25 && L[1].opts.ink === '#203020', 'with nothing to tell: "Nothing to note yet." on the next line (11 below)');
await F.keys(e.input, 'down'); must(lines(e)[0].str === 'Quest', 'a short page does not scroll');
await F.keys(e.input, 'b'); must(r.v === undefined && e.input.top().name === 'walk' && e.text.live().length === 0 && e.draw.live().length === 0, 'B closes it and frees everything');
must(e.hud.calls[e.hud.calls.length - 1] === 'show', 'the HUD comes back on the map');
// in the middle of Orwyn's quest, two notes found
st = newState(content.game, {}); st.quests = {'lost-things': {stage: 3, done: false}}; st.notes = {'lost-things': ['I found the shield.', 'I found the key.']};
e = mk(st); r = await open(e); L = lines(e);
const want = ["Quest", "The wind scattered three of Orwyn's", "things across the village: his oak", "shield, a moonpetal draught and a", "little brass key.", "The key was my father's.", "",
  "Lost Things", "The wind scattered three of Orwyn's", "things across the village: his oak", "shield, a moonpetal draught and a", "little brass key.", "The key was my father's.", "I found the shield.", "I found the key."];
const got = L.map((h) => h.str);
must(same(got.filter((s) => s !== ''), want.filter((s) => s !== '')), `the lines: title, the line for now in rows, then the quest's name, its text and its notes in order (got ${JSON.stringify(got)})`);
const row = (s, n = 0) => L.filter((h) => h.str === s)[n];
must(row("things across the village: his oak") && row("things across the village: his oak").x === 22 && row("The wind scattered three of Orwyn's").x === 14, 'a row going on with a sentence is indented by 8 (x 22); a new sentence starts at x 14');
must(row('Lost Things') && row('Lost Things').opts.ink === '#587058' && row('Lost Things').y === 14 + 7 * 11, `the quest's name in the soft ink, after an empty line (at y ${14 + 7 * 11}; got ${row('Lost Things') && row('Lost Things').y})`);
must(row('I found the key.') && row('I found the key.').y === 14 + 14 * 11 && row('I found the key.').opts.ink === '#203020', 'the notes follow in the order found');
// a long journal scrolls
st.notes['lost-things'] = Array.from({length: 10}, (_, i) => `Note number ${i + 1}.`);
e = mk(st); r = await open(e); L = lines(e);
must(L.length === 19 && L[18].y === 14 + 18 * 11, `19 lines are shown at most (got ${L.length})`);
must(!L.some((h) => h.str === 'Note number 10.'), 'the last note is below the page at first');
for (let i = 0; i < 10; i++) await F.keys(e.input, 'down');
L = lines(e);
must(L[L.length - 1].str === 'Note number 10.' && L[L.length - 1].y === 14 + 18 * 11, `down scrolls until the last line is the 19th shown (last: ${JSON.stringify(L[L.length - 1] && L[L.length - 1].str)})`);
const firstNow = L[0].str; await F.keys(e.input, 'down'); must(lines(e)[0].str === firstNow, 'it stops at the end');
await F.keys(e.input, 'up'); must(lines(e)[0].str !== firstNow, 'up scrolls back');
must(e.text.live().length === 19, `scrolling draws the lines again without leaving old ones (live texts: ${e.text.live().length})`);
await F.keys(e.input, 'a'); must(r.v === undefined && e.text.live().length === 0, 'A closes it too');
} catch (e) { failed++; console.log(`FAIL step-645: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/menu.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/menu.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default|from '\.\/(items|sheet|shop|title|reader)\.js'/.test(src)) { failed++; console.log('FAIL step-645: pages/menu.js must not use Phaser, window, document, a default export, or import another page'); }
console.log(failed ? 'FAIL step-645' : 'PASS step-645'); process.exit(failed ? 1 : 0);
