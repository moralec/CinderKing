// step 996 (core/arena-stats.js new, systems/arena.js, core/content.js, test/data-check.mjs: addendum G, the arena's numbers from the
// D&D stats): node plans/v2-arena-stats/tests/step-996.mjs   (in the build folder; exit 0 = pass)
// The author, 9 Dec: "make the parameters (long reach for example) something that we can deduce directly from the stats in D&D".
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import { pathToFileURL } from 'node:url'; import { execFileSync } from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-996: ${msg}`); } };
const J = JSON.stringify;
const GAME = process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking';
let tmp = null;
try {
  const f = path.resolve('core/arena-stats.js');
  if (!fs.existsSync(f)) throw new Error('core/arena-stats.js is missing');
  const G = await import(pathToFileURL(f).href);
  // 1. the knobs and the formulas (addendum G's table)
  must(G.KNOBS && G.KNOBS.px_ft === 6.8 && G.KNOBS.speed_px === 3 && G.KNOBS.tell === 0.6 && G.KNOBS.roll_wait === 0.8, `KNOBS defaults (got ${J(G.KNOBS)})`);
  must(G.mod(14) === 2 && G.mod(9) === -1 && G.mod(10) === 0, 'mod() is the SRD modifier');
  const wolf = { id: 'wolf', speed: { walk: 40 }, abilities: { dex: 15, wis: 12 }, cr: 0.25, attacks: [{ name: 'Bite' }] };
  const wm = G.foeMoves(wolf);
  must(J(wm) === J({ speed: 120, reach: 34, tell: 0.488, recover: 0.6, enter: 0.6, bold: 4.5, chase: true, overreach: 12 }), `the wolf from its stats (got ${J(wm)})`);
  const ogre = { id: 'x', speed: { walk: 40 }, abilities: { dex: 8, wis: 7 }, cr: 2, attacks: [{ reach: 10 }, {}] };
  const om = G.foeMoves(ogre);
  must(om.reach === 68 && om.tell === 0.55 && om.bold === 3, `a 10-ft attack: reach 68; DEX 8, CR 2: tell 0.55; WIS 7: bold 3 (got ${J(om)})`);
  must(G.foeMoves({ speed: { walk: 0, fly: 50 }, abilities: { dex: 30, wis: 1 }, cr: 20 }).tell === 0.3, 'tell never under tell_min (0.3)');
  must(G.foeMoves({ speed: { walk: 0 }, abilities: { dex: 10, wis: 1 } }).chase === false && G.foeMoves({ speed: {}, abilities: { dex: 10, wis: 1 } }).bold === 2, 'no speed: no chase; bold never under 2');
  let threw = false; try { G.foeMoves({ speed: { walk: 30 }, abilities: { dex: 10, wis: 10 }, attacks: [{ reach: 3 }] }); } catch (x) { threw = true; }
  must(threw, 'an attack reach under 5 ft throws');
  const items = { sword: { kind: 'weapon', properties: ['finesse'] }, glaive: { kind: 'weapon', properties: ['heavy', 'reach'] },
    chain: { category: 'heavy', ac: { base: 16, dex_bonus: false } }, hide: { category: 'medium', ac: { base: 12, dex_bonus: true, max_dex: 2 } },
    leather: { category: 'light', ac: { base: 11, dex_bonus: true } } };
  const rowan = (worn) => ({ stats: { dex: 14 }, worn });
  must(J(G.heroMoves(rowan({}), items, 30)) === J({ speed: 90, reach: 34, dodge: { px: 41, time: 0.3, wait: 0.6 } }), `Rowan as tuned (got ${J(G.heroMoves(rowan({}), items, 30))})`);
  must(G.heroMoves(rowan({ weapon: 'glaive' }), items, 30).reach === 68 && G.heroMoves(rowan({ weapon: 'sword' }), items, 30).reach === 34, 'a reach weapon: 68 px');
  const hv = G.heroMoves(rowan({ armor: 'chain' }), items, 30).dodge;
  must(hv.px === 34 && hv.wait === 0.8, `heavy armour: no DEX in the roll (got ${J(hv)})`);
  must(G.heroMoves({ stats: { dex: 18 }, worn: { armor: 'hide' } }, items, 30).dodge.wait === 0.6 && G.heroMoves({ stats: { dex: 18 }, worn: { armor: 'leather' } }, items, 30).dodge.wait === 0.4, 'medium armour caps DEX at +2; light does not');
  const K = G.knobs({ px_ft: 10, note: 'x' });
  must(K.px_ft === 10 && K.speed_px === 3 && G.foeMoves(wolf, K).reach === 50, `knobs(): the game's own over the defaults (got ${J(K)})`);
  for (const bad of [{ nope: 1 }, { tell: -1 }, { tell: '1' }, [1]]) { threw = false; try { G.knobs(bad); } catch (x) { threw = true; } must(threw, `knobs(${J(bad)}) throws`); }
  // 2. arenaInput: derived when the data leaves a number out, the written one wins; the hero from his state
  const { arenaInput } = await import(pathToFileURL(path.resolve('systems/arena.js')).href);
  const content = { battle: { arena: { round: 1.3, room: { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] }, hero: { swing: 0.25, feet: 30 } }, moves: { wolf: { tell: 0.9 } } },
    backdrops: { arenas: { default: { picture: 'p.png' } } }, items, game: { start: { hero: { speed: 30 } } } };
  const spec = { foeId: 'wolf', foe: { ...wolf, hp: 11, ac: 13, attacks: [{ name: 'Bite', bonus: 4, damage: '2d4+2' }] }, hero: { hp: 20, maxHp: 20, ac: 14, attack: 5, damage: '1d8+3' }, dice: {} };
  let r = arenaInput(content, spec, rowan({ weapon: 'glaive' }));
  must(r.input.foe.moves.speed === 120 && r.input.foe.moves.tell === 0.9 && r.input.foe.moves.overreach === 12 && r.input.foe.moves.chase === true,
    `the foe: from its stats, moves.wolf.tell over it (got ${J(r.input.foe.moves)})`);
  must(r.input.hero.moves.speed === 90 && r.input.hero.moves.reach === 68 && J(r.input.dodge) === J({ px: 41, time: 0.3, wait: 0.6 }), `the hero from his state: speed, reach (glaive), the roll (got ${J(r.input.hero.moves)}, ${J(r.input.dodge)})`);
  content.battle.arena.hero.reach = 30; content.battle.arena.dodge = { px: 20, time: 0.2 };
  r = arenaInput(content, spec, rowan({}));
  must(r.input.hero.moves.reach === 30 && J(r.input.dodge) === J({ px: 20, time: 0.2 }), `arena.hero.reach and arena.dodge written win (got ${r.input.hero.moves.reach}, ${J(r.input.dodge)})`);
  // 3. the data check: CinderKing with every arena number taken out loads and passes data-check; a bad knob is a ContentError
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ck996-'));
  for (const e of fs.readdirSync(GAME)) if (e !== 'data') fs.symlinkSync(path.join(GAME, e), path.join(tmp, e));
  fs.cpSync(path.join(GAME, 'data'), path.join(tmp, 'data'), { recursive: true });
  const bp = path.join(tmp, 'data/battle.json'), B = JSON.parse(fs.readFileSync(bp, 'utf8'));
  for (const k of ['speed', 'reach']) delete B.arena.hero[k];
  delete B.arena.dodge;
  for (const [id, m] of Object.entries(B.moves)) { if (id === 'note') continue; for (const k of ['speed', 'reach', 'enter', 'tell', 'recover', 'bold', 'round', 'chase', 'overreach']) delete m[k]; }
  fs.writeFileSync(bp, J(B));
  const lp = path.join(tmp, 'data/layouts.json'), L = JSON.parse(fs.readFileSync(lp, 'utf8')); L.arena.sounds.dodge = L.arena.sounds.swing; fs.writeFileSync(lp, J(L));
  let out = ''; try { out = execFileSync('node', ['test/data-check.mjs', '--content', tmp], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (x) { out = String(x.stdout) + String(x.stderr); }
  must(/data-check: all good/.test(out), `CinderKing with no arena numbers (and the dodge sound) passes data-check (got ${out.split('\n').filter((l) => /FAIL/.test(l)).slice(0, 3).join(' | ') || out.slice(-300)})`);
  const { loadContent } = await import(pathToFileURL(path.resolve('core/content.js')).href);
  const rd = async (p) => JSON.parse(fs.readFileSync(path.join(tmp, p), 'utf8'));
  B.arena.from_stats = { nope: 3 }; fs.writeFileSync(bp, J(B));
  let err = null; try { await loadContent(rd); } catch (x) { err = x; }
  must(err && err.name === 'ContentError' && /arena\.from_stats/.test(err.message), `an unknown knob: a ContentError naming arena.from_stats (got ${err ? err.name + ': ' + err.message : 'no error'})`);
  B.arena.from_stats = { px_ft: 7 }; fs.writeFileSync(bp, J(B));
  err = null; try { await loadContent(rd); } catch (x) { err = x; }
  must(!err, `arena.from_stats {px_ft: 7} loads (got ${err && err.message})`);
} catch (e) { failed++; console.log('FAIL step-996: ' + (e && e.stack || e)); }
finally { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); }
if (failed) process.exit(1);
console.log('PASS step-996');
