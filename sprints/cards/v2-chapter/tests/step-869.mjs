// step 869 (core/cond.js, core/state.js, core/store.js: the current chapter): node plans/v2-chapter/tests/step-869.mjs
// Design systems-before-ch1, piece 4 (approved 29 Nov): state.chapter (the first pack's chapter, P), kept in a save (a save from
// before has none: it is a Prologue save), and the condition chapter:<id>.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-869: ${msg}`); } };
const rd = (rel) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8'));
const load = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href + '?t=' + Date.now());
const mem = () => { const m = {}; return {getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }}; };
try {
  const [Cn, S, St, Ct] = await Promise.all(['core/cond.js', 'core/state.js', 'core/store.js', 'core/content.js'].map(load));
  const content = await Ct.loadContent(async (p) => rd(p));
  const game = content.game, rules = content.srd.rules;
  // 1. the state
  const s = S.newState(game, rules);
  must(s.chapter === 'P', `a new game is in the first pack's chapter, P (got ${JSON.stringify(s.chapter)})`);
  must(S.newState({...game, packs: [{chapter: 'C1', file: 'x'}]}, rules).chapter === 'C1', 'the first pack\'s chapter, whatever it is');
  const g2 = {...game}; delete g2.packs;
  must(S.newState(g2, rules).chapter === 'P', 'no packs: P');
  const keys = Object.keys(s);
  must(keys.indexOf('chapter') === keys.indexOf('seen') + 1, `chapter comes right after seen (keys ${keys.join(',')})`);
  // 2. the condition
  must(JSON.stringify(Cn.parse('chapter:C1')) === JSON.stringify({form: 'in-chapter', id: 'C1'}), `parse("chapter:C1") (got ${JSON.stringify(Cn.parse('chapter:C1'))})`);
  must(JSON.stringify(Cn.parse('chapter-1')) === JSON.stringify({form: 'chapter', a: 1}), 'chapter-1 (a dash) is the old form, unchanged');
  must(Cn.cond('chapter:P', s, {}) === true && Cn.cond('chapter:C1', s, {}) === false, 'chapter:P true and chapter:C1 false in the Prologue');
  s.chapter = 'C1';
  must(Cn.cond('chapter:C1', s, {}) === true && Cn.cond('not:chapter:P', s, {}) === true, 'in Chapter 1: chapter:C1 and not:chapter:P are true');
  must(Cn.cond(['chapter:C1', 'not:used:x'], s, {}) === true, 'it works in a list with the others');
  const old = {...s}; delete old.chapter;
  must(Cn.cond('chapter:P', old, {}) === true, 'a state with no chapter is in the Prologue');
  let threw = false; try { Cn.parse('chapter:'); } catch { threw = true; }
  must(threw, '"chapter:" with no id is an unknown condition');
  // 3. the save
  const box = mem();
  must(St.writeSave(s, box, 'now', content) === true, 'writeSave');
  const back = (St.readSave(box, content) || {}).state;
  must(back && back.chapter === 'C1', `the chapter is saved and read back (got ${back && JSON.stringify(back.chapter)})`);
  const rec = JSON.parse(box.getItem(content.game.save_key)); delete rec.chapter; box.setItem(content.game.save_key, JSON.stringify(rec));
  const before = (St.readSave(box, content) || {}).state;
  must(St.hasSave(box, content) && before && before.chapter === 'P', `a save made before has no chapter: it loads, in the Prologue (got ${before && JSON.stringify(before.chapter)})`);
  rec.chapter = 7; box.setItem(content.game.save_key, JSON.stringify(rec));
  must(!St.hasSave(box, content), 'a save whose chapter is not a text is broken: no Continue');
  must(St.SAVE_VERSION === 2, 'SAVE_VERSION stays 2');
} catch (x) { failed++; console.log(`FAIL step-869: ${x && x.stack || x}`); }
console.log(failed ? 'FAIL step-869' : 'PASS step-869'); process.exit(failed ? 1 : 0);
