// shotc.mjs - CK-161 mocks (27 Nov, author): the character sheet with Rowan's portrait and even padding; the battle with Rowan's own sprite.
import { pathToFileURL } from 'node:url';
const [game, out] = process.argv.slice(2);
const { Session } = await import(pathToFileURL('/home/moralec/Work/CinderKing/tests/lib/harness.mjs').href);
const s = await Session.start(game); const t = s.t; const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); await t.ev('T.idle(3000)');
await t.ev(`(() => { const ui = uiScene(), h = window.__game.party[0], W = SCREEN.W, H = SCREEN.H, ink = '#203020', soft = IC.soft;
  const add = o => o.setDepth(40), T = (x, y, s, c) => add(ui.add.text(x, y, s, { ...FONT, color: c || ink }));
  const g = add(ui.add.graphics()); g.fillStyle(0x203020).fillRect(0, 0, W, H); panel(g, 4, 4, W - 8, H - 8);
  // the portrait, framed like the talk box
  g.fillStyle(0x3a3430).fillRect(14, 14, 64, 64); g.lineStyle(1, 0x203020).strokeRect(13.5, 13.5, 65, 65); add(ui.add.image(14, 14, 'pt-rowan-calm').setOrigin(0));
  T(92, 16, 'Rowan, Ranger'); T(92, 30, 'Level ' + h.level);
  g.fillStyle(0x8a5a10).fillCircle(W - 52, 34, 5); g.fillStyle(0xe8b830).fillCircle(W - 52, 34, 4); g.fillStyle(0xf8e070).fillRect(W - 54, 31, 2, 3); T(W - 42, 30, String(window.__game.gold));
  T(92, 48, 'XP'); g.fillStyle(0xd0d4c4).fillRect(116, 49, 120, 6); g.lineStyle(1, 0x203020).strokeRect(115.5, 48.5, 121, 7); g.fillStyle(0x58a0d8).fillRect(116, 49, Math.max(1, Math.round(120 * (h.xp || 0) / 300)), 6); T(244, 48, (h.xp || 0) + '/300');
  T(92, 62, 'HP'); g.fillStyle(0xd0d4c4).fillRect(116, 63, 120, 6); g.lineStyle(1, 0x203020).strokeRect(115.5, 62.5, 121, 7); g.fillStyle(0x58a048).fillRect(116, 63, Math.round(120 * h.hp / h.maxHp), 6); T(244, 62, h.hp + '/' + h.maxHp);
  g.lineStyle(1, 0x203020).lineBetween(14, 90, W - 14, 90);
  T(14, 100, 'ABILITY SCORES', soft); T(172, 100, 'ATTACK', soft);
  const ab = [['STR', 16, '+3'], ['DEX', 14, '+2'], ['CON', 15, '+2'], ['INT', 9, '-1'], ['WIS', 13, '+1'], ['CHA', 11, '+0']];
  ab.forEach(([a, v, m], j) => T(14, 116 + j * 12, a + '  ' + String(v).padStart(2) + '  ' + m));
  T(172, 116, 'Attack   +5'); T(172, 128, 'Damage    4'); T(172, 148, 'DEFENSE', soft); T(172, 164, 'Armor Class 12'); T(172, 176, 'Speed   30 ft');
  g.lineStyle(1, 0x203020).lineBetween(14, 196, W - 14, 196); T(14, 208, 'A: details', soft); T(W - 14 - 64, 208, 'B: back', soft);
  return true })()`);
await sleep(400); await t.shot(out + '/C-party.png');
await t.ev('location.reload()'); await sleep(2500);
await s.close();
// battle: Rowan's own walking sprite (facing right, 2x) in place of the old placeholder
const s2 = await Session.start(game); const t2 = s2.t;
await t2.play(); await t2.ev('window.__game.actions.setEncounters(false)'); await t2.ev('T.shut()');
const id = await t2.ev(`(DB.monsters && (Array.isArray(DB.monsters) ? DB.monsters[0].id : Object.keys(DB.monsters)[0])) || null`);
await t2.ev(`window.__game.actions.forceBattle(${JSON.stringify(id)})`); await sleep(1200);
await t2.ev(`(() => { const V = BattleView, rid = People.has('rowan-' + Outfit.frame()) ? 'rowan-' + Outfit.frame() : 'rowan';
  V.me.setAlpha(0); const sp = uiScene().add.sprite(44, SCREEN.MAP - 14, People.key(rid), People.stand('right')).setScale(2).setOrigin(0.5, 1).setDepth(8); return true })()`);
await sleep(400); await t2.shot(out + '/C-battle.png'); await s2.close(); console.log('ok');
