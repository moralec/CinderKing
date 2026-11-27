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

    tick() {
      const ready = waits.filter((w) => w.deadline <= now());
      ready.sort((a, b) => a.deadline - b.deadline);
      waits.splice(0, waits.length, ...waits.filter((w) => !ready.includes(w)));
      for (const w of ready) w.resolve();
    },
  };
}
