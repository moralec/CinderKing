// Review 79 (engine audit C9, 13 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the fight's shows take their real time.
// systems/arena.js drew one step of the intro bars, the win's blink, fade and the rewards' rise, then waited 1/30 s (1/15 for the
// blink) on the clock; each wait resolves at the next frame after its deadline, so each step took two frames at 60 fps (1.5x long
// with the drawing) and two at 30 (2x). Now core/tween.js tween(clock, seconds, fn) calls fn(t) once a frame with t from the clock's
// own time, the last call at t = 1; the arena draws every show through it.
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const { makeClock } = await imp('core/clock.js');
const has = fs.existsSync(path.join(ROOT, 'engine/core/tween.js'));
must(has, 'core/tween.js exists');
// a game at fps frames a second: the clock ticks at each frame's time, and the promise jobs run between frames
async function play(fps, sec, run) {
  let t = 0; const clock = makeClock(() => t), calls = [];
  let over = false; const p = run(clock, sec, (k) => calls.push({ k, at: t })).then(() => { over = true; });
  for (let f = 0; f < 600 && !over; f++) { t += 1000 / fps; clock.tick(); for (let j = 0; j < 20; j++) await null; }
  await p;
  return { took: calls.length ? calls[calls.length - 1].at - calls[0].at : 0, calls, end: t };
}
if (has) {
  const { tween } = await imp('core/tween.js');
  for (const fps of [30, 60]) for (const sec of [0.5, 1.2]) {
    const r = await play(fps, sec, tween);
    const frame = 1000 / fps, want = sec * 1000;
    must(Math.abs(r.took - want) <= frame + 0.01, fps + ' fps, ' + sec + ' s: the show takes ' + Math.round(r.took) + ' ms (within a frame of ' + want + ')');
    must(r.calls[r.calls.length - 1].k === 1, fps + ' fps: the last call is at t = 1');
    must(r.calls.every((c, i) => i === 0 || c.k >= r.calls[i - 1].k), fps + ' fps: t never goes back');
    must(Math.abs(r.calls.length - (sec * fps + 1)) <= 2, fps + ' fps, ' + sec + ' s: one call a frame (' + r.calls.length + ' calls)');
  }
  const z = await play(60, 0, tween);
  must(z.calls.length === 1 && z.calls[0].k === 1, 'a show of 0 s: one call, at t = 1');
}
// the arena draws its shows through it: no fixed per-step waits are left
const src = fs.readFileSync(path.join(ROOT, 'engine/systems/arena.js'), 'utf8');
must(!/await wait\(1 \/ (30|15)\)/.test(src), 'systems/arena.js waits no fixed 1/30 or 1/15 s per step of a show (' + (src.match(/await wait\(1 \/ (30|15)\)/g) || []).length + ' left)');
must(/tween\(/.test(src), 'systems/arena.js draws its shows with tween');
console.log(ok ? 'PASS r79-fight-shows-real-time' : 'FAIL r79-fight-shows-real-time');
process.exit(ok ? 0 : 1);
