// Review 7 (defeat): the 'robbed' outcome takes one thing from the bag, but never a quest thing (an item with no price, cost_gp: the
// Brass Key, the Moonpetal Draught, Father's Note). Before, any id of the bag could go, so a lost fight could take the Brass Key and
// leave the Prologue unable to go on. Gold and HP as card 674 says. Run: node test/review/r36-defeat-robbed.mjs
import { harness } from './_lib.mjs';
import { mkReal, Dft } from './_battle.mjs';
const T = harness('review-r36-defeat-robbed');
try {
  for (let seed = 1; seed <= 12; seed++) {
    const e = await mkReal({ seed });
    e.state.bag = { 'brass-key': 1, 'moonpetal-draught': 1, 'fathers-note': 1, dagger: 1 }; e.state.gold = 15.37; e.state.hero.hp = 0;
    const d = Dft.createDefeat(e); d.force('robbed'); await d.fall();
    const gone = ['brass-key', 'moonpetal-draught', 'fathers-note'].filter((id) => !e.state.bag[id]);
    T.must(gone.length === 0, `seed ${seed}: no quest thing is taken (gone: ${gone})`);
    T.must(!e.state.bag.dagger, `seed ${seed}: the one thing with a price (the dagger) is the one taken (bag ${JSON.stringify(e.state.bag)})`);
    T.must(e.state.gold === 7.68, `seed ${seed}: half the gold, to the hundredth, is taken (15.37 -> ${e.state.gold})`);
  }
  // only quest things: nothing is taken and the telling says 0
  const e = await mkReal(); e.state.bag = { 'brass-key': 1 }; e.state.gold = 3; e.state.hero.hp = 0;
  const d = Dft.createDefeat(e); d.force('robbed'); await d.fall();
  const said = e.talk.said.map((x) => x.pages.map((p) => p.text).join(' ')).join(' ');
  T.must(e.state.bag['brass-key'] === 1 && /: 0\./.test(said), `with only a quest thing nothing is taken, and the page says 0 (bag ${JSON.stringify(e.state.bag)}; "${said}")`);
  // author, 27 Nov: story items are marked quest: true; an ordinary thing without a price (Maren's healing draught) can still be taken
  { const e = await mkReal(); e.state.bag = { 'brass-key': 1, 'healing-draught': 1 }; e.state.gold = 3; e.state.hero.hp = 0;
    const d = Dft.createDefeat(e); d.force('robbed'); await d.fall();
    T.must(e.state.bag['brass-key'] === 1 && !e.state.bag['healing-draught'], `an unpriced thing that is not a story item can be taken, the key never (bag ${JSON.stringify(e.state.bag)})`); }
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
T.end();
