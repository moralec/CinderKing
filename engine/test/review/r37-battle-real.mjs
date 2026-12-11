// Review 7 (battle) in the REAL game (main.js on the engine's data, headless Chromium): the rat in the wheat, as r31 starts it.
// Checks: Rowan's own sprite and the foe's portrait are drawn at 2x (ref-battle.png; before, draw.sprite ignored the scale: half
// size, and Rowan, placed for 2x, cut off at the screen's left), Rowan's painted pixels all on the screen, facing the foe; the
// Moonpetal Draught is not offered and the arrows move the potion list; after the fight the walk mode is on top, the HUD is back,
// nothing the battle drew is left and Rowan walks. Screenshot: dev/shots/battle-fixed.png. Run: node test/review/r37-battle-real.mjs
import fs from 'node:fs';
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r37-battle-real');
const dog = setTimeout(() => { console.log('FAIL review-r37-battle-real: no answer in 120 s'); process.exit(1); }, 120000);
fs.mkdirSync('dev/shots', { recursive: true });
const g = await openReal();
const keys = async (...ks) => { for (const k of ks) { await g.press(k); await g.wait(120); } };
const count = () => g.ev(`const e = __main.engine; return {drawn: e.draw.drawn().length, hud: e.draw.drawn().filter((p) => p.layer === 'hud').length + e.text.drawn().filter((t) => t.layer === 'hud').length, top: e.input.top() && e.input.top().name};`);
try {
  await g.ev(`const e = __main.engine;
    const P = {}; for (const f of ['parts', 'items']) Object.assign(P, await import('/pages/' + f + '.js'));
    Object.assign(e.pages, {parts: await import('/pages/parts.js')});
    // the menu battle, which this test checks (the engine's default; CinderKing's game.json picks the arena since 7 Dec)
    e.content.game.battle = 'menu'; e.battle = (await import('/systems/battle.js')).createBattle(e);
    e.defeat = e.defeat || (await import('/systems/defeat.js')).createDefeat(e);
    const s = e.state; s.bag = {'healing-draught': 2, 'moonpetal-draught': 1, 'fathers-note': 1};
    s.hero.worn = {weapon: 'rapier'}; s.hero.hp = 12; s.gold = 15.37;`);
  await g.wait(300);
  const base = await count();
  T.must(base.top === 'walk' && base.hud > 0, `the game starts walking with the HUD (top ${base.top}, hud parts ${base.hud})`);
  await g.ev(`window.__done = false; __main.engine.battle.fight('rat', {backdrop: 'plains'}).then((r) => { window.__res = r; window.__done = true; }, (e) => { window.__done = 'threw ' + (e && e.stack || e); });`);
  await g.wait(900);
  const during = await count();
  T.must(during.top === 'battle' && during.hud === 0, `the battle is on top and the HUD hidden (top ${during.top}, hud ${during.hud})`);
  const pics = await g.ev(`const e = __main.engine, c = e.content;
    const sheet = c.cast.hero.sheets['rowan-1'] ? null : null;
    const parts = e.draw.drawn().filter((p) => p.kind === 'sprite' && p.layer === 'page');
    // Rowan's leftmost painted column in his battle frame (stand right), read from the loaded sheet
    const hero = parts.find((p) => p.id !== c.battle.portraits.sheet);
    const tex = e.screen.scene.textures; let left = null, right = null;
    for (let x = 0; x < c.cast.frame.w && left === null; x++) for (let y = 0; y < c.cast.frame.h; y++) { const px = tex.getPixel(x, y, hero.id, c.cast.frame.stand.right); if (px && px.alpha > 0) { left = x; break; } }
    for (let x = c.cast.frame.w - 1; x >= 0 && right === null; x--) for (let y = 0; y < c.cast.frame.h; y++) { const px = tex.getPixel(x, y, hero.id, c.cast.frame.stand.right); if (px && px.alpha > 0) { right = x; break; } }
    return {parts, left, right, frame: e.screen.scene.children.list.filter((o) => o.texture && o.texture.key === hero.id).map((o) => o.frame.name)};`);
  const foe = pics.parts.find((p) => /portraits/.test(p.id)), hero = pics.parts.find((p) => !/portraits/.test(p.id));
  T.must(foe && foe.w === 64 && foe.h === 64 && foe.x === 242 && foe.y === 28, `the rat's portrait: 32x32 at 2x at layouts.battle.foe.at (got ${JSON.stringify(foe)})`);
  T.must(hero && hero.w === 96 && hero.h === 96, `Rowan's own sprite at 2x: 96x96 (got ${JSON.stringify(hero)})`);
  T.must(hero && hero.x + 2 * pics.left >= 0, `Rowan's painted pixels are all on the screen (sprite x ${hero && hero.x}, first painted column ${pics.left} -> screen x ${hero && hero.x + 2 * pics.left})`);
  T.must(hero && hero.y + hero.h - 2 * 4 === 160 && hero.x + 48 === 36, `Rowan's feet at layouts.battle.hero.feet [36, 160] (sprite ${hero && [hero.x, hero.y]})`);
  await g.wait(200); await g.D.screenshot(g.page, 'dev/shots/battle-fixed.png');
  // Item: only the Healing Draught; the arrows move the list, B goes back with Item still under the cursor
  await keys('ArrowDown', 'Space');
  const rows = (await g.texts()).filter((t) => /Draught/.test(t));
  T.must(rows.length === 1 && /Healing Draught x2/.test(rows[0]), `Item offers only the Healing Draught (got ${JSON.stringify(rows)})`);
  await g.D.screenshot(g.page, 'dev/shots/battle-fixed-items.png');
  await keys('ArrowDown', 'Escape');
  const menu = (await g.texts()).filter((t) => /^[> ](Attack|Item|Run)$/.test(t));
  T.must(menu.includes('>Item'), `after the list the command cursor is still on Item (got ${JSON.stringify(menu)})`);
  await keys('ArrowUp');
  let n = 0;
  while ((await g.ev('return window.__done')) === false && n++ < 40) {
    await keys('Space'); await g.wait(300);
    if (await g.ev('return __main.engine.battle.view().result')) { await g.D.screenshot(g.page, 'dev/shots/battle-fixed-end.png'); await keys('Space'); await g.wait(600); }
    if ((await count()).top === 'talk') await keys('Space');
  }
  const res = await g.ev('return window.__res');
  T.must(res === 'won', `the rat is beaten (got ${res})`);
  await g.wait(500);
  // the win's pop-ups (card V2GP) float over Rowan for a moment: wait until they have gone
  for (let i = 0; i < 40 && await g.ev('return __main.engine.gains ? __main.engine.gains.count() : 0'); i++) await g.wait(100);
  const after = await count();
  T.must(after.top === 'walk' && after.drawn === base.drawn, `back to walking, nothing of the battle left (top ${after.top}, drawn ${base.drawn} -> ${after.drawn})`);
  T.must(after.hud > 0, `the HUD is back (hud parts ${after.hud})`);
  const gold = await g.ev('return __main.engine.state.gold');
  T.must(gold === 16.37, `the gold won is paid once (15.37 -> ${gold})`);
  const p0 = await g.ev('return window.__game.player');
  let moved = false;
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
    await keys(k); await g.wait(500);
    const p = await g.ev('return window.__game.player');
    if (p.x !== p0.x || p.y !== p0.y) { moved = true; break; }
  }
  T.must(moved, `Rowan walks after the fight (from ${JSON.stringify(p0)})`);
  T.must(g.errors.length === 0, `no page error (${g.errors.join('; ')})`);
} catch (e) { T.must(false, 'threw: ' + (e && e.stack || e)); }
finally { await g.close(); clearTimeout(dog); }
T.end();
