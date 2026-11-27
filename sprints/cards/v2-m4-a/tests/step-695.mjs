// step 695 (systems/walk.js): node plans/v2-m4-a/tests/step-695.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-695: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-695: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
try {
const WF = await import(pathToFileURL(asset('../tests/walkfix.mjs')).href);
const W = await load('systems/walk.js');
for (const f of ['createWalk']) must(typeof W[f] === 'function', 'systems/walk.js must export createWalk');
let e = await WF.walkEngine(); let walk = await WF.onField(W, e);
for (const f of ['enter', 'refresh', 'busy']) must(typeof walk[f] === 'function', `createWalk still returns ${f} (keep parts 1 and 2)`);
let busyInMenu = null;
const open = e.pages.openMenu; e.pages.openMenu = async (eng) => { busyInMenu = walk.busy(); return open(eng); };
const p = walk.mode.press('start');
must(p && typeof p.then === 'function', "press('start') returns a promise");
await p;
must(e.log[0] === 'menu open' && e.log[1] === 'menu closed', `START opens the Start menu: engine.pages.openMenu(engine), and waits for it to close (log: ${JSON.stringify(e.log)})`);
must(busyInMenu === true, 'busy() is true while the menu is open');
must(walk.busy() === false, 'busy() is false again after');
const iClosed = e.log.indexOf('menu closed'), iPlaces = e.log.findIndex((l) => l.startsWith('places '));
must(iPlaces > iClosed && e.log.some((l) => l.startsWith('things ')), `after the menu the walk refreshes (places, things and light worked out again: the menu may have changed the bag or the outfit) (log: ${JSON.stringify(e.log)})`);
must(!e.log.includes('drain'), 'with no trigger waiting, nothing is drained');
// a wear trigger fired on the Gear page waits; it runs when the menu closes
e = await WF.walkEngine(); walk = await WF.onField(W, e);
e.pages.openMenu = async () => { e.log.push('menu open'); e.setWaiting(1); e.log.push('menu closed'); };
await walk.mode.press('start');
const iD = e.log.indexOf('drain'), iC = e.log.indexOf('menu closed'), iP = e.log.map((l) => l.startsWith('places ')).lastIndexOf(true);
must(iD > iC, `a trigger fired while the menu was open (a wear) is drained when it closes: engine.triggers.drain() (log: ${JSON.stringify(e.log)})`);
must(iP > iD, 'and the walk refreshes after the triggers ran');
// a press while the menu is open (busy) is ignored
e = await WF.walkEngine(); walk = await WF.onField(W, e);
let release; e.pages.openMenu = () => new Promise((r) => { e.log.push('menu open'); release = r; });
const p2 = walk.mode.press('start'); await new Promise((r) => setImmediate(r));
await walk.mode.press('start');
must(e.log.filter((l) => l === 'menu open').length === 1, 'while the menu is open the walk ignores another START (busy)');
release(); await p2;
must(walk.busy() === false, 'busy() is false once the menu is closed');
// a menu that fails still frees the walk
e = await WF.walkEngine(); walk = await WF.onField(W, e);
e.pages.openMenu = async () => { throw new Error('menu broke'); };
let err = null; try { await walk.mode.press('start'); } catch (x) { err = x; }
must(err && /menu broke/.test(err.message) && walk.busy() === false, 'an error in the menu is passed on and busy() is false again');
} catch (e) { failed++; console.log(`FAIL step-695: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default|openMenu\s*\}?\s*from/.test(src)) { failed++; console.log('FAIL step-695: systems/walk.js must not use Phaser, window, document, a default export, or import a page (the menu is engine.pages.openMenu)'); }
console.log(failed ? 'FAIL step-695' : 'PASS step-695'); process.exit(failed ? 1 : 0);
