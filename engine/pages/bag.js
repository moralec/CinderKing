// pages/bag.js — My bag (step 885): what Rowan carries and is not wearing, on the one item screen (pages/itemscreen.js).
// The author, 29 Nov: "exactly the same screen 3 times with different titles: My bag, on sale, barrel etc." and "The bag should not
// show anything equipped" (worn things live on the Gear page). Each thing's one action is the one the item card names today
// (core/itemfacts.js facts().act): drink, read, wear or wield; a thing with none (a keepsake) has only START look closer and B.
// Words: texts.bag. Named exports only. Draws only through the engine object (through openItemScreen). Pure engine code.
import { openItemScreen } from './itemscreen.js';
import { openItemCard } from './itemcard.js';
import { rows as bagRows, wear, remove as bagRemove } from '../core/bag.js';
import { facts } from '../core/itemfacts.js';
import { healHero, eatHitDie, outfit, derive } from '../core/hero.js';

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? String(v[k]) : ''));

/** The things in the bag that are not worn, as the item screen's things: [{id, icon, count}] (keepsakes last, as core/bag.js rows). */
export function bagThings(state, content) {
  return bagRows(state, content.items).filter((r) => !r.worn).map((r) => ({ id: r.id, icon: facts(r.id, state, content).icon, count: r.count }));
}

/** The gold and the count for the side: ["22 gp", "3 things"]. */
export function bagSide(state, content, T) {
  const n = bagThings(state, content).reduce((s, t) => s + t.count, 0);
  return [fill(T.gold, { gold: Math.floor(state.gold) }), { text: n === 1 ? T.one : fill(T.count, { n }), soft: true }];
}

/** openBag(engine) — open My bag; resolves when it closes. */
export async function openBag(engine) {
  const T = engine.content.texts.bag;
  const C = engine.content;
  const S = engine.state;
  const items = C.items;
  let said = null;        // {id, text}: what the last action did, shown on the strip's second line until the cursor moves on

  function strip(t) {
    const f = facts(t.id, S, C);
    const name = t.count > 1 ? fill(T.many, { name: f.name, n: t.count }) : f.name;
    if (said && said.id === t.id) return [name, said.text];
    return [name, f.facts[0] || f.line || ''];
  }

  function action(t) {
    const f = facts(t.id, S, C);
    const item = items[t.id];
    if (f.act === 'drink') {
      return { verb: T.verbs.drink, run() {
        const d = derive(S.hero, items, C.srd.rules);
        if (S.hero.hp === null) S.hero.hp = d.maxHp;
        healHero(S.hero, engine.rng.roll(item.effect.heal), d.maxHp);
        bagRemove(S, t.id, 1);
        said = { id: t.id, text: fill(T.drank, { hp: S.hero.hp, max: d.maxHp }) };
        // the next thing under the cursor, when the last one is gone, shows what happened too
        if (!S.bag[t.id]) said = null;
      } };
    }
    // a ration (the author, 11 Dec): a short rest, one Hit Die rolled out of sight; with none left it stays in the bag and Rowan
    // says he is tired; with HP full nothing happens (the card's A is off then, as for a draught)
    if (f.act === 'eat') {
      return { verb: T.verbs.eat, run() {
        const d = derive(S.hero, items, C.srd.rules);
        if (S.hero.hp === null) S.hero.hp = d.maxHp;
        const healed = eatHitDie(S.hero, C.srd.rules, engine.rng, d.maxHp);
        if (healed === null) { said = { id: t.id, text: C.texts.rest.tired }; return; }
        if (healed > 0) bagRemove(S, t.id, 1);
        said = { id: t.id, text: fill(T.ate, { hp: S.hero.hp, max: d.maxHp }) };
        if (!S.bag[t.id]) said = null;
      } };
    }
    if (f.act === 'read') {
      return { verb: T.verbs.read, async run() { await openItemCard(engine, { id: t.id, ctx: 'look' }); } };
    }
    if (f.act === 'wear' || f.act === 'wield') {
      return { verb: T.verbs[f.act], run() {
        wear(S, t.id, item);
        if (engine.triggers) engine.triggers.fire('wear', { item: t.id });
        if (engine.actors && engine.actors.setOutfit) engine.actors.setOutfit(outfit(S.hero, items, C.cast));
      } };
    }
    return null;
  }

  return openItemScreen(engine, {
    mode: 'page:bag',
    title: T.title,
    things: () => bagThings(S, C),
    side: () => bagSide(S, C, T),
    strip,
    action,
  });
}
