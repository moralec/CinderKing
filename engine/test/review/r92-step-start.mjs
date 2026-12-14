// Review 92 (14 Dec; found while looking into the author's "position jumping after finding the key", playing the handheld): a step
// moved the person to the new cell at once and set the offset back to the old cell only on the next frame. In that frame anything
// that read them (actors.pixelOf: the crypt's carried light; Rowan's own step redraws every walker) put them a whole cell ahead,
// a one-frame jump at the start of every step. The step now sets the offset with the cell. The real game. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r92-step-start');
const g = await openReal();
try {
  for (const who of ['hero']) {   // every person steps through the same actors.step
    const r = await g.ev(`const e = __main.engine, a = e.actors, h = e.content.cast.hero.id;
      e.walk.encounters(false);
      let id = h;
      if (${JSON.stringify(who)} === 'other') { const ps = (__game.npcs || []).map((n) => n.id).filter((n) => a.where(n)); id = ps[0]; }
      if (!id) return {none: true};
      const w = a.where(id);
      let dir = null;
      for (const [d, dx, dy] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]])
        if (!e.map.solid(w.x + dx, w.y + dy) && !a.at(w.x + dx, w.y + dy)) { dir = d; break; }
      if (!dir) return {stuck: id};
      const before = a.pixelOf(id);
      const p = a.step(id, dir);
      const first = a.pixelOf(id);
      await p;
      return {id, dir, before, first, after: a.pixelOf(id)};`);
    if (r.none || r.stuck) { T.must(false, 'a ' + who + ' who can step (' + JSON.stringify(r) + ')'); continue; }
    T.must(r.first.x === r.before.x && r.first.y === r.before.y,
      `${who} (${r.id}) is drawn where it stood as its step starts (${JSON.stringify(r.before)} -> ${JSON.stringify(r.first)})`);
    T.must(r.after.x !== r.before.x || r.after.y !== r.before.y, `${who} (${r.id}) ends its step a cell on (${JSON.stringify(r.after)})`);
  }
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
