// Chapter 1 played with keys: from the kept save at the Chapter 1 cover (tests/saves/P-8-end.json) to Maren's last talk.
// A trial in the scratchpad (step E4 of story/CHAPTER-1-STEPS.md); it stops at the first step that does not happen.
// usage: node c1play.mjs <repo> [--shots DIR]
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(process.argv[2] || '.');
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const { Session, loadData, sleep } = await import(path.join(ROOT, 'tests/lib/harness.mjs'));
const { pos, idle, walkTo, faceTo, box, onFight } = await import(path.join(ROOT, 'tests/lib/v2play.mjs'));

const CONTENT = path.join(ROOT, 'cinderking'), D = loadData(CONTENT, { v2: true });
const s = await Session.start(path.join(ROOT, 'engine'), { v2: true, data: D, content: CONTENT });
const t = s.t, log = [], said = [];
onFight(t, async () => { await drain(); return true; });
const ev = (x) => t.ev(x);
const mode = () => ev('String(window.__game.mode || "")');
const flags = () => ev('window.__game.flags || []');
const quest = () => ev('(window.__game.quests || {})["the-restless-crypt"] || null');
const qs = (id) => ev(`(window.__game.quests || {})[${JSON.stringify(id)}] || null`);
const bag = () => ev('(window.__game.inventory || []).map((r) => r.id || (r.item && r.item.id))');
const count = (id) => ev(`(window.__game.inventory || []).filter((r) => r.id === ${JSON.stringify(id)}).reduce((n, r) => n + (r.count || 1), 0)`);
const hp = () => ev('(() => { const p = (window.__game.party || [])[0]; return p ? p.hp + "/" + p.maxHp + " L" + p.level + " xp" + p.xp : "?"; })()');
let n = 0;
class Fail extends Error {}
const need = (c, why) => { if (!c) throw new Fail(why); };
const snap = async (name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await t.shot(path.join(SHOTS, `${String(n).padStart(2, '0')}-${name.replace(/[^a-z0-9]+/gi, '-')}.png`)).catch(() => {}); } };

