// r54: music (docs/designs/music/DESIGN.md, approved 2 Dec). Real game, headless Chromium (muted: the test reads the tune and the
// loop the engine plays, audio.playing(), and the sounds Phaser holds, not the sound itself). The title plays its tune until New game's
// cover appears, where the village tune takes over (the author, 10 Dec); the village tune once Rowan walks; a door changes it; the same tune asked again is not restarted; a tune
// replaced before it loaded never plays; no more than five tunes are cached (F6: two before 14 Dec); the storm night in Rowan's house is the rain only, and so
// is a Continue from a save made then; the morning has birdsong in the village and none in the Kettle; sounds and loops are loaded at
// boot (before 2 Dec none ever was).
// Run from engine/ (or a laid-out copy): node test/review/r54-music-real.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r54-music-real');
const dog = setTimeout(() => { console.log('FAIL review-r54-music-real: no answer in 150 s'); process.exit(1); }, 150000);
const g = await openReal({ newGame: false });
const now = () => g.ev('return __main.engine.audio.playing();');
const tunesHeld = () => g.ev(`const s = __main.engine.screen.scene; return {
  cached: s.cache.audio.getKeys().filter((k) => k.startsWith('music:')),
  playing: s.sound.getAllPlaying().map((x) => x.key).filter((k) => k.startsWith('music:')) };`);
