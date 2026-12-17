// core/tween.js — a show drawn over real time (engine audit C9, 13 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"). Pure:
// it reads only the clock it is given (core/clock.js: now(), after(ms), ticked once a frame by the screen).

/**
 * Calls fn(t) once a frame, t the share of `seconds` passed on the clock since the first call (0 at the first, never back), the
 * last call at t = 1; resolves after it. A show of 0 s (or less) is one call at t = 1. The show takes its time at any frame rate,
 * where a fixed wait after each step took a frame more than asked each step (1.5x long at 60 fps, 2x at 30).
 * @param {{now(): number, after(ms: number): Promise<void>}} clock
 * @param {number} seconds
 * @param {(t: number) => void} fn
 */
export async function tween(clock, seconds, fn) {
  if (!Number.isFinite(seconds)) throw new Error('bad tween length: ' + JSON.stringify(seconds));
  const ms = seconds * 1000;
  if (ms <= 0) { fn(1); return; }
  const t0 = clock.now();
  for (;;) {
    const t = Math.min(1, (clock.now() - t0) / ms);
    fn(t);
    if (t >= 1) return;
    await clock.after(1);   // the next frame
  }
}
