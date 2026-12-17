// Review 68 (engine audit B5, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): a gate's script gets the same
// after-work as every other script the walk runs (walk.runScript: run, then afterScript): the HUD shows what it gave, places and
// light are worked out again, and a script that leaves the screen black fades back in. Before, gate, lock, exit, block and door
// scripts ran with engine.runner.run alone (latent: no gate today gives or fades). The real game (_game.mjs): a gate on
// Brindlemere's north exit that gives 7 gold and fades out; Rowan walks into it.
import { openReal } from './_game.mjs';
const g = await openReal();
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const cell = await g.ev(`const e = __main.engine; const m = e.map.current();
  const c = m.exits.north.cells.find((c) => !e.map.solid(c.x, c.y + 1)) || m.exits.north.cells[0];
  e.content.pack.gates = e.content.pack.gates.filter((x) => !(x.map === 'brindlemere' && x.exit === 'north'));
  e.content.pack.gates.unshift({ map: 'brindlemere', exit: 'north', until: 'r68-never', do: [{ give: [], gold: 7 }, { fade: 'out' }] });
  return JSON.stringify({ map: m.id, x: c.x, y: c.y + 1 });`);
const at = JSON.parse(cell);
must(at.map === 'brindlemere', 'the new game starts in Brindlemere (' + at.map + ')');
await g.ev(`__main.engine.walk.enter({map: 'brindlemere', x: ${at.x}, y: ${at.y}, facing: 'up'}, null); return 1;`);
await g.wait(2000);
for (let i = 0; i < 6 && (await g.ev('return !!window.__game.dialogueOpen;')); i++) { await g.press('Space'); await g.wait(500); }
const before = JSON.parse(await g.ev(`const e = __main.engine; window.__r68 = 0; const r = e.hud.refresh.bind(e.hud);
  e.hud.refresh = async (...a) => { window.__r68++; return r(...a); }; return JSON.stringify({ gold: e.state.gold || 0 });`));
await g.press('ArrowUp');
for (let i = 0; i < 30; i++) {
  await g.wait(400);
  if (await g.ev('return !!window.__game.dialogueOpen;')) { await g.press('Space'); continue; }
  if (!(await g.ev('return __main.engine.walk.busy() || __main.engine.runner.running();'))) break;
}
await g.wait(800);
const s = JSON.parse(await g.ev(`const e = __main.engine; return JSON.stringify({ gold: e.state.gold || 0, black: e.fx.isBlack(),
  hud: window.__r68, map: e.map.current().id, top: e.input.top().name });`));
must(s.gold === before.gold + 7, 'the gate gave 7 gold (' + before.gold + ' -> ' + s.gold + ')');
must(s.hud > 0, 'the HUD was refreshed after the gate script (' + s.hud + ' times)');
must(!s.black, 'the screen faded back in after the gate script left it black');
must(s.map === 'brindlemere' && s.top === 'walk', 'he is still in Brindlemere, walking (' + s.map + ', ' + s.top + ')');
must(g.errors.length === 0, 'no page errors: ' + g.errors.join(' | '));
await g.close();
console.log(ok ? 'PASS r68-gate-after-work' : 'FAIL r68-gate-after-work');
process.exit(ok ? 0 : 1);