/** play out whatever is up: pages (A), replies (A, each asked once until only leaving is left), battles (A), the loot screen (B) */
const lists = {}, losses = [];
async function drain(max = 400) {
  let fights = 0, quiet = 0, noDrink = 0; const seen = {}, trail = [];
  for (let i = 0; i < max; i++) {
    const m = await mode(); trail.push(m + (await ev('window.__game.dialogueOpen ? "+box" : ""')) + (await ev('window.__game.idle ? "+idle" : ""'))); if (trail.length > 30) trail.shift();
    if (m === 'battle') { if (/[>▶]\s*Healing Draught/.test(await ev("T.texts().map(x => x.text).join('\\n')"))) { await t.A(150); await sleep(300); continue; }
      if (/[>▶]\s*(Item|Run)\b/.test(await ev("T.texts().map(x => x.text).join('\\n')"))) { await t.arrow('up', 60); continue; }
      if ((await ev('(window.__game.party || [{}])[0].hp')) < 8 && (await bag()).includes('healing-draught') && /[>▶]\s*Attack\b/.test(await ev("T.texts().map(x => x.text).join('\\n')"))) { await t.arrow('down', 60); await t.A(150); said.push('[drinks a draught]'); await sleep(400); continue; }
      // the arena (since 6 Dec): a draught from the B menu when hurt, as a player would (B, Items, the first draught; 12 Dec)
      if ((await ev('(() => { const b = window.__game.battle, v = b && b.arena; return !!(v && v.hero && v.hero.hp > 0 && v.hero.hp <= v.hero.maxHp / 2); })()')) && (await bag()).includes('healing-draught') && (noDrink = Math.max(0, noDrink - 1)) === 0) {
        const before = await count('healing-draught'); await t.B(120); await sleep(150); await t.A(120); await sleep(150); await t.A(120); await sleep(300);
        if ((await count('healing-draught')) < before) said.push('[drinks a draught]'); else { noDrink = 12; for (let j = 0; j < 4 && (await ev('!!(window.__game.battle.arena && window.__game.battle.arena.menu)')); j++) await t.B(120); }   // the menu would not give one (the dice tray up, 12 Dec): close it and swing a while
        continue; }
      await t.A(120); if (!fights++) said.push(`[battle] ${await ev("T.texts().map(x => x.text).filter(x => x && !/Rowan|^\\d/.test(x)).slice(0, 2).join('/')")} ${await hp()} bag ${(await bag()).join(',')}`); continue; }
    if (/^page:loot/.test(m)) { said.push(`[loot] ${(await box(t)).slice(0, 60)}`); await t.B(150); continue; }
    if (/gameover|game-over|dead/i.test(m)) throw new Fail(`game over (${m}) at ${JSON.stringify(await pos(t))}`);
    if (await ev('!!window.__game.dialogueOpen')) { const b = await box(t); if (b && said[said.length - 1] !== b) said.push(b.replace(/\n/g, ' ').slice(0, 110));
      // the same box over and over: a stray A as a box closed has opened what Rowan faces (waking at home he faces his bed, 12 Dec):
      // close it with B and step away from it
      if (b && !/▶/.test(b) && (seen[b] = (seen[b] || 0) + 1) > 4) { seen[b] = 0; for (let j = 0; j < 6 && (await ev('!!window.__game.dialogueOpen')); j++) await t.B(150); await t.arrow('down', 60); await t.arrow('down', 60); continue; }
      if (/▶\s*\S/.test(b)) { const k = b.slice(b.indexOf('▶') - 40), c = (lists[k] = (lists[k] || 0) + 1) - 1;   // replies: each in turn, then the last
        if (c > 7) { await t.B(150); if (c > 9) { lists[k] = 0; await idle(t, 1500); await t.arrow('down', 60); await t.arrow('down', 60); } continue; }   /* asked them all: leave; asked again (a stray A on the bed, 12 Dec): step away */ for (let j = 0; j < c; j++) await t.arrow('down', 60); await t.A(120); continue; }
      await t.A(90); continue; }
    if (/^page:cover/.test(m)) { await t.A(300); continue; }   // a chapter cover closes on A only (reader.js)
    if (/^page:/.test(m)) { await t.B(150); continue; }
    // the walk with nothing open: done, even while a walker (a foe in sight) is mid-step somewhere, which keeps the hook's idle false
    // (the catacombs' dead never all stand still; 12 Dec)
    if (m === 'walk' && !(await ev('!!window.__game.dialogueOpen'))) { if (++quiet > 15) return; await sleep(60); continue; } else quiet = 0;
    if (await ev('!!window.__game.idle')) { await sleep(120); if ((await mode()) !== 'battle' && !(await ev('!!window.__game.dialogueOpen')) && (await ev('!!window.__game.idle'))) return; }
    await sleep(60);
  }
  throw new Fail(`still busy after ${max} presses (mode ${await mode()}; last modes ${[...new Set(trail)].join(' ')}; at ${JSON.stringify(await pos(t))})`);
}
// a random fight at a pop-up spot (the stream, the grass; 11 Dec) that starts while Rowan walks: fight it out as drain() does, then walk on
// registered with onFight at the top: // (without it the arrows went to the fight, each one counted as a bump, and the walk found no way)
const spot = (map, name) => { const m = D.maps[map]; need(m, `no map ${map}`); const p = m.spots[name]; need(p, `no spot ${name} on ${map}`); return p; };
const door = (map, name) => { const d = D.maps[map].doors.find((x) => x.name === name); need(d, `no door ${name} on ${map}`); return d; };
async function walk(x, y, tries = 12) {
  for (let i = 0; i < tries; i++) { await backToThornwood('thornwood', 'a fight on a Thornwood walk (woke at home)'); const r = await walkTo(t, D, x, y); if (r.ok) return; await drain(); const p = await pos(t); if (p.x === x && p.y === y) return; if (i === tries - 1) throw new Fail(r.why); }
}
async function through(map, name, to) {
  if (!DEEP.includes(map)) await backToThornwood(map, 'a fight on the way to ' + to + ' (woke at home)');
  const d = door(map, name); for (let i = 0; i < 8; i++) { if (i && !DEEP.includes(map)) await backToThornwood(map, 'a fight on the way to ' + to + ' (woke at home)'); if (d.out && d.dir) { await walkTo(t, D, d.out.x, d.out.y); await drain(); await t.arrow(d.dir, 80); } else await walkTo(t, D, d.x, d.y); await drain(); await idle(t, 4000); if ((await pos(t)).map === to) return; }
  need((await pos(t)).map === to, `through ${map}#${name}: the hero is on ${(await pos(t)).map}, not ${to}`);
}
async function exitBy(map, name, to) {
  const e = D.maps[map].exits.find((x) => x.name === name); need(e, `no exit ${name} on ${map}`);
  for (const [x, y] of e.cells) { await walkTo(t, D, x, y); await drain(); await idle(t, 4000); if ((await pos(t)).map === to) return; }
  need(false, `by the ${name} road: the hero is on ${(await pos(t)).map}, not ${to}`);
}
const hpPart = () => ev('(() => { const p = (window.__game.party || [])[0]; return p ? p.hp / p.maxHp : 0; })()');
/** as a player would before a hard fight: stand by it, and if hurt, back to the healing place first (a few rounds at most) */
async function ready(map, name, heal, rounds = 6) {
  const p = spot(map, name);
  for (let i = 0; i < rounds; i++) {
    // the shrine heals once (a holy site, 11 Dec): a player who is hurt walks up to Tobin's cot and back down
    if (heal === 'cot') { if ((await hpPart()) < 0.8) { await climbToCot(); await backDown(map); } }
    else { await use(map, heal); await drain(); } const r = await faceTo(t, D, p.x, p.y); await drain(); if (r.ok && (await hpPart()) >= 0.8) return i; }
  return rounds;
}
const DEEP = ['crypt-f1', 'catacombs', 'crypt-f2'];
// after the Gravecaller: a loss on the climb out wakes him at home (the defeat's "brings you home"), so the climb is done
const woke = async () => { const m = (await pos(t)).map; if (m === 'rowan-house' || m === 'brindlemere') { losses.push('a fight on the climb out (woke at home)'); if (m === 'rowan-house') await through('rowan-house', 'door', 'brindlemere'); return true; } return false; };
// a fight lost on the road or in Thornwood wakes him at home (12 Dec: the press-A player loses about one wolf in four at level 1)
const HOME = ['rowan-house', 'brindlemere'];
async function backToThornwood(map, why) {
  if (HOME.includes(map) || !HOME.includes((await pos(t)).map)) return;
  losses.push(why);
  if ((await pos(t)).map === 'rowan-house') await through('rowan-house', 'door', 'brindlemere');
  await exitBy('brindlemere', 'east', 'thornwood');
  if (map === 'tobin-lodge') await through('thornwood', 'lodge', 'tobin-lodge');
}
async function use(map, name) {
  if (!DEEP.includes(map)) await backToThornwood(map, 'a fight on the way to ' + name + ' (woke at home)');
  if (DEEP.includes(map) && (await pos(t)).map !== map && !DEEP.includes((await pos(t)).map)) { losses.push('a fight on the way to ' + name); await backDown(map); }
  const p = spot(map, name);
  // a walker (a foe in sight, 11 Dec) may stand in the only way: give it a moment to move on before trying again
  for (let i = 0; i < 6; i++) { if ((await mode()) === 'battle') await drain(); const r = await faceTo(t, D, p.x, p.y); if (r.ok) break;
    if (i === 5) console.log('before drain: hale ' + JSON.stringify(await ev(`window.__game.where('hale')`)) + ' at ' + JSON.stringify(await pos(t))
      + ' mode ' + (await ev('window.__game.mode')) + ' box ' + (await ev('!!window.__game.dialogueOpen')) + ' gap ' + (await ev('[window.__game.blocked(27,17), window.__game.blocked(28,17), window.__game.blocked(27,18), window.__game.blocked(28,18)].join()')));
    await drain();
    if (i === 5) { const g = await ev(`(() => { const o = []; for (let y = 12; y < 27; y++) { let r = ''; for (let x = 0; x < 40; x++) r += window.__game.blocked(x, y) ? '#' : '.'; o.push(y + ' ' + r); } return o.join('\\n'); })()`);
      console.log('blocked:\n' + g + '\nnpcs ' + JSON.stringify(await ev('(window.__game.npcs || []).map((n) => [n.id, n.x, n.y])')));
      throw new Fail(r.why); }
    await sleep(1500);
    if (!DEEP.includes(map)) await backToThornwood(map, 'a fight on the way to ' + name + ' (woke at home)');
    if (DEEP.includes(map) && (await pos(t)).map !== map && !DEEP.includes((await pos(t)).map)) { losses.push('a fight on the way to ' + name); await backDown(map); } }
  await t.A(120); await drain();
}
/** a foe in sight (11 Dec: it walks its patch and comes at Rowan with a "!" within 3 steps of its spot): walk to its spot and let it
 *  come; its trigger fires once, so after a loss (woke at home, walked back) Rowan finds it where it stands and presses A on it */
