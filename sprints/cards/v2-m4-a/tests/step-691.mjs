// step 691 (audio.js): node plans/v2-m4-a/tests/step-691.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-691: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-691: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const said = []; const realLog = console.log;
try {
const {fakeAudioScreen} = await import(pathToFileURL(asset('../tests/audiofix.mjs')).href);
const data = JSON.parse(fs.readFileSync(asset('game/data/audio.json'), 'utf8'));
const A = await load('audio.js');
const s = fakeAudioScreen(['assets/sfx/door.ogg']);
const a = A.createAudio(s, data);
for (const f of ['sound', 'loop', 'volume', 'ready']) must(a && typeof a[f] === 'function', `createAudio returns {sound, loop, volume, ready} (missing ${f})`);
a.loop('rain');
must(!s.log.some((l) => l.startsWith('play')), 'a loop whose file is not loaded yet is silent');
console.log = (...x) => { said.push(x.join(' ')); };
const p = a.ready(['thunder', 'door', 'rain']);
must(p && typeof p.then === 'function', 'ready(ids) returns a promise');
await p;
console.log = realLog;
must(s.log.includes('load sfx:thunder assets/sfx/thunder.ogg') && s.log.includes('load sfx:door assets/sfx/door.ogg') && s.log.includes('load sfx:rain assets/sfx/rain.ogg'), `ready loads each file under the key "sfx:<id>" with scene.load.audio (log: ${JSON.stringify(s.log)})`);
must(s.log.filter((l) => l === 'start').length === 1, 'one scene.load.start() for the whole list');
must(said.length === 1 && said[0].includes('assets/sfx/door.ogg'), `a missing file is one log line naming it (logged: ${JSON.stringify(said)})`);
must(s.log.some((l) => l === 'play sfx:rain loop 1'), `the loop asked before its file was ready starts once the file is loaded (log: ${JSON.stringify(s.log)})`);
s.log.length = 0;
a.sound('thunder'); must(s.log.includes('play sfx:thunder 1'), 'after ready, the sound plays');
a.sound('door'); must(!s.log.some((l) => l.includes('sfx:door')), 'a missing file stays silent');
s.log.length = 0; console.log = (...x) => { said.push(x.join(' ')); };
await a.ready(['door', 'thunder']);
console.log = realLog;
must(s.log.length === 0 && said.length === 1, `ready of files already loaded, or already missing, loads nothing and logs nothing again (log: ${JSON.stringify(s.log)}, logged ${said.length})`);
must(await rejects(a.ready(['nope']), /nope/), 'ready with an unknown id rejects naming it');
await a.ready([]);
must(!s.log.includes('start'), 'ready([]) starts no loading');
} catch (e) { console.log = realLog; failed++; console.log(`FAIL step-691: ${e && e.stack}`); }
console.log = realLog;
const src = fs.readFileSync(path.resolve(process.cwd(), 'audio.js'), 'utf8');
if (/\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-691: audio.js must not use window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-691' : 'PASS step-691'); process.exit(failed ? 1 : 0);
