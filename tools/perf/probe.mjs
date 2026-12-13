#!/usr/bin/env node
// tools/perf/probe.mjs: the engine audit's measurements in the real game (docs/AUDIT-LOOP.md, round 0.1 (b)). Prints a table and
// writes JSON, so round 0.2 records a baseline and the speed rounds (D6, F1-F11) compare with it.
//
//   node tools/perf/probe.mjs [--out file.json] [--only startup,walk,talk,alloc,ship] [--frames 300]
//
//   startup  (i)   the requests before the title, in order, and the time from navigation to the title with 100 ms added to every
//                  request (CDP Network.emulateNetworkConditions), on the dev page (engine modules) and on the shipped build (one bundle)
//   walk     (ii)  the time of one frame's update (Phaser's step from prestep to poststep: the engine's onFrame and the scenes'
//                  updates) and of the whole step (update and render), averaged over N frames while Rowan walks, in Brindlemere and
//                  in the Catacombs; also the worst frame
//   talk     (iii) in the Catacombs: a talk said and closed with A, then walk.refresh() (what afterScript does after every talk, look
//                  and chest): the refresh's own time and the longest frame of the 30 after it
//   alloc    (iv)  JS heap growth per frame while walking (Chromium's precise memory info: the sum of the rises between frames, so
//                  a collection does not count as negative), and Graphics commands per frame (every Graphics object's command list)
//   ship     (v)   engine/build.mjs into a temp folder: the shipped folder's file count and size, and its largest files
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { D, H, ROOT, ENGINE, CONTENT, openGame, newGame, goTo, backToWalk } from './lib.mjs';

const argv = process.argv.slice(2);
const opt = (k, d = null) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const only = opt('--only') ? opt('--only').split(',') : ['startup', 'walk', 'talk', 'alloc', 'ship'];
const FRAMES = +opt('--frames', 300);
const out = { at: new Date().toISOString(), commit: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim(), frames: FRAMES };
const ms = (x) => Math.round(x * 100) / 100;

// the frame timer: Phaser's step events, kept in the page as window.__probe
const TIMER = `const G = window.__main.engine.screen.scene.game; const P = window.__probe = { on: false, upd: [], step: [], heap: [], gfx: [] }; let t0 = 0, tu = 0;
  const mem = () => (performance.memory ? performance.memory.usedJSHeapSize : 0);
  G.events.on('prestep', () => { if (P.on) t0 = performance.now(); });
  G.events.on('poststep', () => { if (P.on) tu = performance.now(); });
  G.events.on('postrender', () => { if (!P.on) return; const now = performance.now(); P.upd.push(tu - t0); P.step.push(now - t0); P.heap.push(mem());
    if (P.countGfx) { let n = 0; const walk = (o) => { if (o.list && o.type !== 'Graphics') o.list.forEach(walk); else if (o.type === 'Graphics' && o.visible) n += o.commandBuffer.length; };
      for (const s of G.scene.getScenes(true)) s.children.list.forEach(walk); P.gfx.push(n); } });
  return 1;`;
const summary = (P) => {
  const avg = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  const rises = P.heap.slice(1).map((h, i) => h - P.heap[i]).filter((d) => d > 0);
  return { frames: P.upd.length, updateMs: ms(avg(P.upd)), stepMs: ms(avg(P.step)), worstStepMs: ms(Math.max(...P.step)),
    heapRiseKbPerFrame: P.heap.length > 1 ? ms(rises.reduce((s, x) => s + x, 0) / (P.heap.length - 1) / 1024) : null,
    gfxCommandsPerFrame: P.gfx.length ? Math.round(avg(P.gfx)) : null };
};
/** hold arrows (right, then left, then down, then up...) while N frames are measured */
async function measureWalking(g, n, countGfx = false) {
  await g.ev(`Object.assign(window.__probe, { on: false, upd: [], step: [], heap: [], gfx: [], countGfx: ${countGfx} }); return 1;`);
  await g.ev(`window.__probe.on = true; return 1;`);
  const dirs = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']; let restarts = 0;
  for (let i = 0; (await g.ev('return window.__probe.upd.length;')) < n; i++) {
    const k = dirs[i % 4]; await D.keyDown(g.page, k); await D.wait(700); await D.keyUp(g.page, k); await D.wait(60);
    // a foe in sight came, or a thought opened: what was measured is thrown away and the count starts again on the walk
    if (await D.tryEval(g.page, '!!window.__game.dialogueOpen || window.__game.mode !== "walk"', false)) {
      await g.ev('window.__probe.on = false; return 1;'); await backToWalk(g); await D.wait(500);
      await g.ev('Object.assign(window.__probe, { upd: [], step: [], heap: [], gfx: [], on: true }); return 1;'); restarts++; }
  }
  await g.ev(`window.__probe.on = false; return 1;`);
  const P = await g.ev('const P = window.__probe; return { upd: P.upd.slice(0, ' + n + '), step: P.step.slice(0, ' + n + '), heap: P.heap.slice(0, ' + n + '), gfx: P.gfx.slice(0, ' + n + ') };');
  return { ...summary(P), restarts };
}

async function startup(label, opts) {
  const g = await openGame({ latency: 100, ...opts });
  try {
    const ok = await g.waitFor('window.__game && window.__game.mode === "title" && window.__game.idle', 120000);
    const t = Date.now() - g.t0;
    if (!ok) throw new Error(label + ': no title in 120 s: ' + g.errors.join('; '));
    const reqs = g.page.requests.filter((u) => u.startsWith('http')).map((u) => new URL(u).pathname);
    return { msToTitle: t, requests: reqs.length, order: reqs };
  } finally { await g.close(); }
}

