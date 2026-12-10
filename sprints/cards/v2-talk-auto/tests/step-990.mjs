// step 990 (systems/talk.js, pages/menu.js, main.js, systems/battle.js: messages after an action go by themselves):
// node plans/v2-talk-auto/tests/step-990.mjs   (in the build folder; exit 0 = pass)
// Play notes 7 Dec #7 (the author): "messages after an action [e.g. "Game saved"] should not wait for another A before they disband".
// talk.say(pages, who, mood, {auto: ms}): each drawn page turns by itself once ms have passed on engine.clock; A still turns it at
// once; no number (or no clock): A only, as before. "Game saved.", the quest-added line and the level-up line pass
// layouts.talk.game.auto_ms; the save's failure and every other line wait for A.
// The runner's build is the engine alone: the game's data is read from CinderKing's folder when the build has no data/.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-990: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-990: the test froze (a say never settled)'); process.exit(1); }, 20000);
try {
  const here = path.dirname(new URL(import.meta.url).pathname);
  const F = await import(pathToFileURL(path.join(here, 'fakes.mjs')).href);
  const GAME = fs.existsSync('data/game.json') ? process.cwd() : (process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking');
  const f = path.resolve(process.cwd(), 'systems/talk.js');
  const src = fs.readFileSync(f, 'utf8');
  must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/talk.js: named exports only, no Phaser, window or document');
  const { createTalk } = await import(pathToFileURL(f).href + '?t=' + Date.now());
  const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
  const watch = (p) => { const st = { state: 'pending' }; p.then((v) => Object.assign(st, { state: 'resolved', value: v }), (e) => Object.assign(st, { state: 'rejected', message: String(e && e.message) })); return st; };
  // a clock the test moves: after(ms) settles when tick() passes its deadline
  const mkClock = () => { let now = 0; const waits = []; return { now: () => now, after: (ms) => new Promise((r) => waits.push({ at: now + ms, r })),
    asked: () => waits.map((w) => w.at), tick: async (ms) => { now += ms; for (const w of waits.splice(0)) (w.at <= now ? w.r() : waits.push(w)); await flush(); } }; };
  const mkEngine = () => { const content = F.loadGame(GAME); const input = F.fakeInput(); input.push({ name: 'walk', press() {} });
    return { config: { SCREEN: { W: 320, H: 240 }, TILE: 16, FONT: { size: 8 } }, content, screen: F.fakeScreen(GAME), draw: F.fakeDraw(), text: F.fakeText(), input, hud: F.fakeHud() }; };
  const boxTexts = (e) => e.text.live().filter((h) => h.visible && h.str !== '' && h.layer === 'box').map((h) => h.str);
  // 1. auto 1600: the page waits, then goes by itself without A
  {
    const e = mkEngine(); e.clock = mkClock(); const t = createTalk(e);
    const s = watch(t.say([{ text: 'Game saved.' }], null, null, { auto: 1600 })); await flush();
    must(s.state === 'pending' && boxTexts(e).some((x) => /Game saved/.test(x)), `auto: the page is drawn and waits (got ${s.state}, ${JSON.stringify(boxTexts(e))})`);
    must(e.clock.asked().includes(1600), `auto: the clock is asked for 1600 ms (got ${JSON.stringify(e.clock.asked())})`);
    await e.clock.tick(1000);
    must(s.state === 'pending', `auto: still shown after 1000 ms (got ${s.state})`);
    await e.clock.tick(700);
    must(s.state === 'resolved' && s.value === true, `auto: gone by itself after 1700 ms, resolving true (got ${JSON.stringify(s)})`);
    must(!boxTexts(e).some((x) => /Game saved/.test(x)) && e.input.top().name === 'walk', `auto: the box is cleared and the walk is on top again (got ${JSON.stringify(boxTexts(e))}, ${e.input.top().name})`);
  }
  // 2. A before the time: at once; the late timer then does nothing (the next say is not cut short)
  {
    const e = mkEngine(); e.clock = mkClock(); const t = createTalk(e);
    const s = watch(t.say([{ text: 'Game saved.' }], null, null, { auto: 1600 })); await flush();
    e.input.press('a'); await flush();
    must(s.state === 'resolved' && s.value === true, `auto: A turns it at once (got ${JSON.stringify(s)})`);
    const n = watch(t.say([{ text: 'Next.' }], null, null)); await flush();
    await e.clock.tick(2000);
    must(n.state === 'pending', `the first say's timer does not turn the next page (got ${n.state})`);
    e.input.press('a'); await flush();
    must(n.state === 'resolved', `the next page still turns with A (got ${n.state})`);
  }
  // 3. two pages with auto: each gets its own time
  {
    const e = mkEngine(); e.clock = mkClock(); const t = createTalk(e);
    const s = watch(t.say([{ text: 'One.' }, { text: 'Two.' }], null, null, { auto: 500 })); await flush();
    await e.clock.tick(600);
    must(s.state === 'pending' && boxTexts(e).some((x) => /Two/.test(x)), `auto: the first page went, the second is shown (got ${s.state}, ${JSON.stringify(boxTexts(e))})`);
    await e.clock.tick(600);
    must(s.state === 'resolved', `auto: the second page goes too (got ${s.state})`);
  }
  // 4. no auto (or no clock): A only, as before
  {
    const e = mkEngine(); e.clock = mkClock(); const t = createTalk(e);
    const s = watch(t.say([{ text: 'Read me.' }], null, null)); await flush(); await e.clock.tick(10000);
    must(s.state === 'pending', `no auto: the page waits for A however long (got ${s.state})`);
    e.input.press('a'); await flush(); must(s.state === 'resolved', 'no auto: A turns it');
    const e2 = mkEngine(); const t2 = createTalk(e2);
    const s2 = watch(t2.say([{ text: 'Game saved.' }], null, null, { auto: 1600 })); await flush();
    must(s2.state === 'pending', `auto with no clock: waits for A (got ${s2.state})`);
    e2.input.press('a'); await flush(); must(s2.state === 'resolved', 'auto with no clock: A turns it');
  }
  // 5. the callers: each passes layouts.talk.game.auto_ms for its line only
  const read = (rel) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const menu = read('pages/menu.js'), main = read('main.js'), battle = read('systems/battle.js');
  const near = (s, a, b, d = 400) => { for (let i = s.indexOf(a); i >= 0; i = s.indexOf(a, i + 1)) if (s.slice(Math.max(0, i - d), i + d).includes(b)) return true; return false; };
  must(near(menu, 'texts.saved', 'auto') && near(menu, 'texts.saved', 'auto_ms'), 'pages/menu.js: "Game saved." passes auto with layouts.talk.game.auto_ms');
  must(/ok\s*\?\s*\{\s*auto/.test(menu) || /auto:\s*ok\s*\?/.test(menu), 'pages/menu.js: only the success goes by itself (the failure waits for A)');
  must(near(main, 'questAdded', 'auto', 600) && near(main, 'questAdded', 'auto_ms', 600), 'main.js: the quest-added line passes auto with layouts.talk.game.auto_ms');
  must(near(battle, 'level_up', 'auto') && near(battle, 'level_up', 'auto_ms'), 'systems/battle.js: the level-up line passes auto with layouts.talk.game.auto_ms');
} catch (err) { failed++; console.log(`FAIL step-990: ${err && err.stack || err}`); }
clearTimeout(dog);
if (failed) { console.log(`FAIL step-990 (${failed})`); process.exit(1); }
console.log('PASS step-990'); process.exit(0);
