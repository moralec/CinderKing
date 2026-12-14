// Review 116 (engine audit H5d, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): dead and doubled code in the core. The
// slot rule (where a thing is worn) was written four times (hero, itemfacts twice, Gear); the damage average twice (hero, itemfacts);
// derive looked each worn thing up to six times and worked out max HP beside _maxHp; story.js's gateFor was called by nothing;
// herd.js fixed the cell at 16 px and animals.js did too; newState took rules it never read; the quest-added effect alone returned
// no gains; the walk made "seen" three times though every state has it. Node: one of each, and they behave. Run from the build folder.
import fs from 'node:fs'; import path from 'node:path'; import {load, harness} from './_lib.mjs';
const T = harness('r116-dead-core-code');
const src = (f) => fs.readFileSync(path.resolve(f), 'utf8');
const H = await load('core/hero.js'), St = await load('core/story.js'), Hd = await load('core/herd.js'), S = await load('core/state.js');
T.must(typeof H.slotOf === 'function' && H.slotOf({kind: 'shield'}) === 'shield' && H.slotOf({kind: 'potion'}) === null && H.slotOf({kind: 'ring', slot: 'ring'}) === 'ring', 'hero.js slotOf: the slot, else weapon/armor/shield, else null');
const slotRule = /\.slot \|\| \((item|data)\.kind === 'weapon'|\.slot \|\| \(\['weapon'/;
for (const f of ['core/itemfacts.js', 'pages/gear.js']) T.must(!slotRule.test(src(f)), `${f} keeps no slot rule of its own`);
T.must(typeof H.avgDamage === 'function' && H.avgDamage('2d6+1') === 8 && H.avgDamage('3') === 3, 'hero.js avgDamage: 2d6+1 is 8');
T.must(!/function avg\(/.test(src('core/itemfacts.js')), 'itemfacts.js keeps no damage average of its own');
T.must((src('core/hero.js').match(/Math\.floor\(die \/ 2\) \+ 1 \+ conMod/g) || []).length === 1, 'hero.js works out max HP in one place');
T.must(St.gateFor === undefined, 'story.js has no gateFor');
let threw = false; try { Hd.makeHerd({kind: {}, count: 1, area: [0, 0, 1, 1], ok: () => true, seed: 1}); } catch (e) { threw = /tile/.test(e.message); }
T.must(threw, 'makeHerd needs the tile size');
T.must(!/\* 16 \+ 8/.test(src('systems/animals.js')), 'animals.js uses the tile size, not 16');
T.must(S.newState.length === 1, `newState takes the game only (${S.newState.length} parameters)`);
T.must(/questAdded: content\.pack\.quests\[id\]\.name, levels: 0, gains: \[\]/.test(src('core/effects.js')), 'the quest-added effect returns gains too');
T.must(!/state\.seen \|\| \(/.test(src('systems/walk.js')) && !/s\.seen \|\| \(/.test(src('systems/walk.js')), 'the walk does not make "seen" again');
T.end();
