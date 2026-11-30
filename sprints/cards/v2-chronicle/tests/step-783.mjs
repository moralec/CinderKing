// step 783 (main.js newGame): node plans/v2-chronicle/tests/step-783.mjs   (in the build folder; exit 0 = pass; about 30 s)
// The real game from its title (test/review/_game.mjs openReal with newGame: false), real keys: Space on New game, the cover, the
// chronicle over Brindlemere, Space to the end, Rowan walking.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-783: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const dog = setTimeout(() => { console.log('FAIL step-783: the test froze (no answer in 150 s)'); process.exit(1); }, 150000);
let g = null;
try {
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
const PX = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-chronicle/tests/pics.mjs')).href);
g = await openReal({newGame: false});
must(await g.waitFor('window.__game && window.__game.mode === "title" && window.__game.idle', 15000), 'the game opens on the title');
await g.press('Space');
must(await g.waitFor('window.__game.mode === "page:cover" && window.__game.idle', 15000), 'Space on New game shows the cover');
await g.wait(400);
const at = await g.ev('const e = __main.engine; const m = e.map.current(); return {map: m && m.id, at: e.state.at, q: e.state.quests};');
must(at.map === 'brindlemere' && at.at.map === 'brindlemere' && Number.isInteger(at.at.x), `under the cover the start place is entered already (map ${at.map}, at ${JSON.stringify(at.at)})`);
must(at.q['lost-things'] && at.q['lost-things'].stage === 0, `the start script has run up to the cover (lost-things ${JSON.stringify(at.q['lost-things'])})`);
await g.press('Space'); await g.wait(500);
const shot = await PX.shot(g); const veilOnly = [11, 18, 29];
const blank = [[6, 60], [6, 120], [6, 180], [300, 60], [310, 100], [310, 140], [310, 180], [250, 212], [60, 212], [120, 214]];
must(blank.some(([x, y]) => !PX.near(shot.at(x, y), veilOnly, 3)), `the chronicle's veil lies over Brindlemere, not over black (blank points: ${blank.map(([x, y]) => shot.at(x, y).slice(0, 3).join(',')).join(' ')})`);
const n = await g.ev('return (__main.engine.content.covers.covers.find((c) => c.id === "prologue").chronicle || []).length;');
for (let i = 0; i < n + 2 && !(await g.ev('return window.__game.mode === "walk"')); i++) { await g.press('Space'); await g.wait(350); }
must(await g.waitFor('window.__game.mode === "walk" && window.__game.idle', 15000), 'Space through the chronicle: Rowan walks');
const st = await g.ev('const e = __main.engine; return {at: e.state.at, facing: e.state.at.facing, hud: __game.screen && 1};');
must(st.at.map === 'brindlemere' && st.facing === 'down', `Rowan at the start place, facing down (got ${JSON.stringify(st.at)})`);
// the things and people were worked out again after the script: one more refresh changes nothing on the screen (the hint arrow,
// 1-pixel rows on the hud layer that bob with the clock, is left out: since V2AR it shows at the start place, 29 Nov)
const snap = () => g.ev('return JSON.stringify(__main.engine.draw.drawn().filter((d) => d.layer !== "page" && !String(d.id).startsWith("animal:") && !(d.layer === "hud" && d.kind === "rect" && d.h === 1)).map((d) => [d.id, d.x, d.y]).sort());');
const before = await snap(); await g.ev('await __main.engine.walk.refresh(); return 1;'); await g.wait(200); const after = await snap();
must(before === after, 'the map\'s people and things are already those of the state after the start script (a refresh changes nothing)');
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-783: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
const nf = src.slice(src.indexOf('export async function newGame'), src.indexOf('export async function continueGame'));
const iE = nf.indexOf('walk.enter('), iR = nf.indexOf('runner.run('), iF = nf.indexOf('walk.refresh(');
must(iE > 0 && iR > iE && iF > iR, 'in newGame: enter, then the start script, then refresh (source order)');
console.log(failed ? 'FAIL step-783' : 'PASS step-783'); process.exit(failed ? 1 : 0);
