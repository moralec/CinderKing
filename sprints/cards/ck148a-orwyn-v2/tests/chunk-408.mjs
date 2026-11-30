// step 408 (data/sprites.json): a picture for the moonpetal draught
import { run, json } from './lib.mjs';
run(408, { must: ['data.sprites.questitems'], also: ['data.sprites'] }, async (t) => {
  const s = json('data/sprites.json');
  t.must(s.items && JSON.stringify(s.items['moonpetal-draught']) === JSON.stringify(['Potion', 38]), `data/sprites.json items["moonpetal-draught"] must be ["Potion", 38] (it is ${JSON.stringify(s.items && s.items['moonpetal-draught'])})`);
});
