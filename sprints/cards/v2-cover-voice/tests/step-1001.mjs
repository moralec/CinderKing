// step 1001 (pages/reader.js, core/content.js: the chapter covers' narrator; play notes 9 Dec #1):
//   node plans/v2-cover-voice/tests/step-1001.mjs   (in the build folder; exit 0 = pass)
// The author: "A stops and skips that narration. The next page then starts with narration until A is hit again." With cover.voice
// each chronicle page speaks its sentences (one file a sentence), A cuts it and the next page speaks its own; with cover.music that
// tune plays from the first chronicle page until the cover closes, then the tune before comes back.
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const GAME = process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking';
const pick = (rel) => fs.existsSync('plans/' + rel) ? path.resolve('plans/' + rel) : path.join(CARDS, rel);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-1001: ${msg}`); } };
const J = JSON.stringify;
const dog = setTimeout(() => { console.log('FAIL step-1001: no answer in 120 s'); process.exit(1); }, 120000);
let tmp = null;
try {
  // the chronicle card's stand-ins (fakes.mjs) on CinderKing's game folder (the build has no data/)
  const F = await import(pathToFileURL(path.join(pick('v2-chronicle/tests'), 'fakes.mjs')).href);
  const { newState } = await import(pathToFileURL(path.resolve('core/state.js')).href);
  const { makeRng } = await import(pathToFileURL(path.resolve('core/rng.js')).href);
  const mkEngine = async () => { const content = F.loadGame(GAME); const input = F.fakeInput(); input.push({ name: 'walk', press() {} });
    return { config: { SCREEN: { W: 320, H: 240 }, TILE: 16 }, content, state: newState(content.game, content.srd.rules), rng: makeRng(5),
      screen: F.fakeScreen(GAME), draw: F.fakeDraw(), text: F.fakeText(), input, hud: F.fakeHud(), talk: F.fakeTalk(), pages: {} }; };
  const R = await import(pathToFileURL(path.resolve('pages/reader.js')).href);
  const TF = await import(pathToFileURL(path.resolve('core/textfit.js')).href);
  const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
  // a fake audio: voiceFor gives an id for every sentence but the ones listed as missing; records voice and music calls
  const fakeAudio = (missing = []) => { const a = { calls: [], tune: 'town', voiceFor: (v, t) => (missing.includes(t) ? null : v + '|' + t),
    voice: (ids) => { a.calls.push(['voice', ids]); return Promise.resolve(true); }, music: (id) => { a.calls.push(['music', id]); a.tune = id; },
    playing: () => ({ music: a.tune, loop: null, voice: null }) }; return a; };
  const pagesOf = (cover) => { const pages = []; let page = [], y = 45; for (const s of cover.chronicle) { const h = TF.rows(s, 35, 35, 0).length * 12; if (page.length && y + h > 207) { pages.push(page); page = []; y = 45; } page.push(s); y += h + 6; } if (page.length) pages.push(page); return pages; };
  // 1. voice and music
  {
    const e = await mkEngine(); const cover = e.content.covers.covers.find((c) => c.id === 'prologue');
    cover.voice = 'gpt-audio:sage'; cover.music = 'bed';
    const pages = pagesOf(cover); const missing = [pages[1][0]];
    const A = fakeAudio(missing); e.audio = A;
    let closed = false; R.openCover(e, { id: 'prologue' }).then(() => { closed = true; }); await flush();
    // 10 Dec (the author agreed): cover.music starts as the cover appears, so the title's tune stops there; nothing is spoken yet
    must(J(A.calls) === J([['music', 'bed']]), `the cover's painting: cover.music starts, nothing spoken (got ${J(A.calls)})`);
    A.calls.length = 0; e.input.press('a'); await flush();
    must(A.calls.length === 1 && J(A.calls[0]) === J(['voice', pages[0].map((s) => 'gpt-audio:sage|' + s)]), `the first A: page 1 speaks its sentences, one after another, the tune goes on (got ${J(A.calls)})`);
    A.calls.length = 0; e.input.press('a'); await flush();
    const want2 = pages[1].filter((s) => !missing.includes(s)).map((s) => 'gpt-audio:sage|' + s);
    must(A.calls.length === 1 && A.calls[0][0] === 'voice' && J(A.calls[0][1]) === J(want2.length ? want2 : null), `A: page 2 speaks its own, a sentence with no file skipped (got ${J(A.calls)})`);
    for (let i = 2; i < pages.length; i++) { e.input.press('a'); await flush(); }
    A.calls.length = 0; e.input.press('a'); await flush();
    must(closed, 'the last A closes the cover');
    must(A.calls.some((c) => c[0] === 'voice' && c[1] === null), `closing cuts the voice (got ${J(A.calls)})`);
    must(J(A.calls.filter((c) => c[0] === 'music')) === J([['music', 'town']]), `closing brings back the tune before (got ${J(A.calls)})`);
  }
  // 2. a cover with no voice or music: no audio calls at all; no engine.audio: no throw
  {
    const e = await mkEngine(); const cover = e.content.covers.covers.find((c) => c.id === 'prologue');
    delete cover.voice; delete cover.music; const A = fakeAudio(); e.audio = A;
    let closed = false; R.openCover(e, { id: 'prologue' }).then(() => { closed = true; }); await flush();
    for (let i = 0; i < 12 && !closed; i++) { e.input.press('a'); await flush(); }
    must(closed && A.calls.length === 0, `no voice, no music: silent as before (got ${J(A.calls)})`);
    const e2 = await mkEngine(); const c2 = e2.content.covers.covers.find((c) => c.id === 'prologue'); c2.voice = 'gpt-audio:sage'; c2.music = 'bed'; delete e2.audio;
    let closed2 = false; R.openCover(e2, { id: 'prologue' }).then(() => { closed2 = true; }); await flush();
    for (let i = 0; i < 12 && !closed2; i++) { e2.input.press('a'); await flush(); }
    must(closed2, 'with no engine.audio the cover still works');
  }
  // 3. the content check
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ck1001-'));
  for (const x of fs.readdirSync(GAME)) if (x !== 'data') fs.symlinkSync(path.join(GAME, x), path.join(tmp, x));
  fs.cpSync(path.join(GAME, 'data'), path.join(tmp, 'data'), { recursive: true });
  const cp = path.join(tmp, 'data/covers.json'), C0 = JSON.parse(fs.readFileSync(cp, 'utf8'));
  const tune = Object.keys(JSON.parse(fs.readFileSync(path.join(tmp, 'data/audio.json'), 'utf8')).music)[0];
  const { loadContent } = await import(pathToFileURL(path.resolve('core/content.js')).href);
  const rd = async (p) => JSON.parse(fs.readFileSync(path.join(tmp, p), 'utf8'));
  const tryC = async (fix) => { const Cv = JSON.parse(J(C0)); fix(Cv.covers[0]); fs.writeFileSync(cp, J(Cv)); try { await loadContent(rd); return null; } catch (x) { return x; } };
  let err = await tryC((c) => { c.voice = 'gpt-audio:sage'; c.music = tune; }); must(!err, `voice and a known tune load (got ${err && err.message})`);
  err = await tryC((c) => { c.music = 'no-such-tune'; }); must(err && err.name === 'ContentError' && /covers\[0\]\.music/.test(err.message), `an unknown tune: a ContentError naming covers[0].music (got ${err && err.message})`);
  err = await tryC((c) => { c.voice = 5; }); must(err && err.name === 'ContentError' && /covers\[0\]\.voice/.test(err.message), `a voice that is not a string: a ContentError (got ${err && err.message})`);
} catch (x) { failed++; console.log('FAIL step-1001: ' + (x && x.stack || x)); }
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
clearTimeout(dog);
if (failed) process.exit(1);
console.log('PASS step-1001');
