// Review fixes F5, F8 (cond.js, story.js) and F10 (hero.js).
import {load, harness, RULES, hero} from './_lib.mjs';
const T = harness('review-r3-cond-story-hero');
const C = await load('core/cond.js'); const St = await load('core/story.js'); const H = await load('core/hero.js');
const quests = {'the-crypt': {name: 'The Crypt', kind: 'main', chapter: 1}};
const state = {flags: [], quests: {'the-crypt': {stage: 1, done: false}}, used: [], gold: 0, bag: {}, hero: {worn: {}}};
// F5: chapter-N without the pack's quests used to read as false (a guess). Now it throws; with them it is answered.
T.must(T.throws(() => C.cond('chapter-1', state), /chapter-1.*quests/), 'cond("chapter-1") without quests throws');
T.must(C.cond('chapter-1', state, quests) === true, 'cond("chapter-1") with quests is true at stage 1');
const talk = {replies: [{say: 'East', when: 'chapter-1'}, {say: 'Bye'}]};
T.must(T.throws(() => St.repliesFor(talk, state), /chapter-1/), 'repliesFor with a chapter reply and no quests throws');
T.must(St.repliesFor(talk, state, quests).length === 2, 'repliesFor with quests keeps the chapter reply');
T.must(St.repliesFor({replies: [{say: 'Hi', when: 'not:storm-night'}]}, state).length === 1, 'repliesFor without quests still answers other conditions');
const thing = {id: 't', says: [{when: 'chapter-1', pages: []}]};
T.must(T.throws(() => St.entryFor(thing, state), /chapter-1/), 'entryFor with a chapter entry and no quests throws');
T.must(St.entryFor(thing, state, quests) === thing.says[0], 'entryFor with quests finds it');
// F8: parse of a non-string names the value.
T.must(T.throws(() => C.parse(42), /unknown condition: 42/), 'parse(42) throws naming 42');
T.must(T.throws(() => C.cond({flag: 'x'}, state, quests), /unknown condition/), 'an object as a condition throws naming it');
// F10: grantXp on a hero with no class throws instead of leaving hp NaN.
const h = hero(); delete h.cls;
T.must(T.throws(() => H.grantXp(h, 300, RULES), /unknown class/), 'grantXp levelling a classless hero throws unknown class');
T.end();
