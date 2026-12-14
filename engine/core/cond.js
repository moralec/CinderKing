/** core/cond.js – parse a condition string into a structured object. */

/**
 * Parse a condition text into {form, id, a, b, inner}.
 * Throws Error('unknown condition: "<text>"') for anything unrecognized.
 */
export function parse(text) {
  if (typeof text !== 'string') throw new Error('unknown condition: ' + JSON.stringify(text));
  // ── armed (no arguments) ────────────────────────────────────
  if (text === 'armed') return { form: 'armed' };

  // ── hurt (no arguments): the hero's HP is below their max HP ──
  if (text === 'hurt') return { form: 'hurt' };

  // ── not:<condition> (recursive) ─────────────────────────────
  if (text.startsWith('not:')) {
    const inner = parse(text.slice(4));
    return { form: 'not', inner };
  }

  // ── chapter:<id> ────────────────────────────────────────────
  const mChapterC = /^chapter:(.+)$/.exec(text);
  if (mChapterC) return { form: 'in-chapter', id: mChapterC[1] };

  // ── chapter-<N> ─────────────────────────────────────────────
  const mChapter = /^chapter-(\d+)$/.exec(text);
  if (mChapter) return { form: 'chapter', a: Number(mChapter[1]) };

  // ── done:<quest> / active:<quest> ───────────────────────────
  const mDone = /^done:(.+)$/.exec(text);
  if (mDone) return { form: 'done', id: mDone[1] };

  const mActive = /^active:(.+)$/.exec(text);
  if (mActive) return { form: 'active', id: mActive[1] };

  // ── stage:<quest>:<n> or stage:<quest>:<a>-<b> ──────────────
  const mStage = /^stage:(.+):(\d+)-(\d+)$/.exec(text);
  if (mStage) return { form: 'stage', id: mStage[1], a: Number(mStage[2]), b: Number(mStage[3]) };

  const mStageN = /^stage:(.+):(\d+)$/.exec(text);
  if (mStageN) return { form: 'stage', id: mStageN[1], a: Number(mStageN[2]), b: Number(mStageN[2]) };

  // ── has:<item> / used:<id> ──────────────────────────────────
  const mHas = /^has:(.+)$/.exec(text);
  if (mHas) return { form: 'has', id: mHas[1] };

  const mUsed = /^used:(.+)$/.exec(text);
  if (mUsed) return { form: 'used', id: mUsed[1] };

  // ── seen:<id> (play notes 9 Dec #4: what the game has shown, state.seen.ids; a book's chapter read to its end is
  //    book:<book>.<n>, pages/reader.js) ──
  const mSeen = /^seen:(.+)$/.exec(text);
  if (mSeen) return { form: 'seen', id: mSeen[1] };

  // ── gold:<n> ────────────────────────────────────────────────
  const mGold = /^gold:(\d+)$/.exec(text);
  if (mGold) return { form: 'gold', a: Number(mGold[1]) };

  // ── plain flag (lowercase letters, digits, hyphens; starts letter/digit) ──
  if (/^[a-z0-9][a-z0-9-]*$/.test(text)) return { form: 'flag', id: text };

  // ── nothing matched ─────────────────────────────────────────
  throw new Error('unknown condition: "' + text + '"');
}

/** Evaluate a condition (string, list, null/undefined/[]) against state. */
import { has, armed } from './bag.js';

// The hero's max HP comes from the rules (core/hero.js derive), which cond() is not given; main.js sets this once the content is
// loaded: setHeroMax((state) => <max HP>). Until it is set, `hurt` is false.
let heroMax = null;

/** Set (or clear, with null) the function that gives the hero's max HP for a state. */
export function setHeroMax(fn) {
  heroMax = typeof fn === 'function' ? fn : null;
}

// Engine audit D4: the game's chapters, game.json packs [{chapter, begins}] in order (core/content.js loadContent sets them): the
// chapter a game is in is the last pack whose `begins` flag is set, else the first. Until they are set, state.chapter (else 'P').
let packs = null;

