// walkfix.mjs - the engine a walk test runs on in Node: the card's real content, story, state and effects (core/), the real runner
// (systems/runner.js, card V2TA) and, from step 601, the real triggers (systems/triggers.js); stand-ins that record what they are
// asked for the map, the actors, the fades and the talk box. The talk box answers choose() with the picks the test queues
// (engine.picks; none left = the last reply, as B does). Used by the step tests of this card; never by game code.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL, fileURLToPath } from 'node:url';
const GAME = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'assets', 'game');
const json = (rel) => JSON.parse(fs.readFileSync(path.join(GAME, rel), 'utf8'));
const use = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
export async function walkEngine({ triggers = true } = {}) {
  const Ct = await use('core/content.js'), Tl = await use('core/tiled.js'), St = await use('core/state.js');
  const Cd = await use('core/cond.js'), Ef = await use('core/effects.js'), Rn = await use('systems/runner.js');
  const getJson = (p) => Promise.resolve(json(p));
  const log = [], game = json('data/game.json');
  const content = { game, cast: json('data/cast.json'), items: {}, texts: json('data/texts.json'), overlays: json('data/overlays.json'),
    layouts: json('data/layouts.json'), srd: { rules: json('data/srd/rules.json') }, pack: json('data/story/P.json'), maps: {} };
  const e = { config: { SCREEN: { W: 320, H: 240 }, TILE: 16, WALK_MS: 200 }, content, state: St.newState(game, content.srd.rules), log, said: [], picks: [] };
  let cur = null, closed = [], black = false; const people = new Map(); let things = [];
  e.map = { async load(id) { log.push('load ' + id); cur = await Ct.loadMap(content, id, getJson); closed = []; },
    current: () => cur, setBlocks(n) { closed = n; },
    solid(x, y) { const k = Tl.kindAt(cur, x, y); return k === 'solid' || k === 'water' || closed.some((b) => cur.blocks[b].cells.some((c) => c.x === x && c.y === y)); },
    lookAt() {}, toScreen: (x, y) => ({ x, y }) };
  e.actors = { async setPlaces(list) { log.push('places ' + list.map((p) => p.who).join(',')); for (const w of [...people.keys()]) if (w !== 'rowan') people.delete(w); for (const p of list) people.set(p.who, { x: p.x, y: p.y, facing: p.facing }); },
    async setThings(list) { log.push('things ' + list.map((t) => t.id + (t.sprite ? '*' : '')).join(',')); things = list; },
    async put(who, x, y, facing) { log.push(`put ${who} ${x},${y} ${facing}`); if (x === null) people.delete(who); else people.set(who, { x, y, facing }); },
    face(who, dir) { log.push(`face ${who} ${dir}`); people.get(who).facing = dir; },
    async step(who, dir) { log.push(`step ${who} ${dir}`); const p = people.get(who), d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir]; p.x += d[0]; p.y += d[1]; p.facing = dir; },
    at(x, y) { for (const [w, p] of people) if (p.x === x && p.y === y) return { kind: 'person', id: w, solid: true }; const t = things.find((t) => t.x === x && t.y === y); return t ? { kind: 'thing', id: t.id, solid: t.solid !== false } : null; },
    where: (who) => people.has(who) ? { ...people.get(who) } : null };
  e.fx = { async fade(dir) { log.push('fade ' + dir); black = dir === 'out'; }, overlay(def) { log.push('overlay ' + (def ? def.tint : null)); }, isBlack: () => black };
  e.talk = { async say(pages, who, mood) { log.push(`say ${who || '-'}/${mood || '-'}: ` + pages.map((p) => typeof p === 'string' ? p : '(' + p.text + ')').join(' | ')); e.said.push({ pages, who, mood, running: e.runner.running(), busy: e.walk ? e.walk.busy() : null }); },
    async choose(ask, replies, who, mood) { const i = e.picks.length ? e.picks.shift() : replies.length - 1; log.push(`choose ${who || '-'}/${mood || '-'}: ${ask == null ? '' : typeof ask === 'string' ? ask : '(' + ask.text + ')'} [${replies.join(' / ')}] -> ${i}`); return i; },
    hint: async () => {}, open: () => false };
  // the handler table main.js builds (D20): story commands through core/effects.js, the rest to the stand-ins
  const effect = async (step) => { const r = Ef.applyEffect(step, e.state, e.content); const lines = r.lines.slice(); if (r.questAdded) lines.push(e.content.texts.quest_added.replace('{name}', r.questAdded)); if (lines.length) await e.talk.say(lines.map((t) => ({ text: t })), null, null); };
  const handlers = { say: (s) => e.talk.say(s.say, s.who ?? null, s.mood ?? null), choice: (s, shown) => e.talk.choose(s.ask ?? null, shown.map((r) => r.say), null, null),
    fade: (s) => e.fx.fade(s.fade), overlay: (s) => e.fx.overlay(s.overlay === null ? null : e.content.overlays[s.overlay]),
    travel: (s) => e.walk.enter(s.travel, cur.id), scene: (id) => { const sc = e.content.pack.scenes[id]; if (!sc) throw new Error(`unknown scene: "${id}"`); return sc; } };
  for (const w of Ef.EFFECTS) handlers[w] = effect;
  const input = { stack: [], push(m) { this.stack.push(m); }, pop(m) { this.stack.pop(); }, top() { return this.stack[this.stack.length - 1] || null; } };
  e.input = input;
  e.runner = Rn.createRunner(handlers, (when) => Cd.cond(when, e.state, e.content.pack.quests), input);
  if (triggers) { const Tr = await use('systems/triggers.js'); e.triggers = Tr.createTriggers(e); }
  else e.triggers = { fire() {}, drain: async () => {}, waiting: () => 0 };
  return { e, St, log };
}
