// step 822 (core/story.js: repliesFor and the replies asked): node plans/v2-replies-once/tests/step-822.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-822: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-822: ${msg}`); } };
try {
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/story.js'), 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'core/story.js: pure, named exports only');
const story = await load('core/story.js');
const st = (asked, extra = {}) => ({flags: [], quests: {'lost-things': {stage: 2, done: false}}, notes: {}, used: [], asked, ...extra});
const says = (list) => list.map((r) => r.say);
const follow = {say: "C'mon, tell me something new.", pages: ['Something new? Hm.']};
const talk = {greet: ['How are you getting on, lad?'], replies: [
  {say: 'Any idea where they went?', pages: ['If I knew that...'], id: 'o.where', then: {say: 'Nothing else to go on?', pages: ['The edges, lad.']}},
  {say: 'Tell me about my father', pages: ['He was the best tracker...'], id: 'o.father', then: follow},
  {say: 'Hollis told me about the dragon', when: 'hollis-tale', pages: ['Hollis and his dragon.'], id: 'o.dragon', once: true},
  {say: 'A plain question', pages: ['A plain answer.']},
  {say: "I'll keep looking", pages: ['Good lad.'], leave: true}]};
// 1. nothing asked: as before (when true, in order, the same objects)
let r = story.repliesFor(talk, st([], {flags: ['hollis-tale']}), {});
must(r.length === 5 && r.every((x, i) => x === talk.replies[i]), `nothing asked: every true reply, the same objects in order (got ${JSON.stringify(says(r))})`);
r = story.repliesFor(talk, st([]), {});
must(JSON.stringify(says(r)) === JSON.stringify(['Any idea where they went?', 'Tell me about my father', 'A plain question', "I'll keep looking"]), `a false when still leaves the reply out (got ${JSON.stringify(says(r))})`);
// 2. an asked reply with then: its follow-up, the then object itself, in its place
r = story.repliesFor(talk, st(['o.father']), {});
must(JSON.stringify(says(r)) === JSON.stringify(['Any idea where they went?', "C'mon, tell me something new.", 'A plain question', "I'll keep looking"]), `"o.father" asked: its follow-up stands in its place (got ${JSON.stringify(says(r))})`);
must(r[1] === follow, 'the follow-up is the then object itself (not a copy)');
must(r[0] === talk.replies[0] && r[3] === talk.replies[4], 'the other replies are the same objects');
// 3. an asked once reply: gone
r = story.repliesFor(talk, st(['o.dragon'], {flags: ['hollis-tale']}), {});
must(JSON.stringify(says(r)) === JSON.stringify(['Any idea where they went?', 'Tell me about my father', 'A plain question', "I'll keep looking"]), `"o.dragon" asked (once): it is gone (got ${JSON.stringify(says(r))})`);
r = story.repliesFor(talk, st(['o.where', 'o.father', 'o.dragon'], {flags: ['hollis-tale']}), {});
must(JSON.stringify(says(r)) === JSON.stringify(['Nothing else to go on?', "C'mon, tell me something new.", 'A plain question', "I'll keep looking"]), `all asked: two follow-ups, the once reply gone, the plain reply and the exit as they are (got ${JSON.stringify(says(r))})`);
// 4. an exit is never hidden, whatever it carries; a reply with no id never changes
const exitTalk = {greet: ['x'], replies: [{say: 'See you', pages: ['Bye.'], leave: true, id: 'e.bye', once: true}, {say: 'Go', leave: true, id: 'e.go', then: {say: 'Not this', pages: ['no']}}]};
r = story.repliesFor(exitTalk, st(['e.bye', 'e.go']), {});
must(r.length === 2 && r[0] === exitTalk.replies[0] && r[1] === exitTalk.replies[1], `a leave reply is never hidden or replaced, even with an id asked (got ${JSON.stringify(says(r))})`);
// an id with neither once nor then: as today
const bare = {greet: ['x'], replies: [{say: 'Q', id: 'b.q', pages: ['A']}]};
r = story.repliesFor(bare, st(['b.q']), {});
must(r.length === 1 && r[0] === bare.replies[0], 'an asked id with neither once nor then: the reply as it is');
// 5. a state with no asked (a save from before): nothing is asked, no throw
let ok = true; try { r = story.repliesFor(talk, {flags: [], quests: {}, notes: {}, used: []}, {}); ok = r.length === 4 && r[1] === talk.replies[1]; } catch (e) { ok = false; }
must(ok, 'a state with no asked: the replies as before (no throw)');
// 6. the edge cases of today stay
must(Array.isArray(story.repliesFor(null, st([]), {})) && story.repliesFor(null, st([]), {}).length === 0, 'no talk: []');
must(story.repliesFor({greet: ['x']}, st([]), {}).length === 0, 'a talk with no replies: []');
for (const n of ['talkFor', 'lineFor', 'repliesFor', 'thingsOn', 'placesOn', 'entryFor', 'gateFor', 'closedBlocks', 'lockFor', 'lightFor', 'journal', 'encounterFor', 'triggersFor']) must(typeof story[n] === 'function', `the export ${n} is kept`);
} catch (e) { failed++; console.log(`FAIL step-822: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-822' : 'PASS step-822'); process.exit(failed ? 1 : 0);