async function meet(map, name, who, flag) {
  for (let k = 0; k < 4; k++) {
    if (!DEEP.includes(map)) await backToThornwood(map, 'a fight with ' + who + ' (woke at home)');
    else if ((await pos(t)).map !== map && !DEEP.includes((await pos(t)).map)) { losses.push('a fight with ' + who + ' (woke at home)'); await backDown(map); }
    if ((await flags()).includes(flag)) return k;
    const w = (await pos(t)).map === map ? await ev(`window.__game.where(${JSON.stringify(who)})`) : null;
    const p = w || spot(map, name);
    const r = await faceTo(t, D, p.x, p.y); await drain();
    if ((await flags()).includes(flag)) return k;
    if (r.ok && (await pos(t)).map === map) { await t.A(120); await drain(); }
    if ((await flags()).includes(flag)) return k;
    await sleep(1200);
  }
  throw new Fail(`${who} not beaten after four tries`);
}
const step = async (name, fn) => {
  n++;
  try { const note = await fn(); log.push(`ok ${n} ${name}${note ? ': ' + note : ''}  [${await hp()}]`); console.log(log[log.length - 1]); await snap(name);  }
  catch (e) { await snap('FAILED-' + name); console.log(`FAILED at step ${n}, ${name}: ${e.message}`); console.log('last words:\n  ' + said.slice(-40).join('\n  ')); await s.close(); process.exit(1); }
};

