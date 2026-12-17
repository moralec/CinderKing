// Time to enter Thornwood from a new game at 100 ms latency, three times, with the loader batches and files (engine audit F7, 14 Dec).
// node tools/perf/enter-time.mjs [old engine dir]
import { openGame, newGame } from '/home/moralec/Work/CinderKing/tools/perf/lib.mjs';
const dir = process.argv[2];
const out = [];
for (let k = 0; k < 3; k++) {
  const g = await openGame({ latency: 100, ...(dir ? { dir } : {}) });
  try {
    await g.waitFor('window.__game && window.__game.mode === "title" && window.__game.idle', 120000);
    await newGame(g);
    const ms = await g.ev(`const e = __main.engine, L = e.screen.scene.load; let n = 0; const st = L.start.bind(L); L.start = () => { n++; return st(); }; e.walk.encounters(false); const t = performance.now(); const r0 = performance.getEntriesByType('resource').length;
      await e.walk.enter('thornwood#lych-gate', 'brindlemere'); const tl = performance.getEntriesByType('resource').slice(r0).map((x) => [x.name.split('/').slice(-2).join('/'), Math.round(x.startTime - t), Math.round(x.duration)]); return Math.round(performance.now() - t) + ' batches ' + n + ' ' + JSON.stringify(tl);`);
    out.push(ms);
  } finally { await g.close(); }
}
console.log((dir ? 'old' : 'new') + ' enter Thornwood at 100 ms latency, ms: ' + out.join(', '));
