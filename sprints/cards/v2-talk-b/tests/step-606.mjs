// step 606 (main.js): node plans/v2-talk-b/tests/step-606.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-606: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-606: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-b/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
let g = null;
try {
  g = await B.openGame();
  const q = await g.ev(`return __main.engine.state.quests;`);
  must(q['lost-things'] && q['lost-things'].stage === 0 && q['lost-things'].done === false, `at New game the pack's start script ran ({quest: lost-things, to: on}): got ${JSON.stringify(q)}`);
  // the handler table, command by command
  const t0 = Date.now();
  const r = await g.ev(`const e = __main.engine; const t = Date.now();
    await e.runner.run([{place: 'elder-maren', at: 'brindlemere#reeds', facing: 'up'}, {face: 'elder-maren', dir: 'left'}, {wait: 300},
      {overlay: 'night'}, {move: 'rowan', path: ['left', 'left']}, {'set-flag': 'morning'}, {if: 'morning', do: [{overlay: null}], else: [{'set-flag': 'never'}]},
      {hint: 'Hm.', ms: 100}, {fade: 'out', ms: 60}, {fade: 'in', ms: 60}, {place: 'pella-thrushcombe', at: null}]);
    const a = {ms: Date.now() - t, maren: e.actors.where('elder-maren'), rowan: e.actors.where('rowan'), pella: e.actors.where('pella-thrushcombe'),
      flags: e.state.flags.slice(), light: e.draw.drawn().filter((d) => d.layer === 'light').length, black: e.fx.isBlack()};
    await e.runner.run([{move: 'rowan', to: 'brindlemere#rowan-gate'}]); a.gate = e.actors.where('rowan');
    return a;`);
  must(r.maren && r.maren.x === 29 && r.maren.y === 29 && r.maren.facing === 'left', `place puts a person on a spot at once, face turns them (Maren at the reeds 29,29 facing left; got ${JSON.stringify(r.maren)})`);
  must(r.rowan && r.rowan.x === 41 && r.rowan.y === 33, `move with a path walks step by step (Rowan two cells west: 41,33; got ${JSON.stringify(r.rowan)})`);
  must(r.ms >= 300 + 2 * 150, `wait waits by the clock, each command to its end (the script took ${r.ms} ms)`);
  must(r.flags.includes('morning') && !r.flags.includes('never'), `set-flag goes through core/effects.js; if is the runner's (flags: ${JSON.stringify(r.flags)})`);
  must(r.light === 0 && r.black === false, `overlay null takes the light away; fade out then in leaves the screen clear (light parts ${r.light}, black ${r.black})`);
  must(r.pella === null, 'place with at: null takes a person off the map');
  must(r.gate && r.gate.x === 43 && r.gate.y === 35, `move with to walks the shortest way to a place (rowan-gate 43,35; got ${JSON.stringify(r.gate)})`);
  // give shows the received line in the box, and waits for A
  await g.ev(`__main.p = __main.engine.runner.run([{give: [], gold: 5}]).then(() => 'done'); return true;`); await g.wait(300);
  const tx = await g.ev(`return __main.engine.text.drawn().map((t) => t.text);`);
  must(tx.includes('Rowan received 5 gp.'), `give shows the received line (texts.received) in the box (texts: ${JSON.stringify(tx)})`);
  await g.press('Space'); await g.wait(200);
  must(await g.ev(`return await __main.p;`) === 'done' && await g.ev(`return __main.engine.state.gold;`) === 20, 'A closes it and the gold is 20');
  must(await g.ev(`try { await __main.engine.runner.run([{sound: 'thunder'}, {loop: 'rain'}, {cover: 'prologue'}]); return 'ran'; } catch (e) { return e.message; }`) === 'ran', 'sound, loop and cover are placeholders that resolve (New game runs the pack start script with a cover)');
  must(/unknown command/.test(await g.ev(`try { await __main.engine.runner.run([{dance: 'jig'}]); return 'ran'; } catch (e) { return e.message; }`)), 'a word with no handler rejects with "unknown command"');
  const tr = await g.ev(`const e = __main.engine; await e.runner.run([{travel: 'rowan-house#door', facing: 'up'}]); return {map: e.map.current().id, rowan: e.actors.where('rowan')};`);
  must(tr.map === 'rowan-house' && tr.rowan.x === 7 && tr.rowan.y === 9 && tr.rowan.facing === 'up', `travel takes Rowan to another map and turns him to its facing (got ${JSON.stringify(tr)})`);
  // the whole thing with real keys: Pella hands over the quest, then her replies
  await g.ev(`const e = __main.engine; await e.walk.enter('brindlemere#rowan', null); e.state.flags = []; await e.walk.refresh(); await e.actors.put('rowan', 11, 26, 'left'); return true;`);
  await g.wait(300);
  const texts = () => g.ev(`return __main.engine.text.drawn().map((t) => t.text);`);
  await g.press('Space'); await g.wait(400);
  let t = await texts();
  must(t.includes('Pella') && t.some((x) => /Orwyn's lost his things/.test(x)), `a real Space facing Pella opens her talk: her name and greeting (texts: ${JSON.stringify(t)})`);
  must(await g.ev(`return window.__game.mode;`) === 'talk', 'while the box waits the top mode is the talk box');
  await g.press('Space'); await g.wait(300); await g.press('Space'); await g.wait(300);
  t = await texts();
  must(t.includes('Quest added: Lost Things'), `after her pages, her do moves the quest: "Quest added: Lost Things" (texts: ${JSON.stringify(t)})`);
  await g.press('Space'); await g.wait(400);
  must(await g.ev(`return __main.engine.state.quests['lost-things'].stage;`) === 1 && await g.ev(`return window.__game.mode;`) === 'walk', 'the quest is at stage 1 and the walking mode is back on top');
  await g.press('Space'); await g.wait(400);
  t = await texts();
  must(t.includes('Anything to eat?') && t.includes('See you, Pella') && t.includes('▶'), `the next A: her replies with the cursor (texts: ${JSON.stringify(t)})`);
  await g.press('ArrowDown'); await g.wait(100); await g.press('Space'); await g.wait(400);
  t = await texts();
  must(t.some((x) => /Bread and a heel of cheese/.test(x)), `down, A: her answer (texts: ${JSON.stringify(t)})`);
  await g.press('Space'); await g.wait(300); await g.press('Space'); await g.wait(400);
  t = await texts();
  must(t.includes('See you, Pella') && !t.includes('Anything to eat?'), `after the answer and its do the replies come back without "Anything to eat?" (texts: ${JSON.stringify(t)})`);
  await g.press('Escape'); await g.wait(300);
  t = await texts();
  must(t.some((x) => /Orwyn was in early/.test(x)), `B picks "See you, Pella": her last words (texts: ${JSON.stringify(t)})`);
  await g.press('Space'); await g.wait(500);
  const end = await g.ev(`return {flags: __main.engine.state.flags.slice(), mode: window.__game.mode, idle: window.__game.idle, box: __main.engine.talk.open()};`);
  must(end.flags.includes('fed') && end.mode === 'walk' && end.idle === true && end.box === false, `the talk is over: fed is set, walking again, idle (got ${JSON.stringify(end)})`);
  must(g.errors.length === 0, `no errors in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (e) { must(false, 'browser: ' + (e && e.message)); } finally { if (g) await g.close(); }
} catch (e) { failed++; console.log(`FAIL step-606: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
if (/\bPhaser\b|window\.__game|export default/.test(src)) { failed++; console.log('FAIL step-606: main.js must not use Phaser, window.__game or a default export (engine rule D0)'); }
if (/\b(320|240)\b/.test(src)) { failed++; console.log('FAIL step-606: main.js must not write a screen number (320, 240): sizes come from config.js'); }
console.log(failed ? 'FAIL step-606' : 'PASS step-606'); process.exit(failed ? 1 : 0);
