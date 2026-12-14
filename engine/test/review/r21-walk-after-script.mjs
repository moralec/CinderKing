// Review 5 (talk), r21: what the walk does after every script (systems/walk.js). A thing whose script travels leaves the screen black
// unless the walk fades in when the script ends (DESIGN 4.3); a talk whose do gives gold refreshes the HUD as a thing's does; a
// press while the walk is busy (a fade of enter) does not start the waiting triggers under it. Node, the card's walk stand-ins.
// Run from the build folder: node test/review/r21-walk-after-script.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url';
import {harness, load} from './_lib.mjs';
const T = harness('r21-walk-after-script');
const {walkEngine} = await import(pathToFileURL(path.resolve('test/fixtures/v2-talk-b/tests/walkfix.mjs')).href);
const W = await load('systems/walk.js');
const {e, log} = await walkEngine();
const walk = e.walk = W.createWalk(e);
e.hud = {refresh: async () => { log.push('hud'); }};
await walk.enter('brindlemere#rowan', null);
// 1. a thing whose entry travels
e.content.pack.things = [{id: 'trapdoor', at: 'brindlemere#reeds', says: [{do: [{travel: 'rowan-house#door'}]}]}];
await walk.refresh();
await e.actors.put('rowan', 29, 30, 'up');
log.length = 0;
await walk.mode.press('a');
T.must(e.map.current().id === 'rowan-house', `the thing's script travelled (map ${e.map.current().id})`);
T.must(e.fx.isBlack() === false && log[log.length - 1] === 'fade in', `after the script ends the screen fades in (black ${e.fx.isBlack()}; log tail ${JSON.stringify(log.slice(-3))})`);
// 2. a talk whose do gives gold
await walk.enter('brindlemere#rowan', null);
e.content.pack.talks['pella-thrushcombe'] = [{greet: ['Here.'], do: [{give: [], gold: 5}]}];
await walk.refresh();
await e.actors.put('rowan', 11, 26, 'left');
log.length = 0;
await walk.mode.press('a');
// 30 Nov (card V2GP): gold shows as a pop-up, not a received line: the HUD is refreshed after the talk's line and its do
const said = log.findIndex((l) => l.startsWith('say ') && /Here\./.test(l));
T.must(said >= 0 && log.indexOf('hud', said) > said, `after a talk's do changed the gold, the HUD is refreshed (log: ${JSON.stringify(log.filter((l) => l === 'hud' || l.startsWith('say ')))})`);
// 3. no drain under a fade
let release = null; const fade0 = e.fx.fade;
e.fx.fade = (dir) => new Promise((r) => { release = () => { fade0(dir).then(r); }; });
e.content.pack.triggers = [{id: 'zz', on: 'enter', map: 'nowhere', do: [{say: ['Under the fade?']}]}];
e.said.length = 0;
const entering = walk.enter('rowan-house#door', 'brindlemere');
await new Promise((r) => setImmediate(r));
e.triggers.fire('enter', {map: 'nowhere', from: null});
const p = walk.mode.press('a');
await new Promise((r) => setTimeout(r, 20));
T.must(e.said.length === 0, `a press while enter is fading does not drain the waiting triggers under it (said ${JSON.stringify(e.said.map((s) => s.pages))})`);
e.fx.fade = fade0; while (release) { const r = release; release = null; r(); await new Promise((r) => setTimeout(r, 5)); }
await entering; await p;
T.end();
