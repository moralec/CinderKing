// shotb2.mjs - CK-161 option B with the author's HUD (27 Nov): HP bar, level + XP bar, a gold coin and the number. node shotb2.mjs <game> <out>
import { pathToFileURL } from 'node:url';
const [game, out] = process.argv.slice(2);
const { Session } = await import(pathToFileURL('/home/moralec/Work/CinderKing/tests/lib/harness.mjs').href);
const s = await Session.start(game); const t = s.t; const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); await t.ev('T.idle(3000)');
const hud = (variant) => t.ev(`(() => { const ui = uiScene(), h = window.__game.party[0], g0 = window.__game.gold;
  if (ui.__hud) ui.__hud.forEach(o => o.destroy()); ui.__hud = []; const add = o => { ui.__hud.push(o); return o.setDepth(30); };
  for (const o of [Hud.zone, ui.hpLine, ui.counter, Hud.hint]) if (o) o.setVisible(false); for (const sc of window.game.scene.getScenes(true)) { const walk = o => { if (o.list) o.list.forEach(walk); if (o.type === 'Text' && /gp$|START: menu|^Lv \d/.test(o.text)) o.setAlpha(0); }; sc.children.list.forEach(walk); }
  const F = { ...FONT, color: '#f8f8e8' }, xp = h.xp || 0, next = 300;
  const g = add(ui.add.graphics()); g.fillStyle(0x203020, 0.85).fillRoundedRect(4, 4, 112, 34, 3); g.lineStyle(1, 0x587058).strokeRoundedRect(4.5, 4.5, 111, 33, 3);
  add(ui.add.text(9, 8, 'HP', F)); g.fillStyle(0x101810).fillRect(30, 9, 80, 6); g.fillStyle(0x58a048).fillRect(30, 9, Math.round(80 * h.hp / h.maxHp), 6);
  add(ui.add.text(9, 22, 'Lv' + h.level, F)); g.fillStyle(0x101810).fillRect(38, 25, 72, 4); g.fillStyle(0x58a0d8).fillRect(38, 25, Math.max(1, Math.round(72 * xp / next)), 4);
  // the gold: a coin and the number, top right
  const W = SCREEN.W; g.fillStyle(0x203020, 0.85).fillRoundedRect(W - 52, 4, 48, 16, 3); g.lineStyle(1, 0x587058).strokeRoundedRect(W - 51.5, 4.5, 47, 15, 3);
  g.fillStyle(0x8a5a10).fillCircle(W - 42, 12, 5); g.fillStyle(0xe8b830).fillCircle(W - 42, 12, 4); g.fillStyle(0xf8e070).fillRect(W - 44, 9, 2, 3);
  add(ui.add.text(W - 34, 8, String(g0), { ...FONT, color: '#f8e070' })); return true })()`);
await hud(); await sleep(400); await t.shot(out + '/B2-map.png');
const i = await t.ev(`DB.world.quests.side.findIndex(q => q.id === 'lost-things')`);
const st = await t.ev(`T.standBy(T.quest('side', ${i}).steps[0].at)`); await t.arrow(st.dir, 150); await t.A(400);
for (let k = 0; k < 8 && !(await t.ev('typeof Talk==="object" && Talk.choosing()')); k++) await t.A(300);
await hud(); await sleep(300); await t.shot(out + '/B2-talk.png'); await s.close(); console.log('ok');
