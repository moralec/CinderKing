// step 701 (main.js): node plans/v2-m4-a/tests/step-701.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-701: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-701: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
let g = null;
try {
const M = await load('main.js');
for (const f of ['start', 'buildHandlers', 'newGame', 'continueGame']) must(typeof M[f] === 'function', `main.js exports ${f}`);
const src = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
for (const [f, what] of [['./core/content.js', 'loadContent'], ['./core/state.js', 'newState'], ['./core/rng.js', 'makeRng'], ['./audio.js', 'createAudio'], ['./systems/map.js', 'createMap'],
  ['./systems/actors.js', 'createActors'], ['./systems/talk.js', 'createTalk'], ['./systems/runner.js', 'createRunner'], ['./systems/triggers.js', 'createTriggers'], ['./systems/walk.js', 'createWalk'],
  ['./systems/battle.js', 'createBattle'], ['./systems/defeat.js', 'createDefeat'], ['./pages/hud.js', 'createHud'], ['./pages/title.js', 'openTitle']])
  must(src.includes(f) && src.includes(what), `main.js uses ${what} from ${f}`);
must(!/content\.items\s*=[^=]/.test(src) && !/itemTable/.test(src), 'main.js uses content.items as loadContent gives it (already one table): it never builds or replaces it');
// the real page: index.html, main.js and every system of the build folder; the pages of cards V2PA/V2PB are stand-ins here
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
g = await B.openGame({standIns: ['title', 'menu', 'items', 'sheet', 'shop', 'reader']});
const ok = await g.waitFor('window.__game && window.__game.ready && window.__game.mode === "title"', 20000);
const st = await g.ev('return window.__game ? {ready: window.__game.ready, mode: window.__game.mode} : null');
must(ok, `the game boots to the title: __game.ready true and mode "title" (got ${JSON.stringify(st)}; errors: ${g.errors.slice(0, 3).join(' | ')})`);
const hudOnTitle = await g.ev('return window.__game.drawn().filter((d) => d.layer === "hud").length');
must(hudOnTitle === 0, 'no HUD on the title');
await g.press('Space');
const walking = await g.waitFor('window.__game.mode === "walk" && window.__game.idle', 15000);
must(walking, `A on the title (New game) runs the pack's start and enters the start place: mode "walk", idle (mode ${await g.ev('return window.__game.mode')}; errors: ${g.errors.slice(0, 3).join(' | ')})`);
const drawn = await g.ev('return window.__game.drawn()');
must(drawn.some((d) => d.kind === 'image' && d.layer === 'ground'), `the map is drawn (a picture on "ground") (drawn: ${JSON.stringify(drawn.slice(0, 6))})`);
must(drawn.some((d) => d.layer === 'hud' && d.text === '15') && drawn.some((d) => d.layer === 'hud' && d.text === 'Brindlemere'), `the HUD shows the gold (15) and the place (Brindlemere) (hud texts: ${JSON.stringify(drawn.filter((d) => d.layer === 'hud' && d.text).map((d) => d.text))})`);
must(drawn.some((d) => d.kind === 'sprite' && d.layer === 'actors'), 'Rowan is on the map (a sprite on "actors")');
await g.press('ArrowDown'); await g.waitFor('window.__game.idle', 3000);
must(g.errors.length === 0, `no errors on the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (e) { failed++; console.log(`FAIL step-701: ${e && e.stack}`); }
if (g) await g.close();
const src2 = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
if (/\bPhaser\b|window\.__game|export default/.test(src2)) { failed++; console.log('FAIL step-701: main.js must not use Phaser, window.__game or a default export'); }
console.log(failed ? 'FAIL step-701' : 'PASS step-701'); process.exit(failed ? 1 : 0);