await step('the save at the Chapter 1 cover', async () => {
  await t.play();
  const text = fs.readFileSync(path.join(ROOT, 'tests/saves/P-8-end.json'), 'utf8');
  await ev(`localStorage.setItem(${JSON.stringify(D.game.save_key)}, ${JSON.stringify(text)})`);
  need(await ev('window.__game.actions.load()'), 'the hook did not load the save'); await idle(t, 4000);
  const p = await pos(t); return `${p.map} ${p.x},${p.y}`;
});
await step('the east road to Thornwood', async () => { await exitBy('brindlemere', 'east', 'thornwood'); await drain(); });
await step('Hale up the yew', async () => { await use('thornwood', 'hale'); });
await step('into the lodge', async () => { await through('thornwood', 'lodge', 'tobin-lodge'); });
await step('Brother Tobin', async () => { await use('tobin-lodge', 'tobin'); const q = await quest(); need(q && q.stage === 2, `the quest is ${JSON.stringify(q)}, not at stage 2`); });
await step('Tobin\'s topics', async () => { await use('tobin-lodge', 'tobin'); });
await step('out of the lodge', async () => { await through('tobin-lodge', 'door', 'thornwood'); });
await step('the first Risen', async () => { await meet('thornwood', 'risen-1', 'tw-risen-1', 'beaten-tw-risen-1'); need((await flags()).includes('beaten-tw-risen-1'), 'beaten-tw-risen-1 not set'); });
await step('the second Risen', async () => { await meet('thornwood', 'risen-2', 'tw-risen-2', 'beaten-tw-risen-2'); need((await flags()).includes('beaten-tw-risen-2'), 'beaten-tw-risen-2 not set'); });
await step('the third Risen', async () => { await meet('thornwood', 'risen-3', 'tw-risen-3', 'beaten-tw-risen-3'); need((await flags()).includes('beaten-tw-risen-3'), 'beaten-tw-risen-3 not set'); });
await step('the crypt key', async () => { await use('thornwood', 'key'); const q = await quest(); need(q.stage === 3, `the quest is at stage ${q.stage}, not 3`); });
await step('Hale\'s lamp', async () => { const g = spot('thornwood', 'hale-out'); await walk(g.x, g.y + 1); await drain(); need((await bag()).includes('hales-lamp'), `no lamp in the bag: ${await bag()}`); });
await step('Hale asks for his charm', async () => { await use('thornwood', 'hale-out'); const q = await qs('hales-charm'); need(q && q.stage === 1, `hales-charm is ${JSON.stringify(q)}, not stage 1`); });
await step('the heather by the wall', async () => { await use('thornwood', 'heather'); need((await bag()).includes('heather'), `no heather in the bag: ${await bag()}`); });
await step('heather on Elin\'s grave', async () => { await use('thornwood', 'mother-grave'); need((await flags()).includes('laid-heather'), 'laid-heather not set'); need(!(await bag()).includes('heather'), 'the heather is still in the bag'); });
// the tall grass by the lodge (12 Dec, the author: "They need to accumulate XP before venturing down. Spending some time in the grass is
// the right approach"; XP stays the SRD's): walk up and down the patch until the level, a rest on Tobin's cot when hurt
const level = () => ev('(() => { const p = (window.__game.party || [])[0]; return p ? p.level : 0; })()');
async function grind(want, rounds = 160) {
  const ends = [[30, 12], [33, 15], [31, 16], [32, 11]];
  for (let i = 0; i < rounds; i++) {
    if ((await level()) >= want) return i;
    if ((await hpPart()) < 0.5) { await through('thornwood', 'lodge', 'tobin-lodge'); await use('tobin-lodge', 'cot'); await through('tobin-lodge', 'door', 'thornwood'); }
    const [x, y] = ends[i % ends.length]; await walk(x, y); await drain();
  }
  throw new Fail(`still level ${await level()} after ${rounds} walks in the grass`);
}
await step('the tall grass by the lodge, to level 3', async () => { const n = await grind(3); return `${n} walks`; });
await step('a rest on Tobin\'s cot', async () => { await through('thornwood', 'lodge', 'tobin-lodge'); await use('tobin-lodge', 'cot'); need((await hpPart()) === 1, 'the cot did not heal'); await through('tobin-lodge', 'door', 'thornwood'); });
await step('the crypt door opens', async () => { const c = spot('thornwood', 'crypt-step'); await walk(c.x, c.y); await drain(); const q = await quest(); need(q.stage === 4, `the quest is at stage ${q.stage}, not 4`); });
await step('down into the Knight\'s Hall', async () => { await through('thornwood', 'crypt', 'crypt-f1'); });
await step('Hale\'s charm in the Knight\'s Hall', async () => { await use('crypt-f1', 'charm'); const q = await qs('hales-charm'); need(q && q.stage === 2, `hales-charm is ${JSON.stringify(q)}, not stage 2`); });
await step('the charm back to Hale', async () => { const before = await count('healing-draught'); await through('crypt-f1', 'stairs-up', 'thornwood'); await use('thornwood', 'hale-out');
  const q = await qs('hales-charm'); need(q && q.done, `hales-charm is ${JSON.stringify(q)}, not done`); const now = await count('healing-draught'); need(now === before + 2, `Hale gave ${now - before} draughts, not 2`); await through('thornwood', 'crypt', 'crypt-f1'); return `draughts ${before} -> ${now}`; });
