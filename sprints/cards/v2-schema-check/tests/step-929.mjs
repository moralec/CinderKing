// step 929 (core/schema-check.js: a pack against the schema file): node plans/v2-schema-check/tests/step-929.mjs (build folder)
// checkPack gives [] on the sample game's pack, one warning (naming the file and the path) for each kind of fault, at the top of a
// script and nested in `if` … `do`, a choice's `do`, a battle's `win` and a gate's `do`; it changes nothing; reportWarnings writes
// one count line and at most `show` warnings; SCHEMA_CONFIG holds the two settings. Uses the sample game (test/sample-game) only.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-929: ${msg}`); } };
const read = (p) => JSON.parse(fs.readFileSync(path.resolve(p), 'utf8'));
const copy = (x) => JSON.parse(JSON.stringify(x));
try {
  const { checkPack, reportWarnings, SCHEMA_CONFIG } = await import(pathToFileURL(path.resolve('core/schema-check.js')).href);
  // the settings, named at the top of the file (config.js stays as card V2BA froze it)
  must(SCHEMA_CONFIG && Object.isFrozen(SCHEMA_CONFIG), 'core/schema-check.js does not export a frozen SCHEMA_CONFIG');
  must(SCHEMA_CONFIG && ['warn', 'error'].includes(SCHEMA_CONFIG.SCHEMA_CHECK), `SCHEMA_CONFIG.SCHEMA_CHECK is ${JSON.stringify(SCHEMA_CONFIG && SCHEMA_CONFIG.SCHEMA_CHECK)}, want 'warn' (or 'error' after step 935)`);
  must(SCHEMA_CONFIG && Number.isInteger(SCHEMA_CONFIG.SCHEMA_WARN_SHOW) && SCHEMA_CONFIG.SCHEMA_WARN_SHOW > 0, `SCHEMA_CONFIG.SCHEMA_WARN_SHOW is ${JSON.stringify(SCHEMA_CONFIG && SCHEMA_CONFIG.SCHEMA_WARN_SHOW)}, want a whole number above 0`);
  const SCHEMA = read('core/schema.json');
  const GAME = read('test/sample-game/data/game.json');
  const FILE = GAME.packs[0].file;
  const PACK = read(path.join('test/sample-game', FILE));

  // clean: the sample's pack gives no warning; print what was walked
  const counts = {};
  const clean = checkPack(PACK, SCHEMA, FILE, counts);
  must(Array.isArray(clean) && clean.length === 0, `the sample's pack gives warnings: ${JSON.stringify(clean).slice(0, 300)}`);
  must(counts.commands > 0 && counts.conditions > 0, `counts not filled: ${JSON.stringify(counts)}`);
  console.log(`step-929: clean: ${FILE}: ${counts.commands} commands, ${counts.conditions} conditions, ${clean.length} warnings`);

  // the faults: each a command, and what its one warning must say
  const FAULTS = [
    ['unknown verb', { dance: 'jig' }, /"dance" is not a command/],
    ['unlisted field', { say: ['Hello.'], loud: true }, /field "loud"/],
    ['missing needed field', { quest: 'q' }, /lacks its needed field "to"/],
    ['unknown page', { open: 'atlas', with: {} }, /page "atlas"/],
    ['malformed condition', { if: 'Not A Condition!', do: [] }, /is not a condition the engine reads/, '.if'],
  ];
  // the places a fault may sit: [name, build(pack, cmd), path of the command]
  const PLACES = [
    ['start', (p, c) => { p.start = [c]; }, 'start[0]'],
    ['if.do', (p, c) => { p.start = [{ if: 'flag-a', do: [c] }]; }, 'start[0].do[0]'],
    ['choice[].do', (p, c) => { p.start = [{ choice: [{ text: 'a', do: [c] }] }]; }, 'start[0].choice[0].do[0]'],
    ['battle.win', (p, c) => { p.start = [{ battle: 'rat', win: [c] }]; }, 'start[0].win[0]'],
    ['gates[].do', (p, c) => { p.gates = [{ map: 'm', exit: 'e', until: 'flag-a', do: [c] }]; }, 'gates[0].do[0]'],
    ['scenes', (p, c) => { p.scenes = { ...p.scenes, 'a-scene': [c] }; }, 'scenes.a-scene[0]'],
    ['triggers[].do', (p, c) => { p.triggers = [{ id: 't', on: 'enter', map: 'm', do: [c] }]; }, 'triggers[0].do[0]'],
  ];
  for (const [fname, cmd, re, sub = ''] of FAULTS) {
    for (const [pname, build, at] of PLACES) {
      const p = copy(PACK); build(p, copy(cmd));
      const w = checkPack(p, SCHEMA, FILE);
      must(w.length === 1, `${fname} in ${pname}: ${w.length} warnings, want 1: ${JSON.stringify(w).slice(0, 300)}`);
      if (w.length !== 1) continue;
      must(w[0].file === FILE, `${fname} in ${pname}: file is ${JSON.stringify(w[0].file)}, want ${FILE}`);
      must(w[0].path === at + sub, `${fname} in ${pname}: path is ${JSON.stringify(w[0].path)}, want ${at + sub}`);
      must(re.test(w[0].what), `${fname} in ${pname}: "${w[0].what}" does not match ${re}`);
    }
  }
  // a trigger kind the schema does not list (a pack trigger with it would never run)
  { const p = copy(PACK); p.triggers = [{ id: 't', on: 'sunrise', map: 'm', do: [] }];
    const w = checkPack(p, SCHEMA, FILE);
    must(w.length === 1 && w[0].path === 'triggers[0].on' && /"sunrise"/.test(w[0].what), `unknown trigger kind: ${JSON.stringify(w)}`); }
  // a condition form the schema does not list (a schema without "has"), in a talk's `when` and through `not:`
  { const s = copy(SCHEMA); s.conditions = s.conditions.filter((f) => f !== 'has');
    const p = copy(PACK); p.talks = { someone: [{ when: ['has:key'], do: [] }] }; p.places = [{ when: 'not:has:key' }];
    const w = checkPack(p, s, FILE);
    must(w.length === 2 && w.some((x) => x.path === 'talks.someone[0].when[0]') && w.some((x) => x.path === 'places[0].when')
      && w.every((x) => /form has/.test(x.what)), `unknown condition form: ${JSON.stringify(w)}`); }
  // verb-gone: a schema without `say` warns on every `say`
  { const s = copy(SCHEMA); delete s.commands.say;
    const p = copy(PACK); p.start = [{ say: ['a'] }, { say: ['b'] }]; p.scenes = { x: [{ say: ['c'] }] }; p.talks = {}; p.things = []; p.triggers = []; p.gates = [];
    const w = checkPack(p, s, FILE);
    must(w.length === 3 && w.every((x) => /"say"/.test(x.what)), `verb-gone: ${JSON.stringify(w)}`); }
  // untouched: neither the pack nor the schema is changed
  { const p = copy(PACK); p.start = [{ dance: 1 }]; const before = JSON.stringify(p), sBefore = JSON.stringify(SCHEMA);
    checkPack(p, SCHEMA, FILE);
    must(JSON.stringify(p) === before && JSON.stringify(SCHEMA) === sBefore, 'checkPack changed its arguments'); }
  // report: one count line, then at most `show` warnings; nothing for none
  { const lines = []; const log = (m) => lines.push(m);
    reportWarnings([], log, 3);
    must(lines.length === 0, `an empty list writes ${lines.length} lines`);
    const list = Array.from({ length: 5 }, (_, i) => ({ file: FILE, path: `start[${i}]`, what: 'w' + i }));
    reportWarnings(list, log, 3);
    must(lines.length === 4, `5 warnings, show 3: ${lines.length} lines, want 4`);
    must(/\b5\b/.test(lines[0] || ''), `the count line does not say 5: ${lines[0]}`);
    must((lines[1] || '').includes(FILE) && (lines[1] || '').includes('start[0]') && (lines[1] || '').includes('w0'), `a warning line lacks file, path or what: ${lines[1]}`);
    lines.length = 0; reportWarnings(list.slice(0, 2), log, 3);
    must(lines.length === 3, `2 warnings, show 3: ${lines.length} lines, want 3`); }
} catch (e) { failed++; console.log(`FAIL step-929: threw ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
console.log(failed ? `step-929: ${failed} check(s) failed` : 'step-929: all checks pass');
process.exit(failed ? 1 : 0);
