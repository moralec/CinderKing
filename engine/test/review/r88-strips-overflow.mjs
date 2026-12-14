// Review 88 (engine audit E4, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): strips that can overflow. The sheet's strip
// (pages/sheet.js) wrote every row of what the line under the arrow is: it has room for 4 rows (layouts.character strip and what) and
// today's words already take 4, a fifth ran past the strip. The item screen's strip (pages/itemscreen.js) wrote each line as it came:
// it holds 37 letters, and "Sold the Potion of Healing for 25 gp." is 37 exactly; a longer name ran past. Both are now held to their
// room, and the data-check says when a game's words do not fit. Node, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { execFileSync } from 'node:child_process';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const Sh = await imp('pages/sheet.js'), Is = await imp('pages/itemscreen.js');
const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking/data/layouts.json'), 'utf8'));
// (a) the sheet: rows held to the strip's room
must(typeof Sh.stripRows === 'function', 'sheet.js exports stripRows');
if (typeof Sh.stripRows === 'function') {
  const room = Sh.stripRoom(L.character);
  must(room === 4, 'the sheet\'s strip has room for 4 rows (got ' + room + ')');
  const long = 'word '.repeat(60).trim();
  const rows = Sh.stripRows(long, 'and what it does, also long '.repeat(4), L.character.what.cols, room);
  must(rows.length === room && rows.every(([r]) => r.length <= L.character.what.cols), `a long text keeps to ${room} rows of ${L.character.what.cols} (${rows.length})`);
  const short = Sh.stripRows('Strength.', 'Attack +3.', L.character.what.cols, room);
  must(short.length === 2 && short[0][1] === 'soft' && short[1][1] === null, 'short words: the words soft, what it does in the ink');
}
// (b) the item screen: no line longer than its letters
must(typeof Is.fitStrip === 'function', 'itemscreen.js exports fitStrip');
if (typeof Is.fitStrip === 'function') {
  const cols = L.itemscreen.ask_cols;
  const s1 = Is.fitStrip(['Potion of Greater Healing', 'Sold the Potion of Greater Healing for 75 gp.'], cols);
  must(s1.length === 2 && s1.every((l) => l.length <= cols), `a sold line too long is wrapped over both lines (${JSON.stringify(s1)})`);
  must(/Sold the Potion/.test(s1[0]) && /75 gp\.$/.test(s1[1]), 'and it reads in order');
  const s2 = Is.fitStrip(['Dagger', 'Mabel pays 1 gp.'], cols);
  must(JSON.stringify(s2) === JSON.stringify(['Dagger', 'Mabel pays 1 gp.']), 'lines that fit are left as they are');
}
// (c) the data-check knows both limits and CinderKing's words fit
const out = execFileSync('node', [path.join(ROOT, 'engine/test/data-check.mjs'), '--content', path.join(ROOT, 'cinderking'), '--strict'], { encoding: 'utf8' });
must(/strips: the sheet's \d+ lines and the shop's \d+ items fit/.test(out), 'the data-check says the strips fit (' + (out.match(/strips:.*/) || ['no strips line'])[0] + ')');
console.log(ok ? 'PASS r88-strips-overflow' : 'FAIL r88-strips-overflow');
process.exit(ok ? 0 : 1);
