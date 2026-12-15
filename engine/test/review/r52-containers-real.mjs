// r52: keepsakes in barrels, crates and boxes, and Pella's Knight (story/drafts/KEEPSAKES-V2.md, approved 29 Nov: "most of the things
// will be found in crates... barrels and boxes or chests should be the standard thing"). From New game: A on the crate by Rowan's
// door shows Rowan's look once, then the loot screen (card V2OP: "THE BARREL"; B leaves the horseshoe in it, A takes it); emptied, it
// gives 5 XP, shows the one how-to (dark box, [A] yellow) once, and the barrel stays, solid and searched; the knight's feed sack at the
// barn door starts Pella's Knight; Pella's answer takes the knight, gives a draught and ends the quest.
// Real game, headless Chromium. Run from engine/: node test/review/r52-containers-real.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r52-containers-real');
const dog = setTimeout(() => { console.log('FAIL review-r52-containers-real: no answer in 170 s'); process.exit(1); }, 170000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
const st = () => g.ev(`const s = __main.engine.state; return { bag: s.bag, xp: s.hero.xp, flags: s.flags, used: s.used, quests: s.quests };`);
// the box's text as read: a highlighted word is its own piece (V2LK), so pieces are joined and spaces squashed
const box = () => g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'box').map((t) => t.text).join(' ').replace(/\\s+/g, ' ').replace(/ ([.,])/g, '$1');`);
const top = () => g.ev('return __main.engine.input.top() && __main.engine.input.top().name');
const texts = () => g.ev('return __main.engine.text.drawn().map((t) => t.text);');
// A on the thing in front, reading the boxes, until the loot screen is on top (or nothing is open)
const toLoot = async (seen) => { await g.press('Space'); await g.wait(500);
  for (let i = 0; i < 10 && (await top()) !== 'page:loot' && (await g.ev('return !!window.__game.dialogueOpen;')); i++) { seen.push(await box()); await g.press('Space'); await g.wait(400); } };
const toEnd = async (seen) => { for (let i = 0; i < 14 && (await g.ev('return !!window.__game.dialogueOpen;')); i++) { if (seen) seen.push(await box()); await g.press('Space'); await g.wait(300); } await g.idle(4000); };
try {
  const pack = await g.ev(`return __main.engine.content.pack.things.filter((t) => t.id.startsWith('ks-')).map((t) => [t.id, t.sprite, t.sprite_used]);`);
  T.must(J(pack.map((t) => t[0])) === J(['ks-old-horseshoe', 'ks-thornreach-penny', 'ks-carved-knight', 'ks-candle-stub']), `four keepsakes (got ${J(pack.map((t) => t[0]))})`);
  T.must(pack.every((t) => t[1] == null && t[2] == null), `all four are in containers painted on the map, no pictures of their own (the author, 29 Nov: "use the barrels that appear in the painting") (${J(pack)})`);
  // the barrel painted by Rowan's house (46,32): from below it, facing up
  let s0 = await st();
  await g.ev(`await __main.engine.walk.enter({ map: 'brindlemere', x: 46, y: 33, facing: 'up' }, null); return true;`); await g.idle(5000);
  const look = [];
  await toLoot(look);
  T.must(look.some((b) => b.includes('A rusty horseshoe')), `Rowan's look first (boxes ${J(look)})`);
  T.must(await top() === 'page:loot' && (await texts()).includes('THE BARREL'), `then the loot screen, "THE BARREL" (top ${await top()}, ${J((await texts()).slice(0, 4))})`);
  // the first look at a thing gives game.json's xp_first.thing XP once (card V2FX); it lands when the screen closes
  const XPF = await g.ev(`return ((__main.engine.content.game || {}).xp_first || {}).thing || 0;`);
  // B: nothing taken, nothing lost; A again: straight to the screen (his look is said once: no line twice)
  await g.press('Escape'); await g.wait(500); await g.idle(3000);
  let s1 = await st();
  T.must(!s1.bag['old-horseshoe'] && !s1.used.includes('ks-old-horseshoe') && s1.xp === s0.xp + XPF, `B leaves it in the barrel (bag ${J(s1.bag)}, xp ${s1.xp})`);
  const again = []; await toLoot(again);
  T.must(await top() === 'page:loot' && again.length === 0, `A again opens the screen with no line before it (boxes ${J(again)})`);
  // card V2CX: A opens the choice box, its cursor on Look (the author, 29 Nov: Look first); down, A takes it: the barrel is empty,
  // the screen closes, then the find's XP and the how-to
  await g.press('Space'); await g.wait(400);
  const box = await texts(), lookWord = await g.ev('return __main.engine.content.texts.itemscreen.look_choice;');
  const choices = box.map((t) => t.replace(/^[>▶ ]+/, '').trim()), at = box.findIndex((t) => /^[>▶]/.test(t) && t.includes(lookWord));
  T.must(at >= 0 && choices.indexOf(lookWord) < choices.indexOf('Take') && !(await st()).bag['old-horseshoe'], `A opens the choice box with "${lookWord}" first, nothing taken yet (${J(box.slice(-4))})`);
  await g.press('ArrowDown'); await g.wait(200); await g.press('Space'); await g.wait(500);
  const seen = []; await toEnd(seen);
  s1 = await st();
  T.must(s1.bag['old-horseshoe'] === 1, `A takes the horseshoe (bag ${J(s1.bag)})`);
  T.must(s1.xp === s0.xp + XPF + 5, `and 5 XP (${s0.xp} + ${XPF} for the first look -> ${s1.xp})`);
  T.must(seen.some((b) => b.includes('Search them with A.')), `the how-to is shown after the first search (${J(seen)})`);
  T.must(s1.flags.includes('containers-taught') && s1.used.includes('ks-old-horseshoe'), 'the how-to is marked shown and the barrel searched');
  T.must(await g.ev(`return __main.engine.map.solid(46, 32) || !!(__main.engine.actors.at(46, 32) || {}).solid;`), 'the barrel still blocks the way');
  await g.press('Space'); await g.wait(500);
  T.must(!(await g.ev('return !!window.__game.dialogueOpen;')), 'A on the searched barrel says nothing more');
  // the knight in the feed sack painted at the barn door (9,8): from below it, facing up; Pella's Knight starts; the how-to is not shown again
  await g.ev(`await __main.engine.walk.enter({ map: 'brindlemere', x: 9, y: 9, facing: 'up' }, null); return true;`); await g.idle(5000);
  const look2 = []; await toLoot(look2);
  T.must(await top() === 'page:loot' && (await texts()).includes('THE FEED SACK'), `the sack's loot screen, "THE FEED SACK" (${J((await texts()).slice(0, 4))})`);
  await g.press('Space'); await g.wait(400); await g.press('ArrowDown'); await g.wait(200); await g.press('Space'); await g.wait(500);   // A, down (Take), A
  const seen2 = []; await toEnd(seen2);
  s1 = await st();
  T.must(s1.bag['carved-knight'] === 1, `the knight is in the bag (${J(s1.bag)})`);
  T.must(s1.quests['pellas-knight'] && s1.quests['pellas-knight'].stage === 1, `Pella's Knight is on, stage 1 (${J(s1.quests['pellas-knight'])})`);
  T.must(seen2.some((b) => b.includes("Quest added: The Wooden Knight")), `"Quest added: The Wooden Knight" is shown (${J(seen2)})`);
  T.must(!seen2.some((b) => b.includes('Search them with A.')), 'the how-to is shown once only');
  T.must(await g.ev(`return __main.engine.map.solid(9, 8) || !!(__main.engine.actors.at(9, 8) || {}).solid;`), 'the sack still blocks the way');
  // Pella's answer, run as the talk runs it
  const rep = await g.ev(`for (const t of __main.engine.content.pack.talks['pella-thrushcombe']) for (const r of t.replies || []) if (r.id === 'pella-thrushcombe.knight') return r; return null;`);
  // since the talk fixes of 15 Dec it also waits for Lost Things to be over (no more than four answers at once)
