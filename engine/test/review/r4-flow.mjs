// Integration: the files together on the Prologue's chest and quest path (newState -> effects -> bag -> hero -> story).
import fs from 'node:fs'; import path from 'node:path';
import {load, harness, SRD, RULES} from './_lib.mjs';
const T = harness('review-r4-flow');
const S = await load('core/state.js'); const E = await load('core/effects.js'); const B = await load('core/bag.js');
const H = await load('core/hero.js'); const St = await load('core/story.js');
const pack = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'test/fixtures/v2-core-e/assets/prologue-pack.json'), 'utf8'));
const game = {start: {at: 'rowan-house#bed', facing: 'down', gold: 0, hero: {name: 'Rowan', cls: 'Ranger', stats: {str: 16, dex: 14, con: 15, int: 9, wis: 13, cha: 11}}}};
const items = {...SRD, 'brass-key': {name: 'Brass Key', kind: 'key'}, 'fathers-note': {name: "Father's Note", kind: 'note'}};
const content = {items, texts: {received: 'Rowan received {items}.', level_up: 'Rowan is now level {level}.'}, pack, srd: {rules: RULES}};
const s = S.newState(game, RULES);
const A7 = ['save', 'saved', 'playtime', 'at', 'hero', 'bag', 'gold', 'flags', 'quests', 'notes', 'used', 'asked', 'seen', 'chapter', 'rng', 'visited'];   // asked: card V2RA (the replies asked once); chapter: card V2CU (29 Nov); visited: design map-screen (8 Dec)
T.must(JSON.stringify(Object.keys(s).sort()) === JSON.stringify([...A7].sort()), 'newState has exactly the A7 keys');
const added = [];
for (const step of pack.start) if (E.EFFECTS.includes(Object.keys(step)[0])) added.push(E.applyEffect(step, s, content).questAdded);
T.must(added.every((q) => q === null), 'the start script (under black) shows no "Quest added"');
T.must(St.talkFor(pack, 'orwyn', s) && St.talkFor(pack, 'orwyn', s).when === 'stage:lost-things:0', "Orwyn's hand-over talk is the one at stage 0");
T.must(E.applyEffect({quest: 'lost-things', to: 'advance'}, s, content).questAdded === 'Lost Things', 'his hand-over says "Quest added"');
// the chest's gear goes in the bag and can be worn; then the numbers follow.
E.applyEffect({give: ['rapier', 'leather-armor', 'shield']}, s, content);
for (const id of ['rapier', 'leather-armor', 'shield']) { try { B.wear(s, id, items[id]); } catch (e) { T.must(false, `wear ${id}: ${e.message}`); } }
const d = H.derive(s.hero, items, RULES);
T.must(d.ac === 15 && d.attack === 5 && d.damage === '1d8+3', `derive with the chest gear: AC 15, +5, 1d8+3 (got ${d.ac}, ${d.attack}, ${d.damage})`);
E.applyEffect({heal: 'full'}, s, content);
T.must(s.hero.hp === d.maxHp, 'heal full from a new state (hp null) reaches maxHp');
T.end();
