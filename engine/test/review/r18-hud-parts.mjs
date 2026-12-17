// Review 4 (walk), r18: pages/hud.js and pages/parts.js (D23, D24, cards 542-546) with the card's stand-ins.
// refresh() waits for its icons; a show(false) or a second refresh in that time must not leave a HUD drawn twice or drawn while hidden.
// Run from the build folder: node test/review/r18-hud-parts.mjs
import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
import {load, harness} from './_lib.mjs';
const T = harness('r18-hud-parts');
const root = path.resolve('test/fixtures/v2-walk-b/assets/game');
const F = await import(pathToFileURL(path.resolve('test/fixtures/v2-walk-b/tests/fakes.mjs')).href);
const {createHud} = await load('pages/hud.js');
const P = await load('pages/parts.js');
const {newState} = await load('core/state.js');
const json = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const game = json('data/game.json'), rules = json(game.files.srd.rules), layouts = json(game.files.layouts);

function makeEngine() {
  const e = {config: {SCREEN: {W: 320, H: 240}, TILE: 16}, screen: F.fakeScreen(root), draw: F.fakeDraw(), text: F.fakeText(),
    content: {game, layouts, items: {}, srd: {rules}, cast: json(game.files.cast)},
    map: {current: () => ({id: 'brindlemere', name: 'Brindlemere'})}};
  e.state = newState(game, rules);
  return e;
}
const hudParts = (e) => [...e.draw.live(), ...e.text.live()].filter((h) => h.layer === 'hud');
const icons = (e, key) => e.draw.live().filter((h) => h.layer === 'hud' && h.key === key).length;

{
  const e = makeEngine(), hud = createHud(e);
  await hud.refresh();
  const n = hudParts(e).length;
  T.must(n > 0 && icons(e, 'ui:heart') === 1, `one refresh draws the HUD once (${n} parts)`);
  // hidden while a refresh is still loading its icons: nothing may appear afterwards
  const p = hud.refresh(); hud.show(false); await p;
  for (let i = 0; i < 5; i++) await F.flush();
  T.must(hudParts(e).length === 0, `show(false) during a refresh leaves nothing drawn (got ${hudParts(e).length} parts on the hud layer)`);
  // two refreshes at once (gold changes twice in a script): one HUD
  await hud.show(true);
  await Promise.all([hud.refresh(), hud.refresh()]);
  T.must(icons(e, 'ui:heart') === 1 && icons(e, 'ui:coin') === 1 && hudParts(e).length === n, `two refreshes at once leave one HUD (hearts ${icons(e, 'ui:heart')}, parts ${hudParts(e).length}, should be ${n})`);
  // gold shows rounded down
  e.state.gold = 15.75; await hud.refresh();
  T.must(e.text.live().some((t) => t.layer === 'hud' && t.str === '15'), 'gold 15.75 shows as 15');
}

// parts: a colour that is not "#rrggbb" throws naming it (D0), instead of drawing a wrong colour with no word
{
  const e = makeEngine();
  const err = (f) => { try { f(); } catch (x) { return x.message; } return ''; };
  const red = err(() => P.bar(e, [0, 0, 10, 4], 1, 2, 'red'));
  T.must(/red/.test(red), `bar with ink "red" throws naming it (got "${red}"; it drew 0xed)`);
  const none = err(() => P.bar(e, [0, 0, 10, 4], 1, 2, undefined));
  T.must(/undefined|colour/.test(none), `bar with no ink throws (got "${none}"; it drew black)`);
  const short = err(() => P.panel(e, [0, 0, 10, 10], {style: {fill: '#fff', edge: null, alpha: 1, radius: 0}}));
  T.must(/#fff/.test(short), `panel fill "#fff" throws naming it (got "${short}"; it drew 0x000fff, dark blue)`);
  T.must(err(() => P.panel(e, [0, 0, 10, 10], {style: {fill: '#203020', edge: null, alpha: 1, radius: 0}})) === '', 'edge null is allowed (card 542)');
  // card 544: list lines are written in layouts.parts.ink
  const l = P.list(e, [10, 10, 80, 48], ['one', 'two'], {});
  const rows = e.text.live().filter((t) => /one|two/.test(t.str));
  T.must(rows.length === 2 && rows.every((t) => t.opts.ink === layouts.parts.ink), `list rows are in layouts.parts.ink (got ${JSON.stringify(rows.map((t) => t.opts.ink))})`);
  l.destroy();
}
T.end();
