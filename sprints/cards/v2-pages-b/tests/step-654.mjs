// step 654 (pages/items.js): node plans/v2-pages-b/tests/step-654.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-654: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-654: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const I = await load('pages/items.js');
const R = await load('core/rng.js'); const TF = await load('core/textfit.js');
must(typeof I.openItems === 'function', 'pages/items.js must export openItems');
const e = await mkEngine(11); e.state.bag = {'potion-of-healing': 2, 'fathers-note': 1, torch: 1}; e.state.hero.hp = 3;
const twin = R.makeRng(11);
const p = I.openItems(e); for (let i = 0; i < 10; i++) await F.flush();
const listed = () => texts(e).filter((x) => x.x === 20 && x.y >= 32 && x.y < 176).map((x) => x.str);
const line = (i) => { const l = texts(e).find((x) => x.x === 14 && x.y === [197, 209, 221][i]); return l ? l.str : ''; };
const press = async (k) => { e.input.press(k); for (let i = 0; i < 5; i++) await F.flush(); };
// the cursor starts on Father's Note; down to the potion
await press('down');
must(listed().includes('>Potion of Healing x2'), `set-up: the cursor on the potions (list ${JSON.stringify(listed())})`);
await press('a');
const want = Math.min(12, 3 + twin.roll('2d4+2'));
must(e.state.hero.hp === want, `A on a potion drinks it: HP 3 + the roll of its effect.heal "2d4+2" with engine.rng, at most max HP 12, = ${want} (got ${e.state.hero.hp})`);
must(e.state.bag['potion-of-healing'] === 1, `one potion fewer (bag ${JSON.stringify(e.state.bag)})`);
must(line(0) === `You drink it. HP ${want}/12.`, `the first line tells it: texts.items.drank (got ${JSON.stringify(line(0))})`);
must(listed().includes('>Potion of Healing'), `the list is written again: "Potion of Healing" without " x2", the cursor still on it (got ${JSON.stringify(listed())})`);
await press('a');
must(!('potion-of-healing' in e.state.bag), `the last potion drunk leaves the bag (bag ${JSON.stringify(e.state.bag)})`);
must(!listed().some((s) => /Potion/.test(s)) && listed().some((s) => s.startsWith('>') && s !== '>Bag'), `the potion is gone from the list and the cursor is on a thing, not a heading (got ${JSON.stringify(listed())})`);
// the father's note is read in the box
while (!listed().includes(">Father's Note")) await press('up');
await press('a');
const rows = TF.rows("For the road. Come home when you can. - D.", 37, 37, 0).map((r) => r.text);
must(same([line(0), line(1), line(2)], [rows[0] || '', rows[1] || '', rows[2] || '']), `A on a note writes its "read" text in the box's three lines, cut with textfit rows(text, cols, cols, 0) (want ${JSON.stringify(rows)}, got ${JSON.stringify([line(0), line(1), line(2)])})`);
must(e.state.bag['fathers-note'] === 1, 'reading keeps the note');
await press('down');
must(listed().includes('>Torch') && line(0) === 'Nothing to do with it.', 'moving on writes the hint again');
const before = JSON.stringify(e.state);
await press('a');
must(JSON.stringify(e.state) === before, 'A on a thing with no use changes nothing');
e.input.press('b'); await p;
// a new game's HP is null (full): a potion leaves it full
const e2 = await mkEngine(3); e2.state.bag = {'potion-of-healing': 1};
const p2 = I.openItems(e2); for (let i = 0; i < 10; i++) await F.flush(); e2.input.press('a'); for (let i = 0; i < 5; i++) await F.flush();
must(e2.state.hero.hp === 12 && !e2.state.bag['potion-of-healing'], `with HP null (a new game: full) a drink leaves HP at max 12, not at the roll (got ${e2.state.hero.hp})`);
e2.input.press('b'); await p2;
} catch (e) { failed++; console.log(`FAIL step-654: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/items.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/items.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-654: pages/items.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-654' : 'PASS step-654'); process.exit(failed ? 1 : 0);
