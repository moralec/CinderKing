/** systems/defeat.js – what happens when a battle is lost (part 1 of 2). */
import { remove, addGold } from '../core/bag.js';
import { derive } from '../core/hero.js';

/** Create a defeat handler bound to the given engine. */
export function createDefeat(engine) {
  const defeat = engine.content.defeat;
  const outcomes = defeat.outcomes;
  let _forced = null;

  /** Fix the outcome of the next fall only (for tests). */
  function force(outcome) {
    if (!outcomes.includes(outcome)) {
      throw new Error('unknown outcome: "' + outcome + '"');
    }
    _forced = outcome;
  }

  /** The fall: determine outcome, show narration, take price, set HP. */
  async function fall() {
    // 1. Determine outcome (forced or random)
    const outcome = _forced ?? outcomes[engine.rng.int(outcomes.length)];
    _forced = null;

    // 2. Show the fall line as narration
    await engine.talk.say([{ text: defeat.fall }], null, null);

    // 3. Calculate and apply the price
    const g = engine.state.gold;
    const maxHp = derive(engine.state.hero, engine.content.items, engine.content.srd.rules).maxHp;
    let fee = 0, goldTaken = 0, n = 0;

    if (outcome === 'hand') {
      fee = Math.round(g * defeat.fee * 100) / 100;
      addGold(engine.state, -fee);
      engine.state.hero.hp = maxHp; engine.state.hero.hd_used = 0;   // woken at home: a long rest, Hit Dice back (the author, 11 Dec)
    } else if (outcome === 'robbed') {
      goldTaken = Math.round(g * 50) / 100;
      addGold(engine.state, -goldTaken);
      // Take one thing from the bag (sorted, random pick): anything but a story item. Story items carry `quest: true` in the data
      // (the Brass Key, the Moonpetal Draught, Father's Note): taking one would leave the story unable to go on (author, 27 Nov:
      // mark story items explicitly, so ordinary unpriced things can still be lost).
      const items = engine.content.items;
      const ids = Object.keys(engine.state.bag)
        .filter((id) => engine.state.bag[id] > 0 && items[id] && !items[id].quest).sort();
      if (ids.length > 0) {
        const idx = engine.rng.int(ids.length);
        remove(engine.state, ids[idx], 1);
        n = 1;
      }
      engine.state.hero.hp = maxHp; engine.state.hero.hd_used = 0;   // woken at home: a long rest, Hit Dice back (the author, 11 Dec)
    } else if (outcome === 'town') {
      goldTaken = g;
      addGold(engine.state, -g);
      engine.state.hero.hp = Math.max(1, Math.floor(maxHp / 2));
    }

    // 4. Wake at home
    await engine.walk.enter(engine.content.game.start.home, null);

    // 5. Tell the outcome pages as narration, on a screen that can be seen: inside a script (a boss, a foe in sight) enter() leaves
    // the fade to the script, and the pages were told over black (12 Dec)
    if (engine.fx.isBlack()) await engine.fx.fade('in');
    // 5. Tell the outcome pages as narration
    const mapName = engine.map.current().name;
    const pages = defeat[outcome].map((s) =>
      s.replace(/\{who\}/g, defeat.stranger)
       .replace(/\{place\}/g, mapName)
       .replace(/\{fee\}/g, String(Math.floor(fee)))
       .replace(/\{gold\}/g, String(Math.floor(goldTaken)))
       .replace(/\{n\}/g, String(n))
    );
    await engine.talk.say(pages.map((t) => ({ text: t })), null, null);

    return outcome;
  }

  return { fall, force };
}
