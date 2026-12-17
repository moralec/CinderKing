// Review 82 (engine audit D3, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): give is all or nothing. core/effects.js put
// the items in the bag and added the gold before grantXp threw on a bad xp, so a broken give half-happened; `gold: "5"` was added
// as text (15 + "5" = "155"). Now gold and xp must be whole numbers of 0 or more, and give a list of names, checked before the
// first change: a bad step throws and changes nothing.
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const { applyEffect } = await imp('core/effects.js'), St = await imp('core/state.js'), { loadContent } = await imp('core/content.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8')));
const item = Object.keys(content.items)[0];
const fresh = () => { const s = St.newState(content.game, content.srd.rules); s.gold = 15; return s; };
const snap = (s) => JSON.stringify({ bag: s.bag, gold: s.gold, xp: s.hero.xp, level: s.hero.level });
for (const [what, step] of [
  ['xp "x"', { give: [item], gold: 5, xp: 'x' }],
  ['xp -5', { give: [item], gold: 5, xp: -5 }],
  ['xp 2.5', { give: [item], xp: 2.5 }],
  ['gold "5"', { give: [item], gold: '5' }],
  ['gold -3', { give: [item], gold: -3 }],
  ['gold 1.5', { give: [], gold: 1.5 }],
  ['give "rapier"', { give: 'rapier', gold: 5 }],
  ['give [5]', { give: [5] }],
]) {
  const s = fresh(), before = snap(s);
  let threw = false; try { applyEffect(step, s, content, null); } catch { threw = true; }
  must(threw, what + ': refused');
  must(snap(s) === before, what + ': nothing changed (' + snap(s) + ')');
}
// a good give still gives
{ const s = fresh(); const r = applyEffect({ give: [item], gold: 5, xp: 10 }, s, content, null);
  must(s.bag[item] === 1 && s.gold === 20 && s.hero.xp === 10, 'a good give gives (' + snap(s) + ')');
  must(r.gains.length === 3, 'and shows three gains'); }
console.log(ok ? 'PASS r82-give-all-or-nothing' : 'FAIL r82-give-all-or-nothing');
process.exit(ok ? 0 : 1);
