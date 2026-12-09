// step 993 (systems/converse.js: the help line): node plans/v2-help-line/tests/step-993.mjs (build folder)
// Play notes #5: a person's `help` line (pack spoken) is heard instead of hello/again on the talk that gives a quest not yet given.
// The runner's build is the engine alone: the game is CinderKing's folder and V2M1's helper is read from the card folder.
import nodeFs from 'node:fs'; import { pathToFileURL as toUrl } from 'node:url';
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const MAP = nodeFs.existsSync('plans/v2-map-m1/tests/_map.mjs') ? 'plans/v2-map-m1/tests/_map.mjs' : CARDS + '/v2-map-m1/tests/_map.mjs';
const { openGame } = await import(toUrl(nodeFs.realpathSync(MAP)).href);
const GAME = process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-993: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-993: no answer in 150 s'); process.exit(1); }, 150000);
const J = (x) => JSON.stringify(x);
let g = null;
try {
  g = await openGame(GAME);
  // a spy on the voice channel; greet() called as talkTo calls it, with the talk the story gives now
  const said = (who, t) => g.ev(`const e = __main.engine, C = await import('/systems/converse.js'), S = await import('/core/story.js');
    const heard = []; const was = e.audio.voice; e.audio.voice = (id) => heard.push(id);
    try { C.greet(e, ${J(who)}, ${t === undefined ? `S.talkFor(e.content.pack, ${J(who)}, e.state)` : J(t)}); } finally { e.audio.voice = was; }
    return heard`);
  const id = (who, text) => g.ev(`const e = __main.engine; return e.audio.voiceFor(e.content.cast.people[${J(who)}].voice, ${J(text)})`);
  const sp = await g.ev('return __main.engine.content.pack.spoken');
  must(sp.orwyn && sp.orwyn.help && !sp['mabel-fenn'].help, `set-up: Orwyn has a help line, Mabel none (got ${J(sp.orwyn)}, ${J(sp['mabel-fenn'])})`);
  const H = await id('orwyn', sp.orwyn.help), A = await id('orwyn', sp.orwyn.again), O = await id('orwyn', sp.orwyn.hello);
  must(H && A && O, `set-up: Orwyn's three lines have voice files (help ${H}, again ${A}, hello ${O})`);
  await g.ev('__main.engine.visit = (__main.engine.visit || 0) + 1; return 1');
  // 1. New game: Orwyn's first talk gives Lost Things (stage 0): his help line, not his greeting
  const t0 = await g.ev(`const S = await import('/core/story.js'), e = __main.engine; return S.talkFor(e.content.pack, 'orwyn', e.state)`);
  must(t0 && (t0.do || []).some((s) => s.quest === 'lost-things' && s.to === 'advance'), `set-up: Orwyn's first talk gives lost-things (got ${J(t0 && t0.do)})`);
  let h = await said('orwyn');
  must(J(h) === J([H]), `the talk that gives a quest: Orwyn's help line (want ${H}, got ${J(h)})`);
  // 2. the same visit, a talk that gives no quest: his short line (the help line counted as his greeting)
  h = await said('orwyn', { greet: ['x'] });
  must(J(h) === J([A]), `after the help line, a plain talk on the same visit: his again line (want ${A}, got ${J(h)})`);
  // 3. a new visit, a plain talk: hello
  await g.ev('__main.engine.visit += 1; return 1');
  h = await said('orwyn', { greet: ['x'], do: [{ 'set-flag': 'x' }] });
  must(J(h) === J([O]), `a new visit, a plain talk: his hello (want ${O}, got ${J(h)})`);
  // 4. a quest already given (stage 1): the advance does not count as giving it
  await g.ev('__main.engine.visit += 1; __main.engine.state.quests["lost-things"] = { stage: 1, done: false }; return 1');
  h = await said('orwyn', { greet: ['x'], do: [{ quest: 'lost-things', to: 'advance' }] });
  must(J(h) === J([O]), `a talk that advances a quest already given: hello, not help (want ${O}, got ${J(h)})`);
  // 5. a person with no help line: a quest-giving talk keeps the greeting
  const M = await id('mabel-fenn', sp['mabel-fenn'].hello);
  h = await said('mabel-fenn', { greet: ['x'], do: [{ quest: 'pellas-knight', to: 'advance' }] });
  must(J(h) === J([M]), `no help line: the greeting stays (want ${M}, got ${J(h)})`);
  // 6. no talk given (an old caller): as before
  await g.ev('__main.engine.visit += 1; return 1');
  h = await g.ev(`const e = __main.engine, C = await import('/systems/converse.js'); const heard = []; const was = e.audio.voice;
    e.audio.voice = (id) => heard.push(id); try { C.greet(e, 'orwyn'); } finally { e.audio.voice = was; } return heard`);
  must(J(h) === J([O]), `greet without a talk: hello as before (want ${O}, got ${J(h)})`);
  must(!g.errors.length, `no page errors (${J(g.errors.slice(0, 2))})`);
} catch (e) { failed++; console.log('FAIL step-993: ' + (e && e.stack || e)); }
finally { clearTimeout(dog); if (g) await g.close().catch(() => {}); }
if (failed) process.exit(1);
console.log('PASS step-993');
