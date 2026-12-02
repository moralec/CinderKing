// A missing sound file never holds a script (written 27 Nov, card CK-155, when no file under assets/sfx existed; they all do now, and
// since 2 Dec the game loads them at boot: docs/designs/music). D36: "a missing file is silence and one log line". Every sound and
// loop of the pack runs through the runner, ready() over every id resolves, and every tune of audio.json `music` is asked for (a
// missing tune is silence too), in the real game in headless Chromium.
// Run from engine/: node test/review/r40-audio-missing.mjs
import fs from 'node:fs';
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r40-audio-missing');
const dog = setTimeout(() => { console.log('FAIL review-r40-audio-missing: no answer in 90 s'); process.exit(1); }, 90000);
const audio = JSON.parse(fs.readFileSync('data/audio.json', 'utf8'));
const ids = [...Object.keys(audio.sounds), ...Object.keys(audio.loops)];
const missing = ids.filter((id) => !fs.existsSync(audio.sounds[id] || audio.loops[id]));
const g = await openReal();
try {
  if (!missing.length) console.log('note: every sound file exists now; the test still runs every id');
  const steps = [...Object.keys(audio.sounds).map((id) => ({ sound: id })), ...Object.keys(audio.loops).flatMap((id) => [{ loop: id }]), { loop: null }];
  const ran = await g.ev(`const e = __main.engine, t0 = performance.now();
    const r = await Promise.race([e.runner.run(${JSON.stringify(steps)}).then(() => 'done'), new Promise((ok) => setTimeout(() => ok('held'), 3000))]);
    return { r, ms: Math.round(performance.now() - t0) };`);
  T.must(ran.r === 'done', `the runner played ${steps.length} sound and loop commands (${missing.length} files missing) and came back (${JSON.stringify(ran)})`);
  const ready = await g.ev(`const e = __main.engine;
    return Promise.race([e.audio.ready(${JSON.stringify(ids)}).then(() => 'done', (x) => 'rejected: ' + x.message), new Promise((ok) => setTimeout(() => ok('held'), 5000))]);`);
  T.must(ready === 'done', `audio.ready(every id) resolves with ${missing.length} files missing (${ready})`);
  const again = await g.ev(`const e = __main.engine;
    return Promise.race([e.runner.run([{ sound: 'bell' }, { loop: 'rain' }, { loop: null }]).then(() => 'done'), new Promise((ok) => setTimeout(() => ok('held'), 3000))]);`);
  T.must(again === 'done', `after ready() the commands still come back (${again})`);
  const tunes = Object.keys(audio.music || {});
  const played = await g.ev(`const e = __main.engine; for (const id of ${JSON.stringify(tunes)}) e.audio.music(id); e.audio.music(null); return 'done';`);
  T.must(played === 'done', `asking for every tune (${tunes.length}) returns at once, missing files or not (${played})`);
  T.must(g.errors.filter((e) => !/no sound file|Failed to load resource|404/i.test(e)).length === 0, `no page error: ${JSON.stringify(g.errors)}`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
