// step 642 (pages/title.js): node plans/v2-pages-a/tests/step-642.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-642: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-642: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const {makeClock} = await load('core/clock.js');
const T = await load('pages/title.js');
must(typeof T.openTitle === 'function', 'pages/title.js must export openTitle');
const content = F.loadGame(asset('game'));
// Review 6 (C1): a save that can be read holds A7's keys (hasSave checks them); '{"save": 2, "gold": 3}' alone is no longer one.
const SAVE = {save: 2, saved: '2026-12-03T19:20:11Z', playtime: 0, at: {map: 'brindlemere', spot: 'rowan', x: null, y: null, facing: 'down'},
  hero: {level: 1, xp: 0, hp: null, stats: {}, worn: {}}, bag: {}, gold: 3, flags: [], quests: {}, notes: {}, used: [], seen: {covers: [], lines: {}}, rng: 1};
const mk = (withSave) => { const input = F.fakeInput(); input.push({name: 'walk', press() {}}); const clk = F.handClock(makeClock);
  const e = {config: {SCREEN: {W: 320, H: 240}}, content, screen: F.fakeScreen(asset('game')), draw: F.fakeDraw(), text: F.fakeText(), input, hud: F.fakeHud(), clock: clk.clock,
    storage: withSave ? F.fakeStorage({'cinderking.save': JSON.stringify(SAVE)}) : F.fakeStorage(), pages: {}};
  return {e, clk}; };
const words = (e) => e.text.live().filter((h) => h.layer === 'page').map((h) => h.str);
const at = (e, s) => e.text.live().find((h) => h.str === s);
const sparks = (e) => e.draw.live().filter((h) => h.kind === 'rect' && h.colour === 0xf8a040 && h.w === 2 && h.h === 2);
// a fresh game: no save
let {e, clk} = mk(false);
let res = null; const p = T.openTitle(e); must(p && typeof p.then === 'function', 'openTitle returns a promise'); p.then((v) => { res = v; });
await F.flush(); await F.flush(); await F.flush();
must(e.input.top() && e.input.top().name === 'title', `the title pushes its mode named "title" (top: ${JSON.stringify(e.input.top() && e.input.top().name)})`);
must(e.hud.calls[0] === 'hide', `the title hides the HUD (hud calls: ${JSON.stringify(e.hud.calls)})`);
const back = e.draw.all[0];
must(back && back.kind === 'rect' && back.layer === 'page' && back.x === 0 && back.y === 0 && back.w === 320 && back.h === 240 && back.colour === 0x101018, `first the back: a rect on "page" over the whole screen in 0x101018 (got ${back && JSON.stringify([back.kind, back.layer, back.x, back.y, back.w, back.h, back.colour])})`);
const art = e.draw.live().find((h) => h.kind === 'image' && h.key === 'ui:title');
must(art && art.x === 0 && art.y === 0 && art.layer === 'page' && e.screen.calls.some((c) => c.key === 'ui:title' && c.url === 'assets/ui/title.png'), 'the art: icon "ui:title" (assets/ui/title.png) at 0,0');
for (const [s, x, y] of [['A tale', 222, 24], ['of', 234, 36], ['Aldermoor', 213, 48]]) { const h = at(e, s);
  must(h && h.x === x && h.y === y && h.opts.ink === '#c8c8b8' && h.layer === 'page', `the tagline row "${s}" centred on x 240 (text 6 px a letter here): at ${x},${y} in #c8c8b8 (got ${h && JSON.stringify([h.x, h.y, h.opts.ink])})`); }
