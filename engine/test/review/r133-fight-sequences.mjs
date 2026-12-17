// r133: fight step 2's sequences (the author, 15 Dec: "polish each mini sequence"; "This is approved ... wire them to the game"):
// the Gate Warden's frames carry its moments' poses with their times; the check takes them, refuses a bad one, and every pose
// names a cell of its strip. Run from the repo root: node engine/test/review/r133-fight-sequences.mjs
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { execFileSync } from 'node:child_process';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } else console.log('ok   ' + what); };
const { checkFrames } = await import(pathToFileURL(path.join(ROOT, 'engine', 'core', 'arena-input.js')).href);
const B = JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', 'data', 'battle.json'), 'utf8'));
const F = B.moves['gate-warden'].frames;
const throws = (f) => { try { checkFrames('gate-warden', f); return false; } catch { return true; } };
must(!throws(F), 'the Warden\'s frames with their sequences pass the check');
for (const m of ['stance', 'forward', 'back', 'guard', 'blocked', 'feint', 'windup', 'hit', 'miss', 'again', 'spent', 'hurt', 'fall', 'taunt']) must(!!F.seq[m], 'it has a ' + m + ' sequence');
must(throws({ ...F, contact: { hit: 9 } }), 'a contact past its strike\'s poses is refused');
must(throws({ ...F, seq: { ...F.seq, hit: [[3, 0]] } }), 'a pose shown for no time is refused');
must(throws({ ...F, seq: { hit: F.seq.hit } }), 'sequences without a stance are refused');
const [w] = execFileSync('identify', ['-format', '%w %h', path.join(ROOT, 'cinderking', F.sheet)]).toString().split(' ').map(Number);
const cells = w / F.size[0], used = Object.values(F.seq).flat().map((st) => st[0]);
must(Number.isInteger(cells) && used.every((c) => c < cells), `every pose names one of the strip's ${cells} cells`);
must(F.trail && F.trail.pivot && F.trail.pivot[1] < F.size[1], 'its arc turns about a shoulder inside its cell');
console.log(ok ? 'PASS r133-fight-sequences' : 'FAIL r133-fight-sequences'); process.exit(ok ? 0 : 1);