await step('down into the Catacombs', async () => { await through('crypt-f1', 'stairs-down', 'catacombs'); });
await step('the Ash Shade', async () => { const k = await boss('catacombs', 'shade-n', 'beaten-cat-shade-n'); return k ? `won after ${k} losses` : undefined; });
await step('the Captain\'s tomb', async () => { await use('catacombs', 'captains-tomb'); need((await bag()).includes('captains-key'), 'no captain\'s key'); });
// the camp's three acolytes walk a patch round the stash (walk-camp, walk-stash) and come with a "!": meet them first, or one stands
// in the stash's only way (12 Dec: "no way ... to 17,31")
await step('the camp\'s acolytes', async () => { for (const k of ['1', '2', '3']) if (!(await flags()).includes('beaten-cat-aco-' + k)) await meet('catacombs', 'aco-' + k, 'cat-aco-' + k, 'beaten-cat-aco-' + k); });
await step('the stash', async () => { await use('catacombs', 'stash'); });
await step('the bone pile in the collapsed wing', async () => { await use('catacombs', 'loot-collapsed'); });
await step('the shrine', async () => { await use('catacombs', 'shrine'); });
await step('three Night Watch badges', async () => { for (const b of ['badge-1', 'badge-2', 'badge-3']) await use('catacombs', b); const q = await qs('watch-badges'); need(q && q.stage === 3, `watch-badges is ${JSON.stringify(q)}, not stage 3`); });
/** up from the Catacombs to Tobin's cot for a full rest (the healing of 11 Dec), as a player would */
async function climbToCot() {
  const m = (await pos(t)).map;
  if (m === 'catacombs') await through('catacombs', 'up', 'crypt-f1');
  if ((await pos(t)).map === 'crypt-f1') await through('crypt-f1', 'stairs-up', 'thornwood');
  await through('thornwood', 'lodge', 'tobin-lodge'); await use('tobin-lodge', 'cot'); await through('tobin-lodge', 'door', 'thornwood');
}
/** after a lost fight Rowan wakes at home: walk back down, as a player would (the dice move on with the walk) */
// a fight lost on the way back down wakes him at home again: start the walk over (four tries)
async function backDown(to) {
  let last = '';
  for (let k = 0; k < 4; k++) {
    try {
      if ((await pos(t)).map === 'rowan-house') await through('rowan-house', 'door', 'brindlemere');
      await exitBy('brindlemere', 'east', 'thornwood');
      // hurt on the way (the Thornwood road's fights, 5b): a rest on Tobin's cot before the crypt, and again from the Knight's Hall,
      // as a player who has no draughts left would
      if ((await hpPart()) < 0.8) { await through('thornwood', 'lodge', 'tobin-lodge'); await use('tobin-lodge', 'cot'); await through('tobin-lodge', 'door', 'thornwood'); }
      await through('thornwood', 'crypt', 'crypt-f1');
      if ((await hpPart()) < 0.6) { await climbToCot(); await through('thornwood', 'crypt', 'crypt-f1'); }
      await through('crypt-f1', 'stairs-down', 'catacombs');
      if (to === 'crypt-f2') { await use('catacombs', 'shrine'); await through('catacombs', 'down', 'crypt-f2'); }
      return;
    } catch (e) {
      if (!['rowan-house', 'brindlemere'].includes((await pos(t)).map)) throw e;
      losses.push(`a fight on the way back down to ${to} (woke at home)`); last = `${e.message} (at ${JSON.stringify(await pos(t))}, mode ${await mode()})`;
    }
  }
  throw new Fail(`back down to ${to}: woke at home four times; the last try: ${last}`);
}
async function boss(map, name, flag, heal) {
  for (let k = 0; k < 4; k++) {
    if (heal) await ready(map, name, heal);
    // a fight on the way to it (a foe in sight, the bones) can be lost too: he wakes at home, and the walk to the spot fails there
    try { await use(map, name); await drain(); } catch (e) { if (!HOME.includes((await pos(t)).map)) throw e; }
    if ((await flags()).includes(flag)) return k;
    losses.push(name); need((await pos(t)).map !== map, `${name}: not won, and Rowan is still on ${map}`); await backDown(map);
  }
  throw new Fail(`${name}: lost four times`);
}
await step('the Gate Warden', async () => { const k = await boss('catacombs', 'warden', 'beaten-cat-warden', 'cot'); return `won after ${k} losses`; });
await step('the shrine again', async () => { await use('catacombs', 'shrine'); });
await step('through the iron gate, down to the Bell Chamber', async () => { if ((await pos(t)).map !== 'catacombs') await backDown('catacombs'); await through('catacombs', 'down', 'crypt-f2'); await drain(); });
await step('a save before the Gravecaller', async () => { need(await ev('window.__game.actions.save()'), 'the hook did not save');
  fs.writeFileSync(path.join(ROOT, 'tests', 'saves-1', 'C1-boss.json'), await ev(`localStorage.getItem(${JSON.stringify(D.game.save_key)})`)); });
