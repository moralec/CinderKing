// One real fight in the fights game (?arena) against FOE, Rowan at level 3; a screenshot as often as the browser gives one, with the
// fighters' states, until the fight is over (or 75 s). Rowan: walks in, strikes, backs off, waits, now and then hops back.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const SUITE = '/home/moralec/Work/CinderKing/tests';
const D = await import(pathToFileURL(path.join(SUITE, 'lib', 'driver.mjs')).href);
const H = await import(pathToFileURL(path.join(SUITE, 'lib', 'harness.mjs')).href);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [OUT, FOE] = [process.argv[2], process.argv[3]];
fs.mkdirSync(OUT, { recursive: true });
const server = await H.serve(process.cwd()); const browser = await D.launch({ width: 640, height: 480 });
const log = [];
try {
  const page = await D.openPage(browser, `http://127.0.0.1:${server.port}/test/review/assets/game.html?arena`);
  const top = () => D.evaluate(page, `(window.__main && window.__main.engine && window.__main.engine.input.top() || {}).name || null`);
  for (let i = 0; i < 150 && (await top()) !== 'page:practice'; i++) await wait(100);
  const idx = await D.evaluate(page, `(() => { const C = window.__main.engine.content, mv = C.battle.moves; return C.srd.monsters.monsters.filter((m) => mv[m.id] && mv[m.id].frames && C.battle.portraits.monsters[m.id]).map((m) => m.id).indexOf(${JSON.stringify(FOE)}) })()`);
  if (idx < 0) throw new Error('not in the list: ' + FOE);
  let picked = false;
  const pick = async () => { for (let i = 0; i < 150 && (await top()) !== 'page:practice'; i++) { await D.press(page, 'Space'); await wait(250); }
    if (!picked) for (let i = 0; i < idx; i++) { await D.press(page, 'ArrowDown'); await wait(40); }
    picked = true;
    await D.press(page, 'Space'); await wait(600); };
  await pick();
  const t0 = Date.now(); let n = 0, live = 0, fights = 1, phase = 0, phaseAt = Date.now(), held = null;
  const plan = [['ArrowRight', 600], ['Space', 0], [null, 1500], ['ArrowLeft', 400], [null, 2200], ['ArrowRight', 500], ['Space', 0], [null, 700], ['Space', 0], [null, 1800], ['Y', 0], [null, 2000]];
  while (live < 350 && Date.now() - t0 < 180000) {
    const v = await D.evaluate(page, `(() => { const e = window.__main.engine, v = e.arena.view(); if (!v) return { top: (e.input.top() || {}).name }; return { fight: 0, over: v.over ?? null, foe: v.foe && v.foe.state, hero: v.hero && v.hero.state, fhp: v.foe && v.foe.hp, hhp: v.hero && v.hero.hp, gap: v.foe && v.hero ? Math.round(Math.abs(v.foe.x - v.hero.x)) : null, dice: v.tray ? v.tray.by : null } })()`);
    if (!v.foe || v.over) { if (held) { await D.keyUp(page, held); held = null; }
      // between fights: no frames; a new fight with the same foe
      if (v.over || v.top === 'page:practice') { await wait(1500); await pick(); fights++; } else await wait(100); continue; }
    v.fight = fights;
    const f = `f${String(n).padStart(4, '0')}.png`; await D.screenshot(page, path.join(OUT, f));
    log.push({ n, ms: Date.now() - t0, ...v }); n++; live++;
    const [key, ms] = plan[phase];
    if (Date.now() - phaseAt >= ms) {
      if (held) { await D.keyUp(page, held); held = null; }
      phase = (phase + 1) % plan.length; phaseAt = Date.now();
      const [k2, ms2] = plan[phase];
      if (k2 === 'Y') { const kp = { code: 'ShiftLeft', key: 'Shift', windowsVirtualKeyCode: 16 }; await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...kp }); await wait(40); await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...kp }); }
      else if (k2 && ms2 === 0) await D.press(page, k2);
      else if (k2) { await D.keyDown(page, k2); held = k2; }
    }
  }
  if (held) await D.keyUp(page, held);
  fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify(log));
  console.log(FOE, 'fights', fights, 'frames', n, 'seconds', ((Date.now() - t0) / 1000).toFixed(1), 'last', JSON.stringify(log[log.length - 1]), 'errors', page.errors.slice(0, 2));
} finally { await D.close(browser).catch(() => {}); await server.close(); }