const whens = rep ? [].concat(rep.when) : [];
T.must(rep && whens.includes('has:carved-knight') && whens.includes('not:stage:lost-things:1-4') && rep.say === 'I found something of yours', `Pella has the answer "I found something of yours" while Rowan has the knight, once Lost Things is over (${J(rep && rep.say)}, ${J(rep && rep.when)})`);
  if (rep) {
    const xp0 = s1.xp, draughts = s1.bag['healing-draught'] || 0;
    await g.ev(`window.__done = false; __main.engine.runner.run(${J(rep.do)}).then(() => { window.__done = true; }); return true;`);
    for (let i = 0; i < 10 && !(await g.ev('return window.__done')); i++) { await g.press('Space'); await g.wait(300); }
    const s2 = await st();
    T.must(!s2.bag['carved-knight'] && (s2.bag['healing-draught'] || 0) === draughts + 1 && s2.xp === xp0 + 25, `the knight goes, a draught and 25 XP come (${J(s2.bag)}, xp ${xp0} -> ${s2.xp})`);
    T.must(s2.quests['pellas-knight'] && s2.quests['pellas-knight'].done === true, `Pella's Knight is done (${J(s2.quests['pellas-knight'])})`);
  }
  T.must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, `threw: ${x && x.stack || x}`); }
clearTimeout(dog); await g.close(); T.end();