let ng = at(e, '>New game'), cr = at(e, ' Credits');
must(ng && ng.x === 204 && ng.y === 96 && ng.opts.ink === '#a2a29b', `with no save the first entry is ">New game" at 204,96 in #a2a29b (texts: ${JSON.stringify(words(e))})`);
// since V2CT (29 Nov) Controls sits between New game and Credits
must(at(e, ' Controls') && at(e, ' Controls').y === 108 && cr && cr.x === 204 && cr.y === 120, 'then " Controls" at 204,108 and " Credits" at 204,120');
must(!words(e).some((s) => /Continue/.test(s)), 'no Continue without a save');
// the sparks rise by the clock
let sp = sparks(e);
must(sp.length === 12 && sp.every((h) => h.layer === 'page'), `twelve 2x2 sparks in 0xf8a040 on "page" (got ${sp.length})`);
must(sp[0] && sp[0].x === 8 && sp[0].y === 218 && sp[1] && sp[1].x === 45 && sp[1].y === 204, `at the start spark 0 is at 8,218 and spark 1 at 45,204 (got ${sp.slice(0, 2).map((h) => [h.x, h.y]).join(' ')})`);
for (let i = 0; i < 20; i++) await clk.advance(50);
sp = sparks(e);
must(sp[0] && sp[0].x === 8 && sp[0].y === 206 && sp[1].y === 192, `after 1000 ms they have risen 12 px (speed 12): spark 0 at 8,206, spark 1 at 45,192 (got ${sp.slice(0, 2).map((h) => [h.x, h.y]).join(' ')})`);
// keys
await F.keys(e.input, 'down'); must(at(e, '>Controls'), 'down moves the cursor to Controls');
await F.keys(e.input, 'down');
must(at(e, ' New game') && at(e, '>Credits'), `down moves the cursor to Credits (texts: ${JSON.stringify(words(e))})`);
await F.keys(e.input, 'down'); must(at(e, '>New game'), 'down from the last entry wraps to the first');
await F.keys(e.input, 'up'); must(at(e, '>Credits'), 'up from the first wraps to the last');
// Credits opens the credits through engine.pages and comes back
let closeCredits = null, creditsMode = {name: 'page:credits', press() {}};
e.pages.openCredits = (eng, key) => { must(eng === e && (key === undefined || key === 'credits'), 'openCredits is given the engine (and "credits")'); e.input.push(creditsMode); return new Promise((r) => { closeCredits = () => { e.input.pop(creditsMode); r(); }; }); };
await F.keys(e.input, 'a');
must(typeof closeCredits === 'function', 'A on Credits calls engine.pages.openCredits(engine)');
must(res === null, 'the title is still open while the credits are');
if (closeCredits) { closeCredits(); await F.flush(); await F.flush(); }
must(at(e, '>Credits') && e.input.top().name === 'title', 'after the credits close the title is there again, the cursor on Credits');
await F.keys(e.input, 'b', 'left', 'right'); must(res === null && at(e, '>Credits'), 'B, left and right do nothing');
await F.keys(e.input, 'up', 'up', 'a');
must(res === 'new', `A on New game resolves "new" (got ${JSON.stringify(res)})`);
must(e.draw.live().filter((h) => h.layer === 'page').length === 0 && e.text.live().filter((h) => h.layer === 'page').length === 0, 'closing frees everything the title drew');
must(e.input.top() && e.input.top().name === 'walk', 'closing pops the title mode');
must(e.hud.calls[e.hud.calls.length - 1] === 'show', `the walking mode is on top again, so the HUD is shown (hud calls: ${JSON.stringify(e.hud.calls)})`);
const before = e.draw.all.length; for (let i = 0; i < 4; i++) await clk.advance(50);
must(e.draw.all.length === before && sparks(e).length === 0, 'the sparks stop when the page closes');
// with a save: Continue first; START picks
({e, clk} = mk(true)); res = null; T.openTitle(e).then((v) => { res = v; }); for (let i = 0; i < 4; i++) await F.flush();
must(at(e, '>Continue') && at(e, ' New game') && at(e, ' Credits') && at(e, ' New game').y === 108 && at(e, ' Credits').y === 132, `with a save the entries are >Continue, New game, Controls, Credits (texts: ${JSON.stringify(words(e))})`);
await F.keys(e.input, 'start');
must(res === 'continue', `START on Continue resolves "continue" (got ${JSON.stringify(res)})`);
} catch (e) { failed++; console.log(`FAIL step-642: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/title.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/title.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default|setTimeout|setInterval/.test(src)) { failed++; console.log('FAIL step-642: pages/title.js must not use Phaser, window, document, timers or a default export (engine rule D0; time comes from engine.clock)'); }
console.log(failed ? 'FAIL step-642' : 'PASS step-642'); process.exit(failed ? 1 : 0);
