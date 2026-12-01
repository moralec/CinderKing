// step 942 (systems/converse.js: the talk with a person, moved out of the walk, and a place's face): node plans/v2-people/tests/step-942.mjs
// (build folder; exit 0 = pass). Design docs/designs/behaviour-pieces/DESIGN.md D5 (approved 1 Dec). talkTo(engine, who, {afterScript,
// first}) makes exactly the calls the walk's A handler made: every talk of CinderKing's Prologue and of the sample game (frozen in
// tests/talks-P.json and tests/talks-S.json), under two pick rules, played through talkTo with stand-ins (tests/_people.mjs), gives the
// list recorded through the old walk (tests/talks-recorded.json, made by tests/_record-talks.mjs): the person turning, talk.say,
// talk.choose, runner.run, afterScript, and the first talk's XP (the walk's `first`). A place with `face: "keep"` leaves the facing.
import fs from 'node:fs'; import path from 'node:path';
import { use, asset, talkCases, talkEngine, walkHooks } from './_people.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-942: ${msg}`); } };
const J = (x) => JSON.stringify(x);
const dog = setTimeout(() => { console.log('FAIL step-942: no answer in 60 s'); process.exit(1); }, 60000);
try {
  const C = await use('systems/converse.js');
  must(typeof C.talkTo === 'function' && typeof C.faceOf === 'function', 'systems/converse.js exports talkTo and faceOf');
  const rec = asset('talks-recorded.json').cases;
  const cases = [...talkCases('talks-S.json'), ...talkCases('talks-P.json')];
  must(cases.length === Object.keys(rec).length && cases.length >= 80, `every recorded case is played (${cases.length} cases, ${Object.keys(rec).length} recorded)`);
  // ---- every talk: the calls of the old walk
  let same = 0, firsts = 0;
  for (const c of cases) {
    const e = await talkEngine(c);
    const hooks = walkHooks(e);
    const named = [];
    const first = (kind, id) => { named.push(kind + ':' + id); hooks.first(kind, id); };
    const presses = [];
    for (let k = 0; k < c.presses; k++) {
      e.log.length = 0; e.newTalk();
      try { await C.talkTo(e, c.who, { afterScript: hooks.afterScript, first }); } catch (x) { e.log.push('throws ' + x.message); }
      presses.push(e.log.slice());
    }
    const want = rec[c.name];
    if (J(presses) === J(want)) same++;
    else {
      const p = presses.findIndex((l, i) => J(l) !== J(want && want[i])), l = presses[p] || [], w = (want && want[p]) || [];
      const i = l.findIndex((x, j) => x !== w[j]);
      must(false, `${c.name}, press ${p + 1}, call ${i + 1}: "${String(l[i]).slice(0, 160)}", recorded "${String(w[i]).slice(0, 160)}"`);
    }
    if (named.length === c.presses && named.every((n) => n === 'person:' + c.who)) firsts++;
  }
  must(same === cases.length, `${same} of ${cases.length} talk cases make the recorded calls`);
  must(firsts === cases.length, `first('person', who) is called once a press in every case (${firsts} of ${cases.length})`);
  // ---- no talk: nothing named, no afterScript
  const none = await talkEngine({ who: 'nobody-here', rule: 'first', pack: { places: [], things: [], talks: {}, quests: {} } });
  let named = 0, after = 0;
  await C.talkTo(none, 'nobody-here', { afterScript: async () => { after++; }, first: () => { named++; } });
  must(named === 0 && after === 0 && J(none.log) === J(['face nobody-here down']), `a person with no true talk: turns, nothing named, no afterScript (log ${J(none.log)})`);
  // ---- face: "keep" leaves the facing; "hero" and no face turn
  const talk = { greet: ['Hello.'] };
  for (const [face, turns] of [['keep', false], ['hero', true], [undefined, true]]) {
    const place = { who: 'wren-test', at: 'yard#post', ...(face ? { face } : {}) };
    const e = await talkEngine({ who: 'wren-test', rule: 'first', pack: { places: [place], things: [], talks: { 'wren-test': [talk] }, quests: {} } });
    const h = walkHooks(e);
    await C.talkTo(e, 'wren-test', h);
    const turned = e.log.includes('face wren-test down');
    must(turned === turns, `a place with face ${J(face)}: the person ${turns ? 'turns' : 'does not turn'} to the hero (log ${J(e.log.slice(0, 2))})`);
    must(e.actors.where('wren-test').facing === (turns ? 'down' : 'left'), `face ${J(face)}: the person faces ${turns ? 'down (the hero)' : 'left, as before the talk'}`);
    must(e.log.some((l) => l.startsWith('run [{"say":["Hello."]')), `face ${J(face)}: the talk still runs`);
    must(C.faceOf(e, 'wren-test') === (face || 'hero'), `faceOf gives ${face || 'hero'} (got ${C.faceOf(e, 'wren-test')})`);
  }
  // a keep on another map, or in an entry that is not true, is not read
  const other = await talkEngine({ who: 'wren-test', rule: 'first', pack: { places: [{ who: 'wren-test', at: 'sample-hall#keeper', face: 'keep' }], things: [], talks: { 'wren-test': [talk] }, quests: {} } });
  must(C.faceOf(other, 'wren-test') === 'hero', 'a place on another map: faceOf gives hero');
  // ---- the file
  const src = fs.readFileSync(path.resolve('systems/converse.js'), 'utf8');
  must(!/\b(Phaser|window|document)\b/.test(src.replace(/\/\/.*$/gm, '')) && !/export\s+default/.test(src), 'systems/converse.js: named exports only, no Phaser, window or document');
  must(/from\s+'\.\.\/core\/story\.js'/.test(src) && !/from\s+'\.\/walk\.js'/.test(src), 'systems/converse.js reads core/story.js and does not import the walk');
} catch (e) { failed++; console.log(`FAIL step-942: threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); }
clearTimeout(dog);
console.log(failed ? `step-942: ${failed} check(s) failed` : 'step-942: all checks pass');
process.exit(failed ? 1 : 0);
