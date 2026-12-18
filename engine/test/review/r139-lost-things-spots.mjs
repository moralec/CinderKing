// Review 139 (the author, 18 Dec: "randomize locations a bit... 9 or 12 different locations in the map where things can show up, and
// we randomly locate the items in 3 of them"; then 4 spots a thing, hints that name the real spot, 12 spots approved): the script
// word `pick` sets one flag of a list at random, once (core/effects.js); the Prologue's start picks a spot for each of Orwyn's three
// things, an entry into Brindlemere picks for a save made before; only the picked copy shows; Maren, Pella and Mabel name its spot;
// finding it counts as before and the journal reads it. On the game's compiled Prologue (data/story/P.json).
import fs from 'node:fs'; import path from 'node:path';
import { load, harness } from './_lib.mjs';
const T = harness('r139-lost-things-spots');
const S = await load('core/state.js'); const E = await load('core/effects.js'); const St = await load('core/story.js');
const pack = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/story/P.json'), 'utf8'));
const game = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/game.json'), 'utf8'));
const content = { pack, items: {}, texts: {} };
const THINGS = { 'oak-shield': 'elder-maren', 'moonpetal-bottle': 'pella-thrushcombe', 'brass-key-nest': 'mabel-fenn' };
const flagsOf = (id) => [1, 2, 3, 4].map((k) => `${id}-at-${k}`);
const seq = (list) => { let i = 0; return (n) => list[i++ % list.length] % n; };

// 1. the word: one of the list, never two, and a second pick changes nothing
{
  const s = S.newState(game);
  E.applyEffect({ pick: ['a', 'b', 'c', 'd'] }, s, content, null, () => 2);
  T.must(s.flags.includes('c') && !['a', 'b', 'd'].some((f) => s.flags.includes(f)), `pick sets the one luck names (${s.flags})`);
  E.applyEffect({ pick: ['a', 'b', 'c', 'd'] }, s, content, null, () => 0);
  T.must(s.flags.filter((f) => 'abcd'.includes(f)).join() === 'c', 'a second pick of the same list changes nothing');
  const seen = new Set();
  for (let i = 0; i < 200; i++) { const t = S.newState(game); E.applyEffect({ pick: ['a', 'b', 'c', 'd'] }, t, content, null, (n) => Math.floor(Math.random() * n)); seen.add(t.flags.find((f) => 'abcd'.includes(f))); }
  T.must(seen.size === 4, `200 picks with real luck land on all four (${[...seen].sort()})`);
  let threw = false; try { E.applyEffect({ pick: [] }, S.newState(game), content); } catch { threw = true; }
  T.must(threw, 'an empty pick is refused');
}
// 2. the Prologue's start picks all three, before the quest is switched on
const picks = pack.start.filter((c) => c.pick);
T.must(picks.length === 3 && Object.keys(THINGS).every((id) => picks.some((p) => JSON.stringify(p.pick) === JSON.stringify(flagsOf(id)))),
  `the start script picks a spot for each of the three things (${JSON.stringify(picks)})`);
const trig = St.triggersFor(pack, 'enter', { map: 'brindlemere' }, S.newState(game)).filter((t) => (t.do || []).some((c) => c.pick));
T.must(trig.length === 1 && trig[0].do.filter((c) => c.pick).length === 3, 'entering Brindlemere picks too (a save from before the spots)');
// 3. every spot, for each thing: only its copy shows, its look and its hint name it, and finding it counts
const looks = { 'oak-shield': ['in the reeds', 'mill stream', 'south road', 'east meadow'], 'moonpetal-bottle': ['glinting in the grass', 'chapel path', 'roots of the big tree', 'among the cabbages'],
  'brass-key-nest': ['tangled in a magpie', 'by the chapel', "by Fenn's shop", 'by the old ruin'] };
const hints = { 'oak-shield': ['towards the water', 'towards the mill', 'south road', 'east meadow'], 'moonpetal-bottle': ['across the road', 'chapel path', 'big tree behind the Kettle', 'garden by your house'],
  'brass-key-nest': ['west side', 'tree by the chapel', 'outside my shop', 'by the old ruin'] };
const textOf = (x) => JSON.stringify(x);
for (let k = 1; k <= 4; k++) {
  const s = S.newState(game);
  for (const c of pack.start) if (E.EFFECTS.includes(Object.keys(c)[0])) E.applyEffect(c, s, content, null, () => k - 1);
  E.applyEffect({ quest: 'lost-things', to: 'advance' }, s, content);          // Orwyn gives the mission: stage 1
  const shown = St.thingsOn(pack, 'brindlemere', s).filter((t) => t.sprite && Object.keys(THINGS).some((id) => t.id === id || t.id.startsWith(id + '-')));
  T.must(shown.length === 3, `spot ${k}: three things show, one of each (${shown.map((t) => t.id + '@' + t.spot)})`);
  for (const [id, who] of Object.entries(THINGS)) {
    const mine = shown.filter((t) => t.id === id || t.id.startsWith(id + '-'));
    const cid = k === 1 ? id : `${id}-${k}`;
    T.must(mine.length === 1 && mine[0].id === cid, `spot ${k}: ${id} shows as ${cid} only (${mine.map((t) => t.id)})`);
    const th = pack.things.find((t) => t.id === cid);
    T.must(textOf(th.says).includes(looks[id][k - 1]), `spot ${k}: ${cid}'s look names its spot ("${looks[id][k - 1]}")`);
    const talk = St.talkFor(pack, who, s);
    const said = talk ? textOf(talk.greet) + textOf(St.repliesFor(talk, s, pack.quests)) : '';
    T.must(said.includes(hints[id][k - 1]), `spot ${k}: ${who}'s hint names it ("${hints[id][k - 1]}")`);
    const wrong = hints[id].filter((h, i) => i !== k - 1 && said.includes(h));
    T.must(wrong.length === 0, `spot ${k}: ${who} names no other spot (${wrong})`);
  }
  // find the shield: found flag, stage 2, the journal's shield line; it is gone from the map
  const sh = pack.things.find((t) => t.id === (k === 1 ? 'oak-shield' : `oak-shield-${k}`));
  for (const c of sh.says[0].do) if (E.EFFECTS.includes(Object.keys(c)[0])) E.applyEffect(c, s, content);
  T.must(s.flags.includes('found-oak-shield') && S.questStage(s, 'lost-things') === 2, `spot ${k}: finding the shield sets found-oak-shield and moves the quest to 2`);
  T.must(!St.thingsOn(pack, 'brindlemere', s).some((t) => t.sprite && (t.id === 'oak-shield' || t.id.startsWith('oak-shield-'))), `spot ${k}: the shield is gone from the map`);
  const j = St.journal(pack, s).quests.find((q) => q.id === 'lost-things');
  T.must(j && /oak shield is back in my hands\. His/.test(j.text || ''), `spot ${k}: the journal has the shield line, with no place in it (${j && j.text})`);
}
// 4. no line names a spot that is no longer fixed
const all = JSON.stringify(pack);
for (const gone of ['the wind had dropped it in the reeds', 'out of the long grass', 'still missing, somewhere in the grass', 'anywhere near the water', 'Find the moonpetal draught, north of the road'])
  T.must(!all.includes(gone), `no "${gone}" left`);
T.end();
