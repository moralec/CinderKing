// r55: voices (docs/designs/narration/DESIGN.md, approved 3 Dec). Real game, headless Chromium (muted: the test reads what the engine
// asks to speak, by wrapping audio.voice, and audio.playing(), not the sound). The Prologue's cover: the music ducked, the narrator reads
// the cover's line, then each chronicle page's sentences; A cuts and goes on; after the cover the music is back and nothing speaks.
// Greetings: Orwyn's approach opens with his greeting; talking to him again on the same visit, his short line, each time; after a visit
// elsewhere, his greeting again; a line a script says (`say` with `who`) has no greeting. A voice with no file is silence at once.
// Run from engine/ (or a laid-out copy): node test/review/r55-voice-real.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
import { voiceId } from '../../audio.js';
import fs from 'node:fs';
const T = harness('review-r55-voice-real');
const dog = setTimeout(() => { console.log('FAIL review-r55-voice-real: no answer in 170 s'); process.exit(1); }, 170000);
const covers = JSON.parse(fs.readFileSync(new URL('../../data/covers.json', import.meta.url))).covers;
const audioJson = JSON.parse(fs.readFileSync(new URL('../../data/audio.json', import.meta.url)));
const pack = JSON.parse(fs.readFileSync(new URL('../../data/story/P.json', import.meta.url)));
const cast = JSON.parse(fs.readFileSync(new URL('../../data/cast.json', import.meta.url)));
const N = audioJson.narrator, pro = covers.find((c) => c.id === 'prologue');
const ow = (k) => voiceId(cast.people.orwyn.voice, pack.spoken.orwyn[k]);
const g = await openReal({ newGame: false });
const said = () => g.ev('return window.__said.splice(0);');
const now = () => g.ev('return __main.engine.audio.playing();');
const open = () => g.ev('return !!window.__game.dialogueOpen;');
// A turns pages; B leaves a list of replies (A would pick one and the talk would go on)
const closeTalk = async () => { for (let i = 0; i < 60 && (await open()); i++) { await g.press(i % 3 === 2 ? 'Escape' : 'Space'); await g.wait(250); } await g.idle(8000); };
const flat = (calls) => calls.flat().filter(Boolean);
try {
  await g.waitFor('window.__game && window.__game.mode === "title" && window.__game.idle', 15000);
  await g.ev(`const a = __main.engine.audio, v = a.voice; window.__said = []; a.voice = (ids) => { window.__said.push(ids); return v(ids); }; return 1;`);

  // 1. the cover: ducked, the line read
  await g.press('Space');
  for (let i = 0; i < 60 && !String(await g.ev('return window.__game.mode;')).startsWith('page:cover'); i++) await g.wait(100);
  await g.wait(800);
  let p = await now();
  T.must(p.duck === true, `the cover: the music is ducked (${JSON.stringify(p)})`);
  T.must(flat(await said()).includes(voiceId(N, pro.line)), 'the narrator reads the cover\'s line');
  // 2. the chronicle: each page's sentences, in order; A cuts and goes on
  await g.press('Space'); await g.wait(500);
  let first = await said();
  T.must(JSON.stringify(first.at(-1)) === JSON.stringify(pro.chronicle.slice(0, first.at(-1).length).map((s) => voiceId(N, s))),
    `the first chronicle page: its sentences, in order (${JSON.stringify(first)})`);
  const n1 = first.at(-1).length;
  await g.press('Space'); await g.wait(500);
  const second = await said();
  T.must(second.length > 0 && second.at(-1)[0] === voiceId(N, pro.chronicle[n1]), `A goes on: the next page from sentence ${n1 + 1} (${JSON.stringify(second)})`);
  T.must((await now()).duck === true, 'still ducked between the pages');
  // 3. into the village: the music back, nothing speaks
  for (let i = 0; i < 40 && !(await g.ev('return window.__game.mode === "walk" && window.__game.idle;')); i++) {
    if (await g.ev('return window.__game.idle;')) await g.press('Space');
    await g.wait(300);
  }
  await closeTalk();
  p = await now();
  T.must(p.duck === false && p.voice === null, `after the cover: not ducked, nothing speaking (${JSON.stringify(p)})`);
  T.must(flat(await said()).every((id) => !pack.spoken || id !== ow('hello')), 'Rowan\'s opening thought has no voice');

  // 4. Orwyn's approach: his greeting
  await g.ev(`__main.engine.actors.put('rowan', 10, 20, 'down'); return 1;`);
  await g.press('ArrowDown');
  for (let i = 0; i < 80 && !(await open()); i++) await g.wait(50);
  T.must(await open(), 'Orwyn comes up and his talk opens');
  T.must(flat(await said()).includes(ow('hello')), `his talk opens with his greeting "${pack.spoken.orwyn.hello}"`);
  await closeTalk();
  // 5. A on him again, same visit: the short line, each time
  for (let k = 0; k < 2; k++) {
    await g.ev(`const e = __main.engine, o = e.actors.where('orwyn'); e.actors.put('rowan', o.x, o.y - 1, 'down'); return 1;`);
    await g.wait(150); await g.press('Space');
    for (let i = 0; i < 40 && !(await open()); i++) await g.wait(50);
    const s = flat(await said());
    T.must(s.includes(ow('again')) && !s.includes(ow('hello')), `talk ${k + 2} on the same visit: his short line "${pack.spoken.orwyn.again}" (${JSON.stringify(s)})`);
    await closeTalk();
  }
  // 6. a line a script says: no greeting
  await g.ev(`__main.engine.runner.run([{ say: ['A line from a script.'], who: 'orwyn' }]); return 1;`);
  await g.wait(400);
  T.must(flat(await said()).length === 0, 'a script\'s line said by Orwyn has no greeting');
  await closeTalk();
  // 7. a visit elsewhere and back: his greeting again
  await g.ev(`__main.engine.walk.enter('rowan-house#door', 'brindlemere'); return 1;`); await g.wait(1200); await closeTalk();
  await g.ev(`__main.engine.walk.enter('brindlemere#kettle', 'brass-kettle'); return 1;`); await g.wait(1200); await closeTalk();
  await said();
  await g.ev(`const e = __main.engine, o = e.actors.where('orwyn'); e.actors.put('rowan', o.x, o.y - 1, 'down'); return 1;`);
  await g.wait(150); await g.press('Space');
  for (let i = 0; i < 40 && !(await open()); i++) await g.wait(50);
  T.must(flat(await said()).includes(ow('hello')), 'after a visit to Rowan\'s house, Orwyn greets again');
  await closeTalk();
  // 8. a voice with no file: silence, at once
  const t0 = Date.now();
  const r = await g.ev(`return await __main.engine.audio.voice('00000000');`);
  T.must(r === false && Date.now() - t0 < 2000, `a voice with no file is silence at once (${r})`);
  const errs = g.errors.filter((e) => !/Failed to load resource.*assets\/music\//.test(e));
  T.must(errs.length === 0, `no page errors (${errs.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
