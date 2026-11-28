// step 851 (pages/items.js): node plans/v2-keepsakes/tests/step-851.mjs   (in the build folder; exit 0 = pass)
// The Items page counts the keepsakes found (CK-165): when the bag holds any keepsake (an item of kind "keepsake" in data/items.json),
// the box's second line reads texts.keepsakes ("Keepsakes {n}/{all}": n the different keepsakes in the bag, all the keepsakes there
// are); otherwise it stays empty, as before. Not on the Gear page. Stand-ins for the engine on the build folder's data.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-851: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-851: ${msg}`); } };
const J = (x) => JSON.stringify(x);
const dog = setTimeout(() => { console.log('FAIL step-851: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
try {
const {mkEngine, texts, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-keepsakes/tests/engine.mjs')).href);
const I = await load('pages/items.js');
must(typeof I.openItems === 'function' && typeof I.openGear === 'function', 'pages/items.js still exports openItems and openGear');
const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
const e = await mkEngine();
const all = Object.entries(e.content.items).filter(([, it]) => it.kind === 'keepsake').map(([id]) => id);
must(all.length >= 2, `set-up: data/items.json has keepsakes (got ${all.length})`);
const T = e.content.texts.items;   // the Items page's texts (data/texts.json "items")
must(typeof T.keepsakes === 'string' && T.keepsakes.includes('{n}') && T.keepsakes.includes('{all}'), `set-up: texts.items.keepsakes has {n} and {all} (got ${J(T.keepsakes)})`);
const row = (name, mark) => mark ? '  ' + name.padEnd(34 - 2 - mark.length) + mark : '  ' + name;
const listRows = (x) => texts(x).filter((t) => t.x === 20 && t.y >= 32 && t.y < 176).map((t) => t.str);
const line = (x, k) => { const t = texts(x).find((t) => t.x === 14 && t.y === [197, 209, 221][k]); return t ? t.str : ''; };
const open = async (x, gear) => { let closed = false; (gear ? I.openGear(x) : I.openItems(x)).then(() => { closed = true; }); await flush(); return () => closed; };
// 1. no keepsakes: the box as before
e.state.hero.worn = { weapon: 'rapier' }; e.state.bag = { 'potion-of-healing': 2, 'brass-key': 1 };
let isClosed = await open(e);
must(line(e, 0) === 'A: look  B: back' && line(e, 1) === '' && line(e, 2) === '', `no keepsakes: the box says only the keys (got ${J([line(e, 0), line(e, 1), line(e, 2)])})`);
e.input.press('b'); await flush(); must(isClosed(), 'B closes the page');
// 2. two keepsakes (one of them twice): the count is 2 of all; they are listed after the other things
const [k1, k2] = all; const n1 = e.content.items[k1].name, n2 = e.content.items[k2].name;
e.state.bag = { 'potion-of-healing': 2, 'brass-key': 1, [k1]: 1, [k2]: 2 };
const e2 = await mkEngine(); e2.state.hero.worn = { weapon: 'rapier' }; e2.state.bag = e.state.bag;
isClosed = await open(e2);
const want = T.keepsakes.replace('{n}', 2).replace('{all}', all.length);
must(line(e2, 0) === 'A: look  B: back' && line(e2, 1) === want && line(e2, 2) === '', `two keepsakes: the second line reads ${J(want)} (got ${J([line(e2, 0), line(e2, 1), line(e2, 2)])})`);
const names = [n1, n2].sort((a, b) => a.localeCompare(b));
const rows = listRows(e2);
must(rows.length === 5 && rows[3].includes(names[0]) && rows[4].includes(names[1]) && rows[1].includes('Brass Key') && rows[2].includes('Potion'), `the keepsakes are the last rows, by name (got ${J(rows)})`);
// 3. the cursor moves; the count stays
e2.input.press('down'); await flush(); e2.input.press('down'); await flush();
must(line(e2, 1) === want, `the count stays as the cursor moves (got ${J(line(e2, 1))})`);
e2.input.press('b'); await flush();
// 4. the Gear page never shows it
const e3 = await mkEngine(); e3.state.hero.worn = { weapon: 'rapier' }; e3.state.bag = { [k1]: 1, dagger: 1 };
await open(e3, true);
must(line(e3, 1) === '', `the Gear page: no keepsake count (got ${J(line(e3, 1))})`);
must(!listRows(e3).some((r) => r.includes(n1)), `the Gear page does not list keepsakes (got ${J(listRows(e3))})`);
} catch (x) { failed++; console.log(`FAIL step-851: ${x && x.stack}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-851' : 'PASS step-851'); process.exit(failed ? 1 : 0);
