// Review fixes F2, F3, F9 (core/effects.js) and F4 (state.js moveQuest).
import {load, harness, SRD, RULES, fresh} from './_lib.mjs';
const T = harness('review-r2-effects'); const E = await load('core/effects.js'); const S = await load('core/state.js');
const content = {items: SRD, texts: {received: 'Rowan received {items}.', quest_added: 'Quest added: {name}', level_up: 'Rowan is now level {level}.'},
  pack: {quests: {'lost-things': {name: 'Lost Things', kind: 'side', chapter: 'P'}}}, srd: {rules: RULES}};
// F3: DESIGN 5.2 "shows Quest added on its first advance". The Prologue's start switches the quest on under black;
// Orwyn's hand-over advances it to 1 - that is when the player is told.
let s = fresh();
let r = E.applyEffect({quest: 'lost-things', to: 'on'}, s, content);
T.must(r.questAdded === null && S.questStage(s, 'lost-things') === 0, `switching on (New game, under black) adds nothing visible (got ${r.questAdded})`);
r = E.applyEffect({quest: 'lost-things', to: 'advance'}, s, content);
T.must(r.questAdded === 'Lost Things', `the first advance (Orwyn's hand-over) is "Quest added" (got ${r.questAdded})`);
r = E.applyEffect({quest: 'lost-things', to: 'advance'}, s, content);
T.must(r.questAdded === null, 'later advances add nothing');
// F2: a give with its own line and xp still grants the xp and says the level-up.
s = fresh();
r = E.applyEffect({give: ['rapier'], xp: 300, line: 'Orwyn hands you his old rapier.'}, s, content);
T.must(s.hero.xp === 300 && s.hero.level === 2 && r.levels === 1, `give with line still grants xp (xp ${s.hero.xp}, level ${s.hero.level}, levels ${r.levels})`);
T.must(JSON.stringify(r.lines) === JSON.stringify(['Orwyn hands you his old rapier.', 'Rowan is now level 2.']), `the line, then the level-up (got ${JSON.stringify(r.lines)})`);
// F9: a note on a quest the pack does not have throws (it would never show in the journal).
T.must(T.throws(() => E.applyEffect({note: 'I found it.', quest: 'lost-thing'}, fresh(), content), /unknown quest: "lost-thing"/), 'note on an unknown quest throws');
// F4: an unknown `to` throws, whether the quest is off or on; a note step written quest-first is caught too.
s = fresh();
T.must(T.throws(() => S.moveQuest(s, 'lost-things', 'finish'), /unknown quest move: "finish"/), 'moveQuest with an unknown to (quest off) throws naming it');
S.moveQuest(s, 'lost-things', 'on');
T.must(T.throws(() => S.moveQuest(s, 'lost-things', 'adv'), /unknown quest move: "adv"/), 'moveQuest with an unknown to (quest on) throws naming it');
T.must(T.throws(() => E.applyEffect({quest: 'lost-things', note: 'I found the shield.'}, s, content), /unknown quest move/), 'a note step whose first key is "quest" is reported, not ignored');
T.end();
