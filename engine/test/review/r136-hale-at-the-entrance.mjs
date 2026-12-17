// Review 136 (17 Dec): Hale at the graveyard's one entrance (the author, 17 Dec: "there is only one entrance to the graveyard.
// Lets put him there to start, and then we can make him approach you as you are getting close to the graveyard and move to the
// new location that will be his final one"). The real game in headless Chromium (_game.mjs), one New game:
//   before   Hale waits at his spot by the entrance (29,19), inside the wall;
//   approach Rowan four steps short of the lych-gate: Hale comes to him and his warning opens, without a press of A;
//   walk     after "Stay there, then" he walks, a step at a time (never a jump), out to the path by the wall (thornwood#hale-out);
//   after    the approach is used and met-hale set (his later talks: "They're still in there..."); on a second visit he is already by the wall, and coming near the gate again brings nothing.
import { openReal } from './_game.mjs';

let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };

const g = await openReal();
try {
  const st = () => g.ev("const e=__main.engine; return JSON.stringify({top:e.input.top().name, map:e.map.current().id, hale:e.actors.where('hale'), used:e.state.used, flags:e.state.flags})");
  const spot = (n) => g.ev(`const s=__main.engine.map.current().spots[${JSON.stringify(n)}]; return JSON.stringify(s && {x:s.x, y:s.y});`).then(JSON.parse);
  await g.ev(`const a=__game.actions; a.setFlag('left-for-thornwood'); a.setQuest('the-restless-crypt', 1); return 1;`);
  await g.ev(`__main.engine.walk.enter({map: 'thornwood', x: 27, y: 10, facing: 'down'}, null); return 1;`);
  await g.wait(2500);
  for (let i = 0; i < 10; i++) { if (JSON.parse(await st()).top === 'walk') break; await g.press('Space'); await g.wait(700); }
  const s0 = JSON.parse(await st()), at = await spot('hale'), out = await spot('hale-out');
  must(at && at.x === 29 && at.y === 19, 'his spot is by the entrance, 29,19 (' + JSON.stringify(at) + ')');
  must(s0.hale && s0.hale.x === at.x && s0.hale.y === at.y, 'before: Hale waits at his spot (' + JSON.stringify(s0.hale) + ')');

  // Rowan four steps short of the lych-gate (27,19): the approach, his warning, no A pressed
  await g.ev(`const e=__main.engine, m=e.map.current(); e.walk.enter({map: 'thornwood', x: 27, y: 15, facing: 'down'}, null); return 1;`);
  await g.wait(1500);
  await g.ev(`const e=__main.engine, m=e.map.current(); e.triggers.fire('reach', {map: 'thornwood', x: 27, y: 15, cellOf: (n) => m.spots[n] || null}); e.triggers.drain(); return 1;`);
  let shown = [];
  for (let i = 0; i < 30; i++) { await g.wait(300); shown = await g.texts(); if (shown.some((t) => t.includes("Don't go in there"))) break; }
  must(shown.some((t) => t.includes("Don't go in there")), 'his warning opens by itself: ' + JSON.stringify(shown));
  const s1 = JSON.parse(await st());
  must(s1.hale && Math.abs(s1.hale.x - 27) + Math.abs(s1.hale.y - 15) <= 1, 'he has come to Rowan (' + JSON.stringify(s1.hale) + ')');
  must(s1.used.includes('approach-hale'), 'the approach is used');
  must(!s1.flags.includes('met-hale'), 'met-hale not yet set while his first talk is open (it would change the talk)');

  // through his two pages to the answers; "Stay there, then" (the last), then his walk out, a step at a time
  for (let i = 0; i < 10; i++) { shown = await g.texts(); if (shown.includes('Stay there, then')) break; await g.press('Space'); await g.wait(500); }
  must(shown.includes('Stay there, then') && !shown.includes('What about the key?'), 'his answers, the key not yet among them: ' + JSON.stringify(shown));
  const n = shown.filter((t) => ['Who are you?', "Where's Brother Tobin?", 'What happened?', 'Stay there, then'].includes(t)).length;
  for (let i = 0; i < n - 1; i++) { await g.press('ArrowDown'); await g.wait(200); }
  await g.press('Space');
  const path = [];
  for (let i = 0; i < 80; i++) {
    await g.wait(150);
    const s = JSON.parse(await st());
    if (s.top === 'talk') { await g.press('Space'); continue; }
    if (s.hale && (!path.length || path[path.length - 1].x !== s.hale.x || path[path.length - 1].y !== s.hale.y)) path.push(s.hale);
    if (s.top === 'walk' && s.hale && s.hale.x === out.x && s.hale.y === out.y) break;
  }
  const last = path[path.length - 1];
  await g.wait(800);   // his last step ends, then the approach's `after` runs
  must(JSON.parse(await st()).flags.includes('met-hale'), 'met-hale set once the talk and his walk are over (his warning is not said again)');
  must(last && last.x === out.x && last.y === out.y, 'after: he ends by the wall at ' + JSON.stringify(out) + ' (' + JSON.stringify(path) + ')');
  must(path.every((p, i) => i === 0 || Math.abs(p.x - path[i - 1].x) + Math.abs(p.y - path[i - 1].y) <= 1), 'he walks there a step at a time, no jump: ' + JSON.stringify(path));

  // a second visit: he is already by the wall, and near the gate again nothing comes
  await g.ev(`__main.engine.walk.enter({map: 'thornwood', x: 27, y: 10, facing: 'down'}, null); return 1;`);
  await g.wait(2000);
  const s2 = JSON.parse(await st());
  must(s2.hale && s2.hale.x === out.x && s2.hale.y === out.y, 'a second visit: by the wall from the start (' + JSON.stringify(s2.hale) + ')');
  await g.ev(`const e=__main.engine, m=e.map.current(); e.triggers.fire('reach', {map: 'thornwood', x: 27, y: 15, cellOf: (n) => m.spots[n] || null}); e.triggers.drain(); return 1;`);
  await g.wait(1500);
  const s3 = JSON.parse(await st());
  must(s3.top === 'walk' && s3.hale.x === out.x && s3.hale.y === out.y, 'near the gate again: no second approach (' + JSON.stringify(s3) + ')');
  must(g.errors.length === 0, 'no page errors: ' + g.errors.join(' | '));
} finally { await g.close(); }
console.log(ok ? 'PASS r136-hale-at-the-entrance' : 'FAIL r136-hale-at-the-entrance');
process.exit(ok ? 0 : 1);
