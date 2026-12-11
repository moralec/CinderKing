/** systems/converse.js – a talk with a person, after A on them (step 942, design behaviour-pieces D5). */

// The talk flow of the walk's A handler, moved here unchanged (it was systems/walk.js's, steps 540-915), plus the person's `face`:
// a place entry may say `face: "keep"`, and that person does not turn to the hero (Solarus's NPC subtype 0, solarus.md:258; `"hero"`,
// the default when the entry says nothing, is subtype 1, who turns). Not systems/talk.js, which is the talk box.
// talkTo(engine, who, {afterScript, first}): `afterScript` is the walk's own (run after each script and at the end, where the walk ran
// it); `first(kind, id)` names the first talk to the walk, which gives its XP in afterScript (step 915).

import { placesOn, talkFor, lineFor, repliesFor } from '../core/story.js';
import { turn, setTurn, markAsked } from '../core/state.js';

/**
 * How the person stands when spoken to: their place entry's `face` on the current map, else `"hero"`.
 * @returns {'hero'|'keep'}
 */
export function faceOf(engine, who) {
  const map = engine.map && engine.map.current();
  if (!map) return 'hero';
  const entry = placesOn(engine.content.pack, map.id, engine.state).find((p) => p.who === who);
  return entry && entry.face ? entry.face : 'hero';
}

const _greeted = new WeakMap();   // engine -> {visit, who: Set}: who has spoken to the hero on this visit to the map

/**
 * The person's spoken greeting, or their short line if they have greeted on this visit (docs/designs/narration, approved 3 Dec:
 * "It uses it every time we interact" and "a secondary shorter stub per character"). Heard, not shown; not waited for.
 * Their help line instead, when they have one and the talk `t` gives a quest not yet given (play notes #5, 9 Dec).
 */
export function greet(engine, who, t) {
  const d = engine.content.pack.spoken && engine.content.pack.spoken[who];
  const person = d && engine.content.cast && engine.content.cast.people && engine.content.cast.people[who];
  if (!person || !engine.audio || !engine.audio.voiceFor) return;
  let g = _greeted.get(engine);
  if (!g || g.visit !== engine.visit) { g = { visit: engine.visit, who: new Set() }; _greeted.set(engine, g); }
  const quests = engine.state.quests || {};
  const asks = Boolean(d.help) && Boolean(t) && (t.do || []).some((s) => s && s.quest && s.to === 'advance' &&
    (!quests[s.quest] || (!quests[s.quest].done && quests[s.quest].stage === 0)));
  const id = engine.audio.voiceFor(person.voice, asks ? d.help : g.who.has(who) ? d.again : d.hello);
  g.who.add(who);
  if (id) engine.audio.voice(id);
}

/**
 * Talk to a person: they turn to the hero (unless their place says `face: "keep"`), then their first true talk runs.
 * @param {object} engine – content, state, actors, talk, runner, map
 * @param {string} who – the person's id
 * @param {{afterScript: () => Promise<void>, first: (kind: string, id: string) => void}} hooks
 * @returns {Promise<void>}
 */
export async function talkTo(engine, who, { afterScript, first }) {
  const heroId = engine.content.cast.hero.id;
  const pack = engine.content.pack;
  const state = engine.state;
  // 1. Turn to face the hero (opposite of his facing), unless the place keeps their facing
  const hero = engine.actors.where(heroId);
  const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' }[hero.facing];
  if (faceOf(engine, who) !== 'keep') engine.actors.face(who, opposite);
  // 2. Their first true talk
  const t = talkFor(pack, who, state);
  if (!t) return;
  first('person', who);
  greet(engine, who, t);
  // 3. Plain lines (turn: true): one page per press
  if (t.turn) {
    const { page, mood, next } = lineFor(t, turn(state, who));
    setTurn(state, who, next);
    await engine.runner.run([{ say: [page], who, mood }]);
    await afterScript();
    return;
  }
  // 4. No replies: greeting + do
  if (!t.replies || t.replies.length === 0) {
    // A talk with no greeting is its steps alone (11 Dec: a foe that walks up, such as Thornwood's Risen, whose "talk" is Rowan's
    // look and the fight; story compiler, the cellar's `- walks:`).
    const script = t.greet.length > 0 ? [{ say: t.greet, who, mood: t.mood ?? null }] : [];
    if (t.do) { script.push(...t.do); }
    await engine.runner.run(script);
    await afterScript();
    return;
  }
  // 5. Replies: loop until leave or no shown replies
  let pages = t.greet;
  let mood = t.mood ?? null;
  while (true) {
    const shown = repliesFor(t, state, pack.quests);
    if (shown.length === 0) {
      await engine.talk.say(pages, who, mood);
      break;
    }
    if (pages.length > 1) {
      await engine.talk.say(pages.slice(0, -1), who, mood);
    }
    const ask = pages.length > 0 ? pages[pages.length - 1] : null;
    const i = await engine.talk.choose(ask, shown.map((r) => r.say), who, mood);
    const r = shown[i];
    // Mark the reply asked if it has an id and once or then (step 823).
    if (typeof r.id === 'string' && (r.once || r.then)) {
      markAsked(state, r.id);
    }
    if (r.leave || r.do) {
      let sayResult;
      if (r.pages && r.pages.length > 0) {
        sayResult = r.skip
          ? await engine.talk.say(r.pages, who, r.mood ?? null, {skip: true})
          : await engine.talk.say(r.pages, who, r.mood ?? null);
      }
      if (r.skip && sayResult === false) {
        break;
      }
      if (r.do) {
        await engine.runner.run(r.do);
        await afterScript();
      }
      if (r.leave) break;
      pages = [t.greet[t.greet.length - 1]];
      mood = t.mood ?? null;
    } else {
      if (r.pages && r.pages.length > 0) {
        pages = r.pages;
        mood = r.mood ?? null;
      } else {
        pages = [t.greet[t.greet.length - 1]];
        mood = t.mood ?? null;
      }
    }
  }
  await afterScript();
}