if (only.includes('startup')) {
  out.startup = { dev: await startup('dev', {}) };
  const ship = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-ship-'));
  execFileSync('node', [path.join(ENGINE, 'build.mjs'), '--content', CONTENT, '--out', ship], { stdio: 'ignore' });
  out.startup.ship = await startup('ship', { dir: ship, content: null, page: 'index.html?test' });
  fs.rmSync(ship, { recursive: true, force: true });
}

if (only.some((k) => ['walk', 'talk', 'alloc'].includes(k))) {
  const g = await openGame({ args: ['--enable-precise-memory-info'] });
  try {
    await g.waitFor('window.__game && window.__game.mode === "title"', 30000);
    await g.ev(TIMER);
    await newGame(g);
    await g.ev(`__main.engine.walk.encounters(false); return 1;`);
    await goTo(g, 'brindlemere#well');
    if (only.includes('walk') || only.includes('alloc')) out.brindlemere = await measureWalking(g, FRAMES, only.includes('alloc'));
    await g.ev(`__main.engine.state.flags.push('left-for-thornwood'); __game.actions.setQuest('the-restless-crypt', 4); return 1;`);
    await goTo(g, 'catacombs#camp', 2500);
    if (only.includes('walk') || only.includes('alloc')) out.catacombs = await measureWalking(g, FRAMES, only.includes('alloc'));
    if (only.includes('talk')) {
      const runs = [];
      for (let r = 0; r < 5; r++) {
        await backToWalk(g);
        await g.ev(`__main.engine.talk.say(['A cold draught from the dark.'], null, null).catch((e) => console.error(e)); return 1;`);
        await D.wait(600); await g.press('Space');
        await g.waitFor('!window.__game.dialogueOpen', 5000);
        await g.ev(`Object.assign(window.__probe, { upd: [], step: [], heap: [], gfx: [], countGfx: false, on: true }); return 1;`);
        // the refresh as a whole also waits for a walker's step (people.apply), so its time is two-humped; the darkness's rebuild
        // (fx.overlay, what F1 keeps) is timed on its own inside it
        const [refresh, overlay] = await g.ev(`const fx = __main.engine.fx, o = fx.overlay; let spent = 0;
          fx.overlay = function (...a) { const t = performance.now(); try { return o.apply(this, a); } finally { spent += performance.now() - t; } };
          const t = performance.now(); try { await __main.engine.walk.refresh(); } finally { fx.overlay = o; } return [performance.now() - t, spent];`);
        await g.waitFor('window.__probe.step.length >= 30', 10000);
        const steps = await g.ev(`window.__probe.on = false; return window.__probe.step.slice(0, 30);`);
        runs.push({ refreshMs: ms(refresh), overlayMs: ms(overlay), worstStepMs: ms(Math.max(...steps)) });
        await D.wait(300);
      }
      const med = (k) => ms(runs.map((x) => x[k]).sort((a, b) => a - b)[2]);
      out.talkInCatacombs = { refreshMsMedian: med('refreshMs'), overlayMsMedian: med('overlayMs'), worstStepMsMedian: med('worstStepMs'), runs };
    }
    out.pageErrors = [...new Set(g.errors)];
  } finally { await g.close(); }
}

if (only.includes('ship')) {
  const ship = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-ship-'));
  execFileSync('node', [path.join(ENGINE, 'build.mjs'), '--content', CONTENT, '--out', ship], { stdio: 'ignore' });
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else files.push({ f: path.relative(ship, f), b: fs.statSync(f).size }); } };
  walk(ship);
  const total = files.reduce((s, x) => s + x.b, 0);
  out.ship = { files: files.length, mb: ms(total / 1048576), bundleKb: ms((files.find((x) => x.f === 'dist/game.js') || { b: 0 }).b / 1024),
    largest: files.sort((a, b) => b.b - a.b).slice(0, 10).map((x) => `${x.f} ${ms(x.b / 1024)} KB`), list: files.map((x) => x.f).sort() };
  fs.rmSync(ship, { recursive: true, force: true });
}

// ---- the table ----
const row = (k, v) => console.log(`  ${k.padEnd(44)} ${v}`);
console.log(`probe ${out.at} at ${out.commit}`);
if (out.startup) for (const k of ['dev', 'ship']) row(`(i) ${k}: requests before the title / ms to title`, `${out.startup[k].requests} / ${out.startup[k].msToTitle}`);
for (const k of ['brindlemere', 'catacombs']) if (out[k]) {
  const s = out[k];
  row(`(ii) ${k}: update / step / worst step ms`, `${s.updateMs} / ${s.stepMs} / ${s.worstStepMs}  (${s.frames} frames)`);
  if (s.gfxCommandsPerFrame != null) row(`(iv) ${k}: heap rise KB/frame, gfx commands`, `${s.heapRiseKbPerFrame} / ${s.gfxCommandsPerFrame}`);
}
if (out.talkInCatacombs) row('(iii) talk closed, Catacombs: refresh / overlay / worst', `${out.talkInCatacombs.refreshMsMedian} / ${out.talkInCatacombs.overlayMsMedian} / ${out.talkInCatacombs.worstStepMsMedian} ms (median of 5)`);
if (out.ship) row('(v) ship: files / MB / bundle KB', `${out.ship.files} / ${out.ship.mb} / ${out.ship.bundleKb}`);
if (out.pageErrors && out.pageErrors.length) console.log('page errors: ' + out.pageErrors.join(' | '));
const file = opt('--out');
if (file) { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, JSON.stringify(out, null, 1)); console.log('wrote ' + file); }
