/** A clock the screen ticks — no timers, all driven by tick(). */

/**
 * @param {() => number} [now] — time source, default performance.now()
 * @returns {{ now(): number, after(ms: number): Promise<void>, tick(): void }}
 */
export function makeClock(now = () => performance.now()) {
  const waits = []; // [{deadline, resolve}]

  return {
    now() {
      return now();
    },

    after(ms) {
      return new Promise((resolve) => {
        waits.push({ deadline: now() + ms, resolve });
      });
    },

    // every frame: nothing made when nothing is due; the waits not due are kept in place, in order (engine audit F10, 14 Dec)
    tick() {
      if (!waits.length) return;
      const t = now();
      let ready = null, k = 0;
      for (let i = 0; i < waits.length; i++) {
        const w = waits[i];
        if (w.deadline <= t) (ready || (ready = [])).push(w);
        else waits[k++] = w;
      }
      if (!ready) return;
      waits.length = k;
      if (ready.length > 1) ready.sort((a, b) => a.deadline - b.deadline);
      for (const w of ready) w.resolve();
    },
  };
}
