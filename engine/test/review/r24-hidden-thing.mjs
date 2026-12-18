// Review 5 (talk), r24: a thing whose show is false (a find already picked up) is not solid: no invisible wall in the reeds
// (core/story.js thingsOn, used by walk.refresh). Node, the real Prologue pack. Run from the build folder: node test/review/r24-hidden-thing.mjs
import fs from 'node:fs';
import {harness, load, fresh} from './_lib.mjs';
const T = harness('r24-hidden-thing');
const {thingsOn} = await load('core/story.js');
const pack = JSON.parse(fs.readFileSync('data/story/P.json', 'utf8'));
// the finds lie in one of four spots each, picked at New game (r139): here the first of each, the shield found
const s = fresh(); s.quests['lost-things'] = {stage: 2, done: false}; s.used.push('oak-shield');
s.flags.push('oak-shield-at-1', 'moonpetal-bottle-at-1', 'brass-key-nest-at-1', 'found-oak-shield');
const b = thingsOn(pack, 'brindlemere', s);
const shield = b.find((t) => t.id === 'oak-shield'), bottle = b.find((t) => t.id === 'moonpetal-bottle');
T.must(shield && shield.sprite === null && shield.solid === false, `the picked-up shield is not drawn and not solid (got ${JSON.stringify(shield)})`);
T.must(bottle && bottle.sprite && bottle.solid === true, `a find still lying there is drawn and solid (got ${JSON.stringify(bottle)})`);
const h = thingsOn(pack, 'rowan-house', s).find((t) => t.id === 'hearth');
T.must(h && h.sprite === null && h.solid === true, `a thing with no picture and no show (the hearth) stays solid (got ${JSON.stringify(h)})`);
T.end();
