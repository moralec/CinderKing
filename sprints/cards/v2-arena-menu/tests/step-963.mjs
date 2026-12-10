// step 963 (systems/arena.js: the B menu, draughts, the (i) help, winNow): node plans/v2-arena-menu/tests/step-963.mjs   (in the build folder)
// Design action-battle, "The B menu" and "The (i) popup": B opens Item and Run (no Run for a boss) only when core/arena.js canPause
// allows; the fight waits while the menu is open; a draught's heal is rolled on the fight's dice and it leaves the bag; Item with no
// draught shows texts.json battle.none and the menu stays; B again closes it with nothing spent. On the first arena fight the (i)
// help (texts.json battle.controls_help) opens before the first step, nothing steps until it closes, then help:arena is seen.
// stepN takes drink as an item id and refuses drink and run when no pause is allowed. winNow() ends the fight won.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-963: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-963: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
const POT = 'potion-of-healing';
try {
  const { F, stage, spec, makeRng } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/arena.js')).href);
  // a talk box that stays open until released, recording what it was asked
  const holdTalk = (e) => { const t = { asked: [], release: null };
    e.talk.say = (pages, who, mood, opts) => { t.asked.push({ pages, who, mood, opts }); return new Promise((r) => { t.release = () => r(true); }); };
    return t; };
  const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
  // what is written now, a list row without its cursor mark (layouts.json parts cursor or blank)
  const words = (e) => { const P = e.content.layouts.parts; return e.text.live().map((t) => (t.str.startsWith(P.cursor) || t.str.startsWith(P.blank) ? t.str.slice(1) : t.str)); };
  const spied = (seed) => { const d = makeRng(seed), rolls = [], roll = d.roll.bind(d); d.roll = (x) => { const v = roll(x); rolls.push([x, v]); return v; }; d.rolls = rolls; return d; };
  const T = (e) => e.content.texts.battle;

  // 1. the (i) help on the first arena fight, before the first step
  let e = await stage(), t = holdTalk(e), ar = Ar.createArena(e), result = null;
  must(typeof ar.winNow === 'function', 'createArena(engine) has winNow()');
  ar.open(spec(e, 'rat')).then((v) => { result = v; }); await flush();
  const H = T(e).controls_help;
  must(t.asked.length === 1 && J(t.asked[0].pages) === J(H.pages) && t.asked[0].opts && J(t.asked[0].opts.help) === J(H.help), `the first arena fight opens the (i) help: say(controls_help.pages, ..., {help: controls_help.help}) (asked ${J(t.asked)})`);
  must(ar.view() && ar.view().steps === 0, 'the fight is drawn behind the help, no step yet');
  ar.update(1000); ar.update(1000);
  must(ar.view().steps === 0, `while the help is open the frames step nothing (steps ${ar.view().steps})`);
  let threw = null; try { ar.stepN(5, {}); } catch (x) { threw = x; }
  must(threw && ar.view().steps === 0, 'while the help is open stepN throws and steps nothing');
  must(!(e.state.seen.ids || []).includes('help:arena'), 'help:arena is not seen before the help closes');
  t.release(); await flush();
  must((e.state.seen.ids || []).includes('help:arena'), `help:arena is seen once the help closes (seen.ids ${J(e.state.seen.ids)})`);
  ar.update(1000 / 60); must(ar.view().steps === 1, `then the frames step the fight (steps ${ar.view().steps})`);
  ar.close();
  ar.open(spec(e, 'rat')); await flush();
  must(t.asked.length === 1 && ar.view().help === false, 'the next arena fight: no help');
  ar.close();

  // 2. the B menu: opens when canPause, the fight waits, B closes it with nothing spent
  const ready = async (foeId, more = {}, bag = {}) => { const e = await stage(); e.state.seen.ids = ['help:arena']; Object.assign(e.state.bag, bag);
    const ar = Ar.createArena(e); const o = { e, ar, result: null }; ar.open(spec(e, foeId, more)).then((v) => { o.result = v; }); await flush(); return o; };
  let o = await ready('rat', {}, { [POT]: 2 });
  must(o.ar.view().canPause, 'set-up: at the start the rules allow a pause');
  o.e.input.press('b');
  must(o.ar.view().menu === true, 'B opens the menu when the rules allow a pause');
  must(words(o.e).includes(T(o.e).item) && words(o.e).includes(T(o.e).run), `the menu shows "${T(o.e).item}" and "${T(o.e).run}" (shown: ${J(words(o.e))})`);
  const s0 = o.ar.view().steps; o.ar.update(1000); o.ar.update(1000);
  must(o.ar.view().steps === s0, 'while the menu is open the frames step nothing');
  threw = null; try { o.ar.stepN(1, {}); } catch (x) { threw = x; } must(threw, 'while the menu is open stepN throws');
  o.e.input.press('b');
  must(o.ar.view().menu === false && !words(o.e).includes(T(o.e).run), 'B again closes the menu');
  must(o.e.state.bag[POT] === 2, 'nothing is spent');
  o.ar.update(1000 / 60); must(o.ar.view().steps === s0 + 1, 'the fight resumes');
  o.ar.close();
  // a boss: Item only
  o = await ready('giant-rat', { boss: true });
  o.e.input.press('b');
  must(o.ar.view().menu && words(o.e).includes(T(o.e).item) && !words(o.e).includes(T(o.e).run), `against a boss the menu has no "${T(o.e).run}"`);
  o.ar.close();
  // during a tell: nothing
  o = await ready('giant-rat', { dice: makeRng(4) });
  let guard = 0; while (o.ar.view().foe.state !== 'tell' && guard++ < 3000) o.e.held.add('right'), o.ar.update(1000 / 60);
  must(o.ar.view().foe.state === 'tell', 'set-up: the foe is in its tell');
  o.e.input.press('b');
  must(o.ar.view().menu === false, 'B during a tell opens nothing');
  o.ar.close();

  // 3. Item: none in the bag -> the words, and the menu stays; with draughts -> the list, a pick rolls on the fight's dice
  o = await ready('rat');
  o.e.input.press('b'); o.e.input.press('a');
  must(words(o.e).includes(T(o.e).none) && o.ar.view().menu === true, `Item with no draught: "${T(o.e).none}", and the menu stays`);
  o.ar.close();
  const dice = spied(7), world = await stage();
  o = await ready('rat', { dice, hero: { hp: 5, maxHp: 20, ac: 14, attack: 5, damage: '1d8+3' } }, { [POT]: 2 });
  const w0 = o.e.rng.state !== undefined ? J(o.e.rng.state) : null;
  o.e.input.press('b'); o.e.input.press('a');
  const potName = o.e.content.items[POT].name;
  must(words(o.e).some((w) => w === potName + ' x2'), `Item: the bag's draughts, "${potName} x2" (shown: ${J(words(o.e))})`);
  o.e.input.press('a');
  must(o.e.state.bag[POT] === 1, `the draught leaves the bag (left ${o.e.state.bag[POT]})`);
  must(o.ar.view().menu === false, 'the menu closes');
  const healRoll = dice.rolls.find((r) => r[0] === o.e.content.items[POT].effect.heal);
  must(healRoll, `its heal is rolled on the fight's dice (${o.e.content.items[POT].effect.heal}; rolls ${J(dice.rolls)})`);
  const ev = o.ar.stepN(1, {}), dr = ev.find((x) => x.kind === 'drink');
  must(dr && healRoll && dr.heal === healRoll[1], `the next step drinks it: heal ${healRoll && healRoll[1]} (events ${J(ev)})`);
  must(o.ar.view().hero.hp === 5 + (healRoll ? healRoll[1] : 0), `Rowan's HP ${o.ar.view().hero.hp}`);
  o.ar.close();
  // Run
  o = await ready('rat', { dice: makeRng(3) });
  o.e.input.press('b'); o.e.input.press('down'); o.e.input.press('a');
  must(o.ar.view().menu === false, 'Run closes the menu');
  const rev = o.ar.stepN(1, {});
  must(rev.some((x) => (x.kind === 'over' && x.result === 'fled') || x.kind === 'run_fail'), `the next step runs: fled or a failed run (events ${J(rev)})`);
  o.ar.close();

  // 4. stepN: drink is an item id; refused (no step) when the rules allow no pause or it is not a draught in the bag
  o = await ready('giant-rat', { dice: makeRng(4), hero: { hp: 5, maxHp: 20, ac: 14, attack: 5, damage: '1d8+3' } }, { [POT]: 3 });
  let evs = o.ar.stepN(1, { drink: POT });
  must(evs.some((x) => x.kind === 'drink') && o.e.state.bag[POT] === 2, `stepN(1, {drink: "${POT}"}) drinks one (events ${J(evs)}; left ${o.e.state.bag[POT]})`);
  guard = 0; while (o.ar.view().foe.state !== 'tell' && guard++ < 3000) o.ar.stepN(1, { dx: 1 });
  const at = o.ar.view().steps;
  threw = null; try { o.ar.stepN(1, { drink: POT }); } catch (x) { threw = x; }
  must(threw && o.e.state.bag[POT] === 2 && o.ar.view().steps === at, 'during a tell, drink is refused: it throws, nothing leaves the bag, no step');
  threw = null; try { o.ar.stepN(1, { run: true }); } catch (x) { threw = x; }
  must(threw && o.ar.view().steps === at, 'during a tell, run is refused');
  o.ar.close();
  o = await ready('rat');
  threw = null; try { o.ar.stepN(1, { drink: POT }); } catch (x) { threw = x; }
  must(threw && o.ar.view().steps === 0, 'a draught not in the bag is refused');
  o.ar.close();

  // 5. winNow
  o = await ready('rat');
  must(o.ar.winNow() === true, 'winNow() is true when a fight is open'); await flush();
  must(o.result === 'won' && o.ar.view().over === 'won' && o.ar.view().foe.hp === 0, `the fight ends won, the foe at 0 HP (result ${o.result})`);
  must(o.ar.winNow() === false, 'a second winNow() is false');
  o.ar.close();
  must(o.ar.winNow() === false, 'winNow() with no fight is false');
} catch (x) { failed++; console.log(`FAIL step-963: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-963' : 'PASS step-963'); process.exit(failed ? 1 : 0);