await step('the Gravecaller', async () => { const k = await boss('crypt-f2', 'gravecaller', 'dead-laid'); const f = await flags(); need(f.includes('tobin-at-bell'), 'tobin-at-bell not set'); return `won after ${k} losses`; });
await step('what he carried', async () => { const b = await bag(); need(b.includes('ash-ring-token') && b.includes('red-rag'), `bag: ${b}`); });
await step('up to the Catacombs', async () => { await through('crypt-f2', 'stairs-up', 'catacombs'); });
await step('up to the Knight\'s Hall', async () => { if (await woke()) return 'woke at home'; try { await through('catacombs', 'up', 'crypt-f1'); } catch (e) { if (await woke()) return 'woke at home'; throw e; } });
await step('out to the graveyard', async () => { if (await woke()) return 'woke at home'; try { await through('crypt-f1', 'stairs-up', 'thornwood'); } catch (e) { if (await woke()) return 'woke at home'; throw e; } });
await step('the road home', async () => { if ((await pos(t)).map === 'brindlemere') return 'already home'; if (await woke()) return 'woke at home'; await exitBy('thornwood', 'road-west', 'brindlemere'); });
await step('to Maren\'s cottage', async () => { await through('brindlemere', 'maren', 'maren-cottage'); });
await step('Maren', async () => {
  const places = (D.packs.P.places || []).filter((x) => x.who === 'elder-maren');
  const at = places.map((x) => x.at).find((a) => a.startsWith('maren-cottage#')); need(at, 'no place for Maren in her cottage');
  await use('maren-cottage', at.split('#')[1]); const q = await quest(); need(q && q.done, `the quest is ${JSON.stringify(q)}, not done`);
  need((await flags()).includes('chapter-1-done'), 'chapter-1-done not set');
});
await step('the badges to Orwyn', async () => { await through('maren-cottage', 'door', 'brindlemere');
  const at = (D.packs.P.places || []).filter((x) => x.who === 'orwyn').map((x) => x.at).find((a) => a && a.startsWith('brindlemere#')); need(at, 'no place for Orwyn in Brindlemere');
  await use('brindlemere', at.split('#')[1]); const q = await qs('watch-badges'); need(q && q.done, `watch-badges is ${JSON.stringify(q)}, not done`); await through('brindlemere', 'maren', 'maren-cottage'); });
await step('the north road\'s end', async () => {
  // the world map: Highmarrow is north of Thornwood, so Chapter 2 starts at Thornwood's north road (author, 5 Dec)
  await through('maren-cottage', 'door', 'brindlemere'); await exitBy('brindlemere', 'east', 'thornwood'); await drain();
  const e = D.maps.thornwood.exits.find((x) => x.name === 'road-north'), [x, y] = e.cells[0];
  const g = (D.packs['1'].gates || []).find((q) => q.exit === 'road-north' && q.until === 'chapter-2'); need(g, 'no road-north gate until chapter-2');
  const before = said.length; await walkTo(t, D, x, y); await drain();
  need(said.slice(before).some((l) => l.includes('Highmarrow, past the old trees: Chapter 2')), `walking into the north road did not say its end (said: ${JSON.stringify(said.slice(before))})`);
});
console.log(`PASSED: ${n} steps; fights lost on the way: ${losses.length ? losses.join(', ') : 'none'}`); console.log('words seen (last 12):\n  ' + said.slice(-12).join('\n  '));
fs.writeFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'c1play-words.txt'), said.join('\n'));
await s.close();
