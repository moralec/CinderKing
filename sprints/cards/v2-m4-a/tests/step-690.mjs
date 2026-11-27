// step 690 (audio.js): node plans/v2-m4-a/tests/step-690.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-690: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-690: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const {fakeAudioScreen} = await import(pathToFileURL(asset('../tests/audiofix.mjs')).href);
const data = JSON.parse(fs.readFileSync(asset('game/data/audio.json'), 'utf8'));
const A = await load('audio.js');
must(typeof A.createAudio === 'function', 'audio.js must export createAudio');
const s = fakeAudioScreen(); s.preload('sfx:thunder', 'sfx:bell', 'sfx:rain', 'sfx:birdsong');
const a = A.createAudio(s, data);
for (const f of ['sound', 'loop', 'volume']) must(a && typeof a[f] === 'function', `createAudio returns {${f}, ...}`);
must(s.log.length === 0, `creating the audio plays and loads nothing (log: ${JSON.stringify(s.log)})`);
a.sound('thunder');
must(s.log.includes('add sfx:thunder') && s.log.includes('play sfx:thunder 1'), `sound("thunder") adds the loaded key "sfx:thunder" with volume 1 and plays it once (log: ${JSON.stringify(s.log)})`);
must(s.sounds[0] && !s.sounds[0].cfg.loop, 'a sound is not a loop');
must(throws(() => a.sound('nope'), /nope/), 'an unknown sound id throws naming it');
must(throws(() => a.sound('rain'), /rain/), 'a loop id is not a sound: sound("rain") throws');
// the calls of p6-night's commands: loop rain, loop null, sound bell x3, then birdsong
s.log.length = 0;
a.loop('rain');
must(s.log.join('|') === 'add sfx:rain|play sfx:rain loop 1', `loop("rain") starts the loop once with loop: true (log: ${JSON.stringify(s.log)})`);
a.loop('rain');
must(s.log.filter((l) => l.startsWith('play')).length === 1, 'loop() of the loop already playing does nothing');
a.loop(null);
must(s.log.includes('stop sfx:rain') && s.sounds.find((x) => x.key === 'sfx:rain').destroyed, `loop(null) stops the loop and frees it (log: ${JSON.stringify(s.log)})`);
a.loop(null);
must(s.log.filter((l) => l.startsWith('stop')).length === 1, 'loop(null) with no loop does nothing');
for (let i = 0; i < 3; i++) a.sound('bell');
must(s.log.filter((l) => l === 'play sfx:bell 1').length === 3, 'three bells: three plays');
a.loop('birdsong'); a.loop('rain');
must(s.log.includes('stop sfx:birdsong') && s.log.filter((l) => l.startsWith('play sfx:rain')).length === 2, 'a new loop stops the old one first');
must(throws(() => a.loop('thunder'), /thunder/), 'a sound id is not a loop: loop("thunder") throws naming it');
// volume
s.log.length = 0;
a.volume(0.5);
must(s.log.includes('volume sfx:rain 0.5'), `volume(v) sets the playing loop's volume (log: ${JSON.stringify(s.log)})`);
a.sound('door');
must(!s.log.some((l) => l.startsWith('play sfx:door')), 'a sound whose file is not loaded is silence (no play, no error)');
a.sound('bell');
must(s.log.includes('play sfx:bell 0.5'), 'later sounds use the volume');
must(throws(() => a.volume(2), /2/) && throws(() => a.volume(-0.1), /-0.1/) && throws(() => a.volume('x'), /x/), 'a volume outside 0..1 throws naming it');
a.loop(null); a.loop('rain');
must(s.sounds[s.sounds.length - 1].cfg.volume === 0.5, 'a new loop starts at the volume');
} catch (e) { failed++; console.log(`FAIL step-690: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'audio.js'), 'utf8');
if (/\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-690: audio.js must not use window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-690' : 'PASS step-690'); process.exit(failed ? 1 : 0);
