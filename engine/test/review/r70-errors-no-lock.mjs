// Review 70 (engine audit B7, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): an error does not vanish or
// lock the game. (a) input.js handed the walk's press its action and dropped the promise: a script that threw was an unhandled
// rejection (nothing on the handheld) and a script that had faded out left the screen black. Now the press's error is caught,
// logged (console.error) and the screen faded back in. (b) runner.js popped its mode before clearing running_: a pop that threw
// left running_ true and every later run queued for ever. (c) walk.enter threw after its fade-out (a spot the map does not have)
// and left the screen black; now it fades back in and rethrows.
// The real game (_game.mjs). Each throw is forced: a thing whose script fades out then has an unknown command; a mode pushed over
// the runner's during a run; entering a spot that does not exist.
import { openReal } from './_game.mjs';
const g = await openReal();
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const state = () => g.ev(`const e = __main.engine; return JSON.stringify({ black: e.fx.isBlack(), busy: e.walk.busy(), running: e.runner.running(), top: e.input.top().name });`);

// (a) a press whose script throws after fading out
const placed = await g.ev(`const e = __main.engine; const m = e.map.current();
  for (const [name, c] of Object.entries(m.spots)) {
    if (e.actors.at(c.x, c.y)) continue;
    for (const [facing, dx, dy] of [['up', 0, 1], ['down', 0, -1], ['left', 1, 0], ['right', -1, 0]]) {
      const x = c.x + dx, y = c.y + dy;
      if (e.map.solid(x, y) || e.actors.at(x, y)) continue;
      e.content.pack.things.unshift({ id: 'r70-thing', at: m.id + '#' + name, sprite: 'ui:shield', solid: true,
        says: [{ do: [{ fade: 'out' }, { 'r70-no-such-command': 1 }] }] });
      e.walk.enter({ map: m.id, x, y, facing }, null);
      return name;
    }
  }
  return null;`);
must(!!placed, 'a spot with a free cell beside it for the thing');
await g.wait(2500);
const e0 = g.errors.length;
await g.press('Space');
await g.wait(2500);
let s = JSON.parse(await state());
const newErr = g.errors.slice(e0);
must(newErr.some((x) => /r70-no-such-command/.test(x)), 'the script error is logged (' + JSON.stringify(newErr) + ')');
must(!newErr.some((x) => /^exception:/.test(x)), 'not an unhandled rejection (' + JSON.stringify(newErr.filter((x) => /^exception:/.test(x))) + ')');
must(!s.black, 'the screen is faded back in after the press script threw');
must(!s.busy && s.top === 'walk', 'the walk takes keys again (' + JSON.stringify(s) + ')');
g.errors.length = 0;

// (b) a run whose pop throws
await g.ev(`const e = __main.engine; window.__r70b = 'running';
  e.runner.run([{ wait: 300 }]).then(() => { window.__r70b = 'done'; }, (x) => { window.__r70b = 'threw: ' + x.message; });
  const over = { name: 'r70-over', press() {}, busy() { return false; } }; e.input.push(over); window.__r70over = over; return 1;`);
await g.wait(1200);
await g.ev(`__main.engine.input.pop(window.__r70over); return 1;`);
must(!(await g.ev('return __main.engine.runner.running();')), 'the runner is not left running after its pop threw');
const later = await g.ev(`return await Promise.race([__main.engine.runner.run([{ wait: 50 }]).then(() => 'done', (x) => 'threw: ' + x.message),
  new Promise((r) => setTimeout(() => r('stuck'), 3000))]);`);
must(later === 'done', 'a later run still runs (' + later + ')');
g.errors.length = 0;

// (c) entering a spot the map does not have
const r = await g.ev(`return await __main.engine.walk.enter('brindlemere#r70-no-such-spot', null).then(() => 'entered', (x) => 'threw: ' + x.message);`);
await g.wait(1500);
s = JSON.parse(await state());
must(/^threw/.test(r), 'entering a missing spot throws (' + r + ')');
must(!s.black, 'the screen is not left black after enter threw');
await g.close();
console.log(ok ? 'PASS r70-errors-no-lock' : 'FAIL r70-errors-no-lock');
process.exit(ok ? 0 : 1);
