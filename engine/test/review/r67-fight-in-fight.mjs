// Review 67 (engine audit B4, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): a fight inside a fight's win
// (or lose) branch plays, then the rest of the script. main.js's battle handler ran the branch through one inner runner
// (`if (!inner) inner = createRunner(...); await inner.run(branch)`), and a runner queues a run while it is running: a second fight in
// that branch queued its own branch behind the one waiting for it, and the script never ended (latent: no content does it yet; a
// two-phase boss would). Now the branch runs in place (runner.inPlace).
// The real game (_game.mjs): the script {battle: giant-rat, win: [{battle: giant-rat, win: [set-flag r67-both]}]}; each fight won with
// the hook's winBattle after its intro; the flag is set and the runner idle.
import { openReal } from './_game.mjs';
const g = await openReal();
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
await g.ev(`window.__r67 = 'running'; __main.engine.runner.run([{battle: 'giant-rat', win: [{battle: 'giant-rat', win: [{'set-flag': 'r67-both'}]}]}])
  .then(() => { window.__r67 = 'done'; }, (e) => { window.__r67 = 'threw: ' + e.message; }); return 1;`);
let fights = 0;
for (let i = 0; i < 120 && fights < 2; i++) {
  await g.wait(300);
  const up = await g.ev('const b = window.__game.battle; return !!(b && b.active && b.arena && b.arena.steps > 0);');
  if (await g.ev('return !!window.__game.dialogueOpen;')) { await g.press('Space'); continue; }   // the first fight's (i) help
  if (up) { await g.wait(300); if (await g.ev('return __game.actions.winBattle();')) fights++; }
}
for (let i = 0; i < 40 && (await g.ev('return window.__r67;')) === 'running'; i++) {
  if (await g.ev('return !!window.__game.dialogueOpen || /^page:/.test(window.__game.mode || "");')) await g.press('Space');
  await g.wait(400);
}
must(fights === 2, 'both fights open and are won (' + fights + ')');
must((await g.ev('return window.__r67;')) === 'done', 'the script ends (' + (await g.ev('return window.__r67;')) + ')');
must(await g.ev(`return __main.engine.state.flags.includes('r67-both');`), "the second fight's win branch ran (flag r67-both)");
must(!(await g.ev('return __main.engine.runner.running();')), 'the runner is idle after it');
must(g.errors.length === 0, 'no page errors: ' + g.errors.join(' | '));
await g.close();
console.log(ok ? 'PASS r67-fight-in-fight' : 'FAIL r67-fight-in-fight');
process.exit(ok ? 0 : 1);
