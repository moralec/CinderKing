// step 421 (core/textfit.js): node plans/v2-core-c/tests/step-421.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-421: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-421: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-c/assets/' + name), 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const T = await load('core/textfit.js');
const K = asset('measure.json'), G = asset('golden_pages.json');
must(typeof T.rows === 'function', 'part 1 (rows) must still be there');
const npcs = Object.fromEntries(G.npcs.map(n => [n.name, n]));
let n = 0;
for (const p of G.pages) {
  // the page as the game shows it: "Name: words" from someone with a face, or narration
  const i = p.page.indexOf(': '); const npc = i > 0 ? npcs[p.page.slice(0, i)] : null;
  const page = npc ? {name: npc.short || npc.name, text: p.page.slice(i + 2), replies: Array(p.replies).fill('A reply'), face: G.faces.includes(npc.id)}
                   : {name: null, text: p.page, replies: Array(p.replies).fill('A reply'), face: false};
  const got = T.fitPage(page, K), want = p.v2;
  const ok = got && got.height === want.h && got.top === want.y0 && got.face === want.face && Array.isArray(got.rows) && got.rows.length === want.rows && got.fits === (want.y0 >= K.top_min);
  must(ok, `fitPage(${JSON.stringify(p.page.slice(0, 50))}..., ${p.replies} replies) must give height ${want.h}, top ${want.y0}, face ${want.face}, ${want.rows} rows, fits ${want.y0 >= K.top_min} (got ${got && JSON.stringify({height: got.height, top: got.top, face: got.face, rows: got.rows && got.rows.length, fits: got.fits})})`);
  if (!ok && ++n > 6) break; }
const a = T.fitPage({name: 'Orwyn', text: 'How are you getting on, lad?', replies: [], face: true}, K);
must(a.rows[0] && a.rows[0].text === 'Orwyn' && a.rows[0].indent === false, 'the name is the first row');
const b = T.fitPage({name: null, text: 'Rain.', face: false}, K);
must(b.height === K.min_height && b.fits === true && b.face === false, 'no replies (missing list): at least min_height');
} catch (e) { failed++; console.log(`FAIL step-421: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/textfit.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-421: core/textfit.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-421' : 'PASS step-421'); process.exit(failed ? 1 : 0);