/** Set (or clear, with null) the game's packs, for chapter:<id>. */
export function setChapters(list) {
  packs = Array.isArray(list) && list.length > 0 ? list.map((p) => ({ chapter: String(p.chapter), begins: p.begins })) : null;
}

/** The chapter the game is in now (see setChapters). */
export function chapterNow(state) {
  if (!packs) return state.chapter ?? 'P';
  let c = packs[0].chapter;
  for (let i = 1; i < packs.length; i++) if (packs[i].begins && state.flags.includes(packs[i].begins)) c = packs[i].chapter;
  return c;
}

// Engine audit D4: each condition text parsed once (a parse is a plain object, read and never changed)
const kept = new Map();

/** The parse of a condition text, kept: the same text gives the same object. */
export function parsed(text) {
  let p = kept.get(text);
  if (p === undefined) { p = parse(text); kept.set(text, p); }
  return p;
}

export function cond(when, state, quests) {
  // null or undefined → true; an empty list is true too, through the list branch below (every condition of no conditions holds)
  if (when == null) return true;

  // list of conditions → all must be true
  if (Array.isArray(when)) {
    return when.every(function (c) {
      return cond(c, state, quests);
    });
  }

  // single string → parse and evaluate
  const p = parsed(when);
  return evaluate(p, state, quests);
}

function evaluate(p, state, quests) {
  switch (p.form) {

    // ── flag ──────────────────────────────────────────────────
    case 'flag':
      return state.flags.includes(p.id);

    // ── done:<quest> ──────────────────────────────────────────
    case 'done': {
      const q = state.quests[p.id];
      return !!q && q.done;
    }

    // ── active:<quest> ────────────────────────────────────────
    case 'active': {
      const q = state.quests[p.id];
      return !!q && !q.done;
    }

    // ── stage:<quest>:<a>-<b> ─────────────────────────────────
    case 'stage': {
      const q = state.quests[p.id];
      if (!q || q.done) return false;
      return p.a <= q.stage && q.stage <= p.b;
    }

    // ── chapter:<id> ──────────────────────────────────────────
    case 'in-chapter':
      return chapterNow(state) === p.id;

    // ── chapter-N ─────────────────────────────────────────────
    case 'chapter': {
      // Without the pack's quests the answer would be a guess (always false), so say so.
      if (!quests) throw new Error('condition "chapter-' + p.a + '" needs the pack\'s quests');
      for (const qid of Object.keys(quests)) {
        const qdef = quests[qid];
        // as text (engine audit D4): a quest's chapter "1" against chapter-1
        if (qdef.kind === 'main' && String(qdef.chapter) === String(p.a)) {
          const q = state.quests[qid];
          if (q && (q.stage > 0 || q.done)) return true;
        }
      }
      return false;
    }

    // ── not:<condition> ───────────────────────────────────────
    case 'not':
      return !evaluate(p.inner, state, quests);

    // ── has:<item> ────────────────────────────────────────────
    case 'has':
      return has(state, p.id);

    // ── used:<id> ─────────────────────────────────────────────
    case 'used':
      return state.used.includes(p.id);

    // ── seen:<id> ─────────────────────────────────────────────
    case 'seen':
      return !!(state.seen && Array.isArray(state.seen.ids) && state.seen.ids.includes(p.id));

    // ── armed ─────────────────────────────────────────────────
    case 'armed':
      return armed(state);

    // ── hurt ──────────────────────────────────────────────────
    // hp null means full (never hurt yet); no max HP known means not hurt
    case 'hurt': {
      const hp = state.hero ? state.hero.hp : null;
      if (hp == null || !heroMax) return false;
      const max = heroMax(state);
      return Number.isFinite(max) && hp < max;
    }

    // ── gold:<n> ──────────────────────────────────────────────
    case 'gold':
      return state.gold >= p.a;

    default:
      throw new Error('unknown condition form: "' + p.form + '"');
  }
}
