// step 905 (core/cond.js): node plans/v2-hurt-cond/tests/step-905.mjs   (in the build folder; exit 0 = pass)
// A new condition word `hurt`: true when the hero's HP is below their max HP. The max HP comes from a function main.js gives
// cond.js once the content is loaded (setHeroMax); hp null means full; with no function set, `hurt` is false. `not:hurt` works
// through the existing not: form. `hurt` is a word, no longer a plain flag.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-905: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-905: ${msg}`); } };
const C = await load('core/cond.js'); const H = await load('core/hero.js');
const st = (hp, flags = []) => ({ hero: { hp, level: 1, cls: 'Ranger', stats: { str: 16, dex: 14, con: 15, int: 9, wis: 13, cha: 11 }, worn: {} }, flags, quests: {}, used: [], bag: {}, gold: 0 });
let p = null; try { p = C.parse('hurt'); } catch (e) { p = { error: e.message }; }
must(p && p.form === 'hurt', `parse('hurt') gives {form: 'hurt'} (got ${JSON.stringify(p)})`);
must(typeof C.setHeroMax === 'function', 'core/cond.js exports setHeroMax(fn)');
if (typeof C.setHeroMax === 'function') {
  C.setHeroMax(null);
  must(C.cond('hurt', st(3)) === false, 'with no max HP function set, hurt is false');
  C.setHeroMax((s) => 12);
  must(C.cond('hurt', st(null)) === false, 'hp null (full, never hurt) is not hurt');
  must(C.cond('hurt', st(12)) === false, 'hp 12 of 12 is not hurt');
  must(C.cond('hurt', st(5)) === true, 'hp 5 of 12 is hurt');
  must(C.cond('hurt', st(11)) === true, 'hp 11 of 12 is hurt');
  must(C.cond('not:hurt', st(5)) === false && C.cond('not:hurt', st(12)) === true, 'not:hurt is the opposite');
  must(C.cond(['hurt'], st(5)) === true && C.cond(['hurt', 'not:hurt'], st(5)) === false, 'hurt works in a list');
  must(C.cond('hurt', st(12, ['hurt'])) === false, 'a flag named "hurt" does not make the hero hurt (hurt is a word, not a flag)');
  // the max HP function is asked with the state given to cond (a loaded save replaces engine.state)
  let asked = null; C.setHeroMax((s) => { asked = s; return 12; }); const s5 = st(5); C.cond('hurt', s5);
  must(asked === s5, 'the max HP function is given the state cond was given');
  // with the real rules: derive's max HP
  const rules = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/srd/rules.json'), 'utf8'));
  if (typeof H.derive === 'function') {
    C.setHeroMax((s) => H.derive(s.hero, {}, rules).maxHp);
    let max = null; try { max = H.derive(st(1).hero, {}, rules).maxHp; } catch (e) { max = null; }
    must(Number.isFinite(max), `set-up: derive gives a max HP for the start hero (got ${max})`);
    if (Number.isFinite(max)) {
      must(C.cond('hurt', st(max)) === false && C.cond('hurt', st(max - 1)) === true, `with derive's max HP (${max}): ${max} is not hurt, ${max - 1} is`);
    }
  }
  C.setHeroMax(null);
}
// the other words are unchanged
must(C.parse('armed').form === 'armed' && C.parse('gold:3').form === 'gold' && C.parse('some-flag').form === 'flag', 'armed, gold:<n> and plain flags parse as before');
if (failed) { console.log(`step-905: ${failed} failed`); process.exit(1); }
console.log('PASS step-905'); process.exit(0);