const shut = async () => { for (let i = 0; i < 30 && await g.ev('return !!window.__game.dialogueOpen;'); i++) { await g.press('Space'); await g.wait(250); } };
// as r53 enters a room: not awaited in the page (a room may open a talk on entry, which waits for a key), then idle with talks closed
const enter = async (ref, from = 'brindlemere') => { await g.ev(`__main.engine.walk.enter('${ref}', '${from}'); return 1;`); await g.wait(1200); await shut(); await g.idle(8000); await g.wait(200); };
try {
  // 1. the title and the sounds loaded at boot
  await g.waitFor('window.__game && window.__game.mode === "title" && window.__game.idle', 15000);
  T.must((await now()).music === 'a-meeting-in-the-forest', `the title plays its tune (${JSON.stringify(await now())})`);
  const sfx = await g.ev(`const c = __main.engine.screen.scene.cache.audio; const ids = ['thunder', 'bell', 'door', 'rain', 'birdsong'];
    for (let i = 0; i < 50 && ids.some((id) => !c.exists('sfx:' + id)); i++) await new Promise((r) => setTimeout(r, 100));
    return ids.filter((id) => !c.exists('sfx:' + id));`);
  // loaded once the title is up, not before it (10 Dec: the phone saw black while seventy files fought the title's): within 5 s of it
  T.must(sfx.length === 0, `sounds and loops are loaded while the title shows (missing: ${sfx.join(', ') || 'none'})`);

  // 2. New game: the title's tune stops the moment the cover appears (the author, 10 Dec: "change to the map music the moment the
  // chapter screen appears"); the village tune once the cover closes and Rowan walks
  let coverTune = null;
  for (let i = 0; i < 40 && !(await g.ev('return window.__game.mode === "walk" && window.__game.idle;')); i++) {
    const mode = await g.ev('return window.__game.mode;');
    if (String(mode).startsWith('page:cover') && coverTune === null) coverTune = (await now()).music;
    if (await g.ev('return window.__game.idle;')) await g.press('Space');
    await g.wait(300);
  }
  // 10 Dec: the cover's own tune (the narrator's bed, card V2CV) starts as it appears; the village tune comes when it closes
  T.must(coverTune === 'cover-bed-prologue', `the Prologue's own tune starts as its cover appears (${coverTune})`);
  for (let i = 0; i < 30 && await g.ev('return !!window.__game.dialogueOpen;'); i++) { await g.press('Space'); await g.wait(250); }
  await g.idle(8000);
  T.must((await now()).music === 'town-streets', `walking in Brindlemere: Town Streets (${JSON.stringify(await now())})`);

  // 3. doors change the tune
  await enter('rowan-house#door');
  T.must((await now()).music === 'suonatore-di-liuto', `Rowan's house: Suonatore di Liuto (${JSON.stringify(await now())})`);
  await enter('fenn-store#door');
  T.must((await now()).music === 'pippin-the-hunchback', `Fenn's store: Pippin the Hunchback, the shop tune by kind of place (9 Dec, c21203d) (${JSON.stringify(await now())})`);
  for (let i = 0; i < 40 && !(await tunesHeld()).playing.includes('music:pippin-the-hunchback'); i++) await g.wait(100);
  T.must((await tunesHeld()).playing.includes('music:pippin-the-hunchback'), `its file loads and plays (${JSON.stringify(await tunesHeld())})`);

  // 4. the same tune asked again carries on (one sound, not a second)
  await g.ev(`__main.engine.audio.music('pippin-the-hunchback'); return 1;`); await g.wait(400);
  const same = (await tunesHeld()).playing.filter((k) => k === 'music:pippin-the-hunchback').length;
  T.must(same === 1, `asking for the tune that plays does not restart it (${same} playing)`);

  // 5. a tune replaced before it loaded never plays
  await g.ev(`const a = __main.engine.audio; a.music('if-my-complaints'); a.music('minstrel-guild'); return 1;`);
  for (let i = 0; i < 50 && !(await tunesHeld()).playing.includes('music:minstrel-guild'); i++) await g.wait(100);
  await g.wait(600);
  const held = await tunesHeld();
  T.must(held.playing.includes('music:minstrel-guild') && !held.playing.includes('music:if-my-complaints'),
    `only the last tune asked for plays (${JSON.stringify(held.playing)})`);
  // engine audit F6 (14 Dec): the one playing, the last three let go and the battle tune (r97); before, two
  T.must(held.cached.length <= 5, `no more than five tunes are cached (${JSON.stringify(held.cached)})`);

  // 6. the storm night: Rowan's house is the rain only
  await g.ev(`const s = __main.engine.state; if (!s.flags.includes('storm-night')) s.flags.push('storm-night'); s.flags = s.flags.filter((f) => f !== 'morning'); return 1;`);
  await enter('rowan-house#door');
  let p = await now();
  T.must(p.music === null && p.loop === 'rain', `the storm night in Rowan's house: no tune, the rain (${JSON.stringify(p)})`);
  // ... and a Continue from a save made then
  await g.ev(`const e = __main.engine; const { writeSave } = await import('/core/store.js'); const { continueGame } = await import('/main.js');
    e.audio.music('minstrel-guild'); e.audio.loop(null);
    writeSave(e.state, e.storage, new Date().toISOString(), e.content); continueGame(e); return 1;`);
  await g.wait(1200); await shut(); await g.idle(8000); await g.wait(200);
  p = await now();
  T.must(p.music === null && p.loop === 'rain', `a Continue from a save made that night: no tune, the rain (${JSON.stringify(p)})`);

  // 7. the morning: birdsong in the village while Maren waits, none in the Kettle
  await g.ev(`const s = __main.engine.state; s.flags.push('morning'); s.quests['the-restless-crypt'] = {stage: 0}; return 1;`);
  await enter('brindlemere#kettle', 'brass-kettle');
  p = await now();
  T.must(p.music === 'town-streets' && p.loop === 'birdsong', `the morning in the village: Town Streets and birdsong (${JSON.stringify(p)})`);
  await enter('brass-kettle#door');
  p = await now();
  T.must(p.music === 'taverna' && p.loop === null, `the Kettle that morning: Taverna, no birdsong (${JSON.stringify(p)})`);
  const errs = g.errors.filter((e) => !/Failed to load resource.*assets\/music\//.test(e));
  T.must(errs.length === 0, `no page errors (${errs.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
