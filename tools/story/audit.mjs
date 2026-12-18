#!/usr/bin/env node
// tools/story/audit.mjs - the chapter talk audit (the author, 14 Dec: "Both designs are approved", page UtwyjnU6VRdTMAhXvZTqen).
//
//   node tools/story/audit.mjs --content cinderking --chapter P --out <dir> [--spine <file>] [--root <game sources>]
//
// For one chapter it walks a spine of story moments in order (story/audit/<chapter>.json), applying each moment's source with the
// engine's own code (core/effects.js applyEffect, core/story.js talkFor, repliesFor, entryFor, placesOn, core/cond.js), and lists,
// at every moment, for every person placed on a map, what they say and every reply the player can choose, with the answers. The
// events that are not on the spine (a look, a keepsake, being hurt, an optional quest) are tried as small ordered threads, only those
// the person's own conditions name and only the values reachable by then; the results are grouped by what the player sees. Then it
// runs nine checks. It writes report.md, report.html and report.json into --out. Exit 0: the spine held (findings or not); exit 1: a
// spine moment's source was not reachable ("spine broken"); exit 2: usage or loading errors.
//
// Nothing in engine/ or the game folder is changed: the engine's modules are imported as they are, from the engine beside this tool.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOL_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(TOOL_DIR, '..', '..');
const ENGINE = path.join(REPO, 'engine');

// ── arguments ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const USAGE = 'usage: node tools/story/audit.mjs --content <game folder> --chapter <id> --out <dir> [--spine <file>] [--root <game sources>]';
const CONTENT = arg('--content') && path.resolve(arg('--content'));
const CHAPTER = arg('--chapter');
const OUT = arg('--out') && path.resolve(arg('--out'));
const ROOT = path.resolve(arg('--root') || REPO);
if (!CONTENT || !CHAPTER || !OUT) { console.error(USAGE); process.exit(2); }
if (!fs.existsSync(path.join(CONTENT, 'data', 'game.json'))) { console.error(`no data/game.json in ${CONTENT}`); process.exit(2); }

const imp = (rel) => import(pathToFileURL(path.join(ENGINE, rel)).href);
const { loadContent } = await imp('core/content.js');
const { talkFor, lineFor, repliesFor, placesOn, entryFor } = await imp('core/story.js');
const { cond, parse, setHeroMax } = await imp('core/cond.js');
const { newState, markAsked, markUsed, wasAsked, isUsed } = await imp('core/state.js');
const { applyEffect, EFFECTS } = await imp('core/effects.js');
const { derive } = await imp('core/hero.js');
const { add } = await imp('core/bag.js');

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const getJson = async (p) => readJson(path.join(CONTENT, p));
let content;
try { content = await loadContent(getJson, {}); } catch (e) { console.error('loadContent: ' + e.message); process.exit(2); }
const pack = content.pack;
const QUESTS = pack.quests || {};
setHeroMax((s) => derive(s.hero, content.items, content.srd.rules).maxHp);
const DICE = { roll: () => 5 };   // a meal's Hit Die: any number does; the audit is about words, not HP
const clone = (o) => JSON.parse(JSON.stringify(o));
const REPLIES_MAX = (((content.layouts || {}).talk || {}).measure || {}).replies_max ?? 4;
const pageText = (p) => typeof p === 'string' ? p : (p && (p.text ?? p.new)) ?? JSON.stringify(p);
const condText = (w) => w == null ? '(always)' : Array.isArray(w) ? (w.length ? w.join(', ') : '(always)') : String(w);
const castName = (who) => (content.cast.people && content.cast.people[who] && content.cast.people[who].name) ||
  (who === content.cast.hero.id ? content.cast.hero.name : who);

// ── the chapter's own pack (for the checks: a merged pack also holds the other chapters) ─────────────────────────────────────
const packMeta = content.game.packs.find((p) => String(p.chapter) === String(CHAPTER));
if (!packMeta) { console.error(`chapter "${CHAPTER}" is not one of data/game.json's packs (${content.game.packs.map((p) => p.chapter).join(', ')})`); process.exit(2); }
const OWN = readJson(path.join(CONTENT, packMeta.file));
const ownTalkKeys = new Set();
for (const [who, list] of Object.entries(OWN.talks || {})) for (const t of list) ownTalkKeys.add(who + '\u0000' + JSON.stringify(t));
const isOwnTalk = (who, t) => ownTalkKeys.has(who + '\u0000' + JSON.stringify(t));
const ownQuests = Object.keys(OWN.quests || {});

// the quests' steps (story/quests.json): stage n of a quest with k steps runs 0..k-1
const questsFile = path.join(ROOT, 'story', 'quests.json');
const QSTEPS = {};
if (fs.existsSync(questsFile)) for (const [id, q] of Object.entries(readJson(questsFile).list || {})) if (Array.isArray(q.steps) && q.steps.length) QSTEPS[id] = q.steps.length;

// ── the text index: where a line is written in the sources (story/**/*.md, story/sheets/*.json) ─────────────────────────────────
const norm = (s) => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\\"/g, '"').replace(/\s+/g, ' ').trim();
const SRC = [];
(function index(dir) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) { if (name !== 'art' && name !== 'play-notes') index(p); continue; }
    if (!/\.(md|json)$/.test(name)) continue;
    const rel = path.relative(ROOT, p);
    if (rel.endsWith('.json') && !rel.startsWith(path.join('story', 'sheets'))) continue;
    fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => SRC.push({ rel, n: i + 1, line: norm(line) }));
  }
})(path.join(ROOT, 'story'));
const rank = (rel) => /sheets[\\/]/.test(rel) ? 0 : /TALKS|FOLLOW-UPS/.test(rel) ? 1 : /drafts[\\/]/.test(rel) ? 2 : 3;
const whereCache = new Map();
function whereIs(text) {
  const t = norm(text).replace(/^\[|\]$/g, '');
  if (t.length < 8) return null;
  if (whereCache.has(t)) return whereCache.get(t);
  const key = t.slice(0, 70);
  let best = null;
  for (const s of SRC) if (s.line.includes(key) && (!best || rank(s.rel) < rank(best.rel))) best = s;
  const r = best ? `${best.rel}:${best.n}` : null;
  whereCache.set(t, r);
  return r;
}

// ── running a script on a state (the runner's command words; the effects are the engine's own) ───────────────────────────────
// ctx: {lines: [{who, text}], notes: [], errors: [], shop, picks: [n...]}
function runSteps(steps, st, ctx) {
  for (const step of steps || []) {
    if (!step || typeof step !== 'object') continue;
    const word = Object.keys(step)[0];
    if (EFFECTS.includes(word)) {
      try { applyEffect(step, st, content, DICE); } catch (e) { ctx.errors.push(`${word}: ${e.message}`); }
      ctx.effects.push(effectText(step));
    } else if (word === 'if') {
      runSteps(cond(step.if, st, QUESTS) ? step.do : step.else, st, ctx);
    } else if (word === 'choice') {
      const shown = step.choice.filter((b) => !b.when || cond(b.when, st, QUESTS));
      const pick = ctx.picks.length ? ctx.picks.shift() : 0;
      ctx.notes.push(`choice: ${shown.map((b, i) => (i === pick ? '[' + b.say + ']' : b.say)).join(' / ')}`);
      if (shown[pick]) runSteps(shown[pick].do, st, ctx);
    } else if (word === 'run') {
      const sc = pack.scenes && pack.scenes[step.run];
      if (!sc) ctx.errors.push(`unknown scene "${step.run}"`); else runSteps(sc, st, ctx);
    } else if (word === 'battle') {
      ctx.notes.push(`battle: ${step.as || step.battle} (won)`);
      runSteps(step.win, st, ctx);
    } else if (word === 'open') {
      const w = step.with || {};
      if (step.open === 'loot') {
        for (const id of w.items || []) { add(st, id); ctx.effects.push('give ' + id); }
        if (w.id) markUsed(st, w.id);
      } else if (step.open === 'shop') ctx.shop = w.shop;
    } else if (word === 'cover') {
      if (!st.seen.covers.includes(step.cover)) st.seen.covers.push(step.cover);
    } else if (word === 'say') {
      for (const p of step.say || []) ctx.lines.push({ who: step.who || null, text: pageText(p) });
    }
  }
}
const newCtx = (picks) => ({ lines: [], notes: [], errors: [], effects: [], shop: null, picks: [...(picks || [])] });
function effectText(s) {
  if (s['set-flag']) return 'flag ' + s['set-flag'];
  if (s.pick) return 'one flag of ' + s.pick.join(', ');
  if (s.quest && s.to) return `quest ${s.quest} ${s.to}`;
  if (s.give) return 'give ' + [...s.give, ...(s.gold ? [s.gold + ' gold'] : []), ...(s.xp ? [s.xp + ' XP'] : [])].join(', ');
  if (s.take) return 'take ' + [...s.take, ...(s.gold ? [s.gold + ' gold'] : [])].join(', ');
  if (s.note) return 'note';
  if (s.heal !== undefined) return 'heal ' + s.heal;
  return Object.keys(s)[0];
}
// the effect words of a script, read without running it (for the tags of a reply)
function scriptTags(steps, out = []) {
  for (const s of steps || []) {
    if (!s || typeof s !== 'object') continue;
    const w = Object.keys(s)[0];
    if (EFFECTS.includes(w)) out.push(effectText(s));
    else if (w === 'if') { scriptTags(s.do, out); scriptTags(s.else, out); }
    else if (w === 'choice') for (const b of s.choice) scriptTags(b.do, out);
    else if (w === 'open' && s.open === 'shop') out.push('opens shop ' + ((s.with || {}).shop || ''));
    else if (w === 'open' && s.open === 'loot') out.push('loot ' + (((s.with || {}).items) || []).join(', '));
    else if (w === 'run') out.push('scene ' + s.run);
    else if (w === 'battle') { out.push('battle ' + (s.as || s.battle)); scriptTags(s.win, out); }
  }
  return out;
}
function scriptLines(steps, out = []) {
  for (const s of steps || []) {
    if (!s || typeof s !== 'object') continue;
    const w = Object.keys(s)[0];
    if (w === 'say') for (const p of s.say || []) out.push({ who: s.who || null, text: pageText(p) });
    else if (w === 'if') {
      for (const l of scriptLines(s.do)) out.push({ ...l, text: l.text, cond: condText(s.if) });
      for (const l of scriptLines(s.else)) out.push({ ...l, text: l.text, cond: 'not ' + condText(s.if) });
    }
    else if (w === 'choice') for (const b of s.choice) for (const l of scriptLines(b.do)) out.push({ ...l, cond: 'chose ' + b.say });
    else if (w === 'run' && pack.scenes && pack.scenes[s.run]) scriptLines(pack.scenes[s.run], out);
    else if (w === 'battle') scriptLines(s.win, out);
  }
  return out;
}

// ── the spine's sources ───────────────────────────────────────────────────────────────────────────────────────────────────────
function sameWhen(a, b) {
  const n = (w) => (w == null ? [] : Array.isArray(w) ? w : [w]).slice().sort().join('&');
  return n(a) === n(b);
}
// returns {ok, why, apply(st, ctx)}
function source(spec, st, picks) {
  const m = /^([a-z-]+):(.*)$/.exec(spec);
  if (spec === 'start') return { ok: true, label: 'New game (the pack\'s start)', apply: (s, c) => runSteps(pack.start, s, c) };
  if (!m) return { ok: false, why: `unknown source "${spec}"` };
  const [, kind, rest] = m;
  if (kind === 'thing') {
    const [id, nStr] = rest.split('#');
    const thing = (pack.things || []).find((t) => t.id === id);
    if (!thing) return { ok: false, why: `no thing "${id}" in the pack` };
    const e = entryFor(thing, st, QUESTS);
    const want = nStr !== undefined ? thing.says[Number(nStr)] : e;
    const run = (s, c, entry) => {
      for (const p of entry.pages || []) c.lines.push({ who: null, text: pageText(p) });
      if (entry.choice) runSteps([{ choice: entry.choice }], s, c); else runSteps(entry.do, s, c);
      if (entry.once) markUsed(s, thing.id);
    };
    if (!e || e !== want) return { ok: false, why: e ? `thing "${id}" answers with its entry #${thing.says.indexOf(e)} (when ${condText(e.when)}), not #${nStr}` : `thing "${id}": no entry's when holds (${(thing.says || []).map((x) => condText(x.when)).join(' | ')})`, apply: want ? (s, c) => run(s, c, want) : null };
    return { ok: true, apply: (s, c) => run(s, c, e) };
  }
  if (kind === 'talk') {
    const at = rest.indexOf('@');
    const who = at >= 0 ? rest.slice(0, at) : rest;
    const sel = at >= 0 ? rest.slice(at + 1) : null;
    const list = (pack.talks || {})[who];
    if (!list) return { ok: false, why: `no talks for "${who}"` };
    const t = talkFor(pack, who, st);
    let want = t;
    if (sel !== null) {
      want = /^#\d+$/.test(sel) ? list[Number(sel.slice(1))] : list.find((x) => sameWhen(x.when, sel.split(',').map((c) => c.trim()).filter(Boolean)));
      if (!want) return { ok: false, why: `${who} has no talk with when "${sel}"` };
    }
    const run = (s, c, talk) => {
      if (talk.turn) { const { page } = lineFor(talk, 0); c.lines.push({ who, text: pageText(page) }); return; }
      for (const p of talk.greet || []) c.lines.push({ who, text: pageText(p) });
      if (!talk.replies || !talk.replies.length) runSteps(talk.do, s, c);
    };
    if (t !== want) return { ok: false, why: `${who}'s talk now is ${t ? '#' + list.indexOf(t) + ' (when ' + condText(t.when) + ')' : 'none'}, not #${list.indexOf(want)} (when ${condText(want.when)})`, apply: (s, c) => run(s, c, want) };
    return { ok: true, apply: (s, c) => run(s, c, t) };
  }
  if (kind === 'reply') {
    const slash = rest.indexOf('/');
    const who = rest.slice(0, slash), rid = rest.slice(slash + 1);
    const t = talkFor(pack, who, st);
    if (!t) return { ok: false, why: `${who} has no talk now` };
    const shown = repliesFor(t, st, QUESTS);
    const r = shown.find((x) => x.id === rid) || shown.find((x) => x.say === rid);
    const run = (s, c, rep) => {
      if (typeof rep.id === 'string' && (rep.once || rep.then)) markAsked(s, rep.id);
      for (const p of rep.pages || []) c.lines.push({ who, text: pageText(p) });
      runSteps(rep.do, s, c);
    };
    if (!r) {
      const any = (t.replies || []).find((x) => x.id === rid || x.say === rid);
      return { ok: false, why: `${who}'s talk #${pack.talks[who].indexOf(t)} does not offer "${rid}" now (shown: ${shown.map((x) => x.say).join(' / ') || 'none'})`, apply: any ? (s, c) => run(s, c, any) : null };
    }
    return { ok: true, apply: (s, c) => run(s, c, r) };
  }
  if (kind === 'trigger') {
    const tr = (pack.triggers || []).find((x) => x.id === rest);
    if (!tr) return { ok: false, why: `no trigger "${rest}"` };
    const run = (s, c) => {
      if (tr.once) markUsed(s, tr.id);
      runSteps(tr.do && tr.do.length ? tr.do : (tr.run ? pack.scenes[tr.run] : []), s, c);
      if (tr.approach) c.notes.push(`${castName(tr.approach)} comes up to Rowan`);
    };
    if (!cond(tr.when, st, QUESTS)) return { ok: false, why: `trigger "${rest}": its when (${condText(tr.when)}) does not hold`, apply: run };
    if (tr.once && isUsed(st, tr.id)) return { ok: false, why: `trigger "${rest}" has already run (once)`, apply: null };
    return { ok: true, apply: run };
  }
  if (kind === 'scene') {
    const sc = pack.scenes && pack.scenes[rest];
    if (!sc) return { ok: false, why: `no scene "${rest}"` };
    return { ok: true, apply: (s, c) => runSteps(sc, s, c) };
  }
  return { ok: false, why: `unknown source kind "${kind}"` };
}

// ── the spine ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function loadSpine(ch) {
  const f = ch === CHAPTER && arg('--spine') ? path.resolve(arg('--spine')) : path.join(ROOT, 'story', 'audit', ch + '.json');
  if (!fs.existsSync(f)) { console.error(`no spine file ${f}`); process.exit(2); }
  return { file: f, ...readJson(f) };
}
const spine = loadSpine(CHAPTER);
const broken = [];
// run a chapter's spine from a state; returns [{moment, before, after, ctx}]
function walkSpine(sp, st0, record) {
  let st = st0;
  const out = [];
  for (const mo of sp.moments) {
    const before = clone(st);
    const ctx = newCtx(mo.pick ? [].concat(mo.pick) : []);
    const runs = [].concat(mo.run);
    const why = [];
    for (const spec of runs) {
      const src = source(spec, st, mo.pick);
      if (!src.ok) {
        why.push(`${spec}: ${src.why}`);
        if (record) broken.push({ moment: mo.id, spec, why: src.why });
      }
      if (src.apply) src.apply(st, ctx);
    }
    out.push({ moment: mo, before, after: clone(st), ctx, broken: why });
  }
  return { steps: out, state: st };
}
let st0 = newState(content.game, content.srd.rules);
const preStates = [];
if (spine.after) {   // a later chapter starts where an earlier chapter's spine ends
  const prev = walkSpine(loadSpine(spine.after), st0, false);
  for (const s of prev.steps) preStates.push(s.after);
  st0 = prev.state;
  for (const s of prev.steps) if (s.broken.length) broken.push({ moment: `${spine.after}/${s.moment.id}`, spec: '', why: s.broken.join('; ') });
}
const startState = clone(st0);
const walked = walkSpine(spine, st0, true);
const MOMENTS = [...(spine.after ? [{ moment: { id: 'start', label: `Start of the chapter (the end of ${spine.after}'s spine)` }, before: startState, after: startState, ctx: newCtx(), broken: [] }] : []), ...walked.steps];
const SPINE_STATES = [...preStates, ...MOMENTS.map((m) => m.after)];

// ── setters: who sets what (for threads, chains and the checks) ─────────────────────────────────────────────────────────────
// each source: {kind, who, id, when, steps, once}
const SOURCES = [];
for (const [who, list] of Object.entries(pack.talks || {})) list.forEach((t, i) => {
  SOURCES.push({ kind: 'talk', who, id: `${who}#${i}`, when: t.when, steps: t.do || [] });
  for (const r of t.replies || []) {
    SOURCES.push({ kind: 'reply', who, id: `${who}#${i}/${r.id || r.say}`, when: [].concat(t.when || [], r.when || []), steps: r.do || [], asks: r.id && (r.once || r.then) ? r.id : null });
    if (r.then) SOURCES.push({ kind: 'reply', who, id: `${who}#${i}/${r.id || r.say}/then`, when: [].concat(t.when || [], r.when || []), steps: r.then.do || [] });
  }
});
for (const th of pack.things || []) (th.says || []).forEach((e, i) => SOURCES.push({ kind: 'thing', who: null, id: `${th.id}#${i}`, thing: th.id, when: e.when, steps: [...(e.do || []), ...(e.choice ? [{ choice: e.choice }] : [])], once: e.once ? th.id : null }));
for (const tr of pack.triggers || []) SOURCES.push({ kind: 'trigger', who: null, id: tr.id, when: tr.when, steps: tr.do && tr.do.length ? tr.do : [{ run: tr.run }].filter((x) => x.run), once: tr.once ? tr.id : null });
for (const g of pack.gates || []) if (g.do) SOURCES.push({ kind: 'gate', who: null, id: `gate ${g.map}/${g.exit || g.block}`, when: [`not:${g.until}`], steps: g.do });
SOURCES.push({ kind: 'start', who: null, id: 'start', when: null, steps: pack.start || [] });

// what a script can set: atoms "f:flag", "i:item", "q:quest=stage|done|on", "u:id"; quest advances are kept as "adv:quest"
function setsOf(steps, out = new Set()) {
  for (const s of steps || []) {
    if (!s || typeof s !== 'object') continue;
    const w = Object.keys(s)[0];
    if (w === 'set-flag') out.add('f:' + s['set-flag']);
    else if (w === 'pick') for (const f of s.pick) out.add('f:' + f);   // any one of them, at random (core/effects.js)
    else if (w === 'give') for (const i of s.give) out.add('i:' + i);
    else if (w === 'quest') out.add(s.to === 'advance' ? 'adv:' + s.quest : `q:${s.quest}=${s.to === 'on' ? 0 : 'done'}`);
    else if (w === 'if') { setsOf(s.do, out); setsOf(s.else, out); }
    else if (w === 'choice') for (const b of s.choice) setsOf(b.do, out);
    else if (w === 'run' && pack.scenes && pack.scenes[s.run]) setsOf(pack.scenes[s.run], out);
    else if (w === 'battle') setsOf(s.win, out);
    else if (w === 'open' && s.open === 'loot') { for (const i of (s.with || {}).items || []) out.add('i:' + i); if ((s.with || {}).id) out.add('u:' + s.with.id); }
    else if (w === 'open' && s.open === 'shop') for (const ware of ((content.shops || {})[(s.with || {}).shop] || {}).wares || []) out.add('i:' + (typeof ware === 'string' ? ware : ware.id));
    else if (w === 'cover') out.add('cover:' + s.cover);
  }
  return out;
}
for (const s of SOURCES) { s.sets = setsOf(s.steps); if (s.once) s.sets.add('u:' + s.once); }
const SETTERS = new Map();   // atom -> [source]
for (const s of SOURCES) for (const a of s.sets) { if (!SETTERS.has(a)) SETTERS.set(a, []); SETTERS.get(a).push(s); }
const QMAX = {};
for (const q of Object.keys(QUESTS)) QMAX[q] = QSTEPS[q] ? QSTEPS[q] - 1 : (SETTERS.get('adv:' + q) || []).length;

// ── the conditions' atoms ───────────────────────────────────────────────────────────────────────────────────────────────────────
const whenList = (w) => w == null ? [] : Array.isArray(w) ? w : [w];
function atomOf(c) {   // {thread, neg, p}
  let p;
  try { p = parse(c); } catch { return null; }
  let neg = false;
  while (p.form === 'not') { neg = !neg; p = p.inner; }
  return { p, neg };
}
// the reachable atoms by a moment: what the spine states hold, then whatever an optional source could add, its guard read hopefully
function stateAtoms(st, R) {
  for (const f of st.flags) R.add('f:' + f);
  for (const [i, n] of Object.entries(st.bag || {})) if (n > 0) R.add('i:' + i);
  for (const i of Object.values(st.hero.worn || {})) if (i) R.add('i:' + i);
  for (const [q, v] of Object.entries(st.quests)) R.add(`q:${q}=${v.done ? 'done' : v.stage}`);
  for (const u of st.used) R.add('u:' + u);
  for (const s of (st.seen && st.seen.ids) || []) R.add('s:' + s);
}
function mayHold(when, R) {
  for (const c of whenList(when)) {
    const a = atomOf(c);
    if (!a) return false;
    if (a.neg) continue;   // hopeful: a "not:" may hold
    const p = a.p;
    switch (p.form) {
      case 'flag': if (!R.has('f:' + p.id)) return false; break;
      case 'has': if (!R.has('i:' + p.id)) return false; break;
      case 'used': if (!R.has('u:' + p.id)) return false; break;
      case 'seen': if (!R.has('s:' + p.id)) return false; break;
      case 'done': if (!R.has(`q:${p.id}=done`)) return false; break;
      case 'active': if (![...R].some((x) => x.startsWith(`q:${p.id}=`) && !x.endsWith('=done'))) return false; break;
      case 'stage': { let ok = false; for (let n = p.a; n <= p.b; n++) if (R.has(`q:${p.id}=${n}`)) ok = true; if (!ok) return false; break; }
      case 'chapter': if (!Object.entries(QUESTS).some(([q, d]) => d.kind === 'main' && d.chapter === p.a && [...R].some((x) => x.startsWith(`q:${q}=`) && !x.endsWith('=0')))) return false; break;
      default: break;   // gold, armed, hurt, chapter:<id>: may hold
    }
  }
  return true;
}
function reachable(states) {
  const R = new Set();
  for (const st of states) stateAtoms(st, R);
  for (let round = 0; round < 50; round++) {
    const n = R.size;
    for (const s of SOURCES) {
      if (!mayHold(s.when, R)) continue;
      for (const a of s.sets) {
        if (a.startsWith('adv:')) {
          const q = a.slice(4);
          const range = whenList(s.when).map(atomOf).filter((x) => x && !x.neg && x.p.form === 'stage' && x.p.id === q)[0];
          for (let k = 0; k <= QMAX[q]; k++) if (R.has(`q:${q}=${k}`) && (!range || (k >= range.p.a && k <= range.p.b)) && k + 1 <= QMAX[q]) R.add(`q:${q}=${k + 1}`);
        } else R.add(a);
      }
    }
    if (R.size === n) break;
  }
  return R;
}

// ── threads: the independent events a person's conditions name ─────────────────────────────────────────────────────────────────
// a thread: {key, label, values: [...], get(st) -> value, set(st, v), atom(v) -> reachable atom or null}
const QORDER = (q) => ['off', ...Array.from({ length: QMAX[q] + 1 }, (_, i) => i), 'done'];
function threadFor(p) {
  switch (p.form) {
    case 'flag': {
      const m = /^(looked|got)-(.+)$/.exec(p.id);
      if (m && (pack.flags || []).includes('looked-' + m[2]) || m && SETTERS.has('f:looked-' + m[2])) {
        const x = m[2];
        return { key: 'look:' + x, values: ['none', 'looked', 'got'], order: true,
          get: (s) => s.flags.includes('got-' + x) ? 'got' : s.flags.includes('looked-' + x) ? 'looked' : 'none',
          set: (s, v) => { s.flags = s.flags.filter((f) => f !== 'looked-' + x && f !== 'got-' + x); if (v !== 'none') s.flags.push('looked-' + x); if (v === 'got') s.flags.push('got-' + x); },
          atom: (v) => v === 'none' ? null : v === 'looked' ? 'f:looked-' + x : 'f:got-' + x,
          label: (v) => v === 'none' ? `not looked at ${x}` : v === 'looked' ? `looked-${x}` : `got-${x}` };
      }
      return { key: 'f:' + p.id, values: [false, true], order: true, get: (s) => s.flags.includes(p.id),
        set: (s, v) => { s.flags = s.flags.filter((f) => f !== p.id); if (v) s.flags.push(p.id); },
        atom: (v) => v ? 'f:' + p.id : null, label: (v) => v ? p.id : `not ${p.id}` };
    }
    case 'done': case 'active': case 'stage': {
      const q = p.id;
      // a chapter's main quest moves only along the spines (a later chapter's spine shows its stages), never as a side thread
      if (!QUESTS[q] || QUESTS[q].kind === 'main') return null;
      return { key: 'q:' + q, values: QORDER(q), order: true,
        get: (s) => !s.quests[q] ? 'off' : s.quests[q].done ? 'done' : s.quests[q].stage,
        set: (s, v) => { if (v === 'off') delete s.quests[q]; else if (v === 'done') s.quests[q] = { stage: QMAX[q], done: true }; else s.quests[q] = { stage: v, done: false }; },
        atom: (v) => v === 'off' ? null : `q:${q}=${v}`, label: (v) => v === 'off' ? `${q} not started` : v === 'done' ? `${q} done` : `${q} stage ${v}` };
    }
    case 'has': {
      const i = p.id;
      const taken = SOURCES.some((s) => JSON.stringify(s.steps).includes(`"take":[`) && JSON.stringify(s.steps).includes(`"${i}"`));
      return { key: 'i:' + i, values: [false, true], order: !taken, get: (s) => (s.bag[i] || 0) > 0,
        set: (s, v) => { if (v) s.bag[i] = 1; else delete s.bag[i]; }, atom: (v) => v ? 'i:' + i : null, label: (v) => v ? `has ${i}` : `no ${i}` };
    }
    case 'used': case 'seen': {
      const k = p.form === 'used' ? 'u:' : 's:';
      return { key: k + p.id, values: [false, true], order: true,
        get: (s) => p.form === 'used' ? s.used.includes(p.id) : !!(s.seen.ids || []).includes(p.id),
        set: (s, v) => { if (p.form === 'used') { s.used = s.used.filter((x) => x !== p.id); if (v) s.used.push(p.id); } else { s.seen.ids = (s.seen.ids || []).filter((x) => x !== p.id); if (v) s.seen.ids.push(p.id); } },
        atom: (v) => v ? k + p.id : null, label: (v) => v ? `${p.form}:${p.id}` : `not ${p.form}:${p.id}` };
    }
    case 'hurt':
      return { key: 'hurt', values: [false, true], order: false, get: (s) => s.hero.hp != null && cond('hurt', s, QUESTS),
        set: (s, v) => { s.hero.hp = v ? 1 : null; }, atom: () => null, label: (v) => v ? 'hurt' : 'not hurt' };
    case 'armed':
      return { key: 'armed', values: [false, true], order: false, get: (s) => !!s.hero.worn.weapon,
        set: (s, v) => { if (v) { s.hero.worn.weapon = s.hero.worn.weapon || 'rapier'; } else delete s.hero.worn.weapon; }, atom: (v) => v ? 'i:rapier' : null, label: (v) => v ? 'armed' : 'not armed' };
    case 'gold':
      return { key: 'gold:' + p.a, values: [false, true], order: false, get: (s) => s.gold >= p.a,
        set: (s, v) => { if (v && s.gold < p.a) s.gold = p.a; if (!v && s.gold >= p.a) s.gold = p.a - 1; }, atom: () => null, label: (v) => v ? `${p.a}+ gold` : `under ${p.a} gold` };
    default: return null;   // chapter-N, chapter:<id>: they follow the quests
  }
}
// a thread the spine itself still moves after moment k varies only through the spine (its later moments show it)
function spineMoves(th, k) {
  const vals = new Set(SPINE_STATES.slice(k).map((s) => JSON.stringify(th.get(s))));
  return vals.size > 1;
}
// a flag only this person's own talks and replies set (an asked- chain, a once-talk's mark): not a thread
function ownFlag(who, f) {
  const set = SETTERS.get('f:' + f) || [];
  return set.length > 0 && set.every((s) => (s.kind === 'talk' || s.kind === 'reply') && s.who === who);
}
const THREADS_OF = new Map();
function threadsOf(who) {
  if (THREADS_OF.has(who)) return THREADS_OF.get(who);
  const seen = new Map();
  for (const t of pack.talks[who] || []) {
    const conds = [...whenList(t.when)];
    for (const r of t.replies || []) conds.push(...whenList(r.when));
    for (const c of conds) {
      const a = atomOf(c);
      if (!a) continue;
      if (a.p.form === 'flag' && ownFlag(who, a.p.id) && !/^(looked|got)-/.test(a.p.id)) continue;
      const th = threadFor(a.p);
      if (th && !seen.has(th.key)) seen.set(th.key, th);
    }
  }
  const out = [...seen.values()];
  THREADS_OF.set(who, out);
  return out;
}

// ── what a person shows on a state ──────────────────────────────────────────────────────────────────────────────────────────────
const shownKey = (r) => r.id ? r.id + (r.say ? '|' + r.say : '') : r.say;
function look(who, st) {
  const t = talkFor(pack, who, st);
  if (!t) return { talk: null, idx: -1, shown: [], key: 'none' };
  const idx = pack.talks[who].indexOf(t);
  const shown = t.turn ? [] : repliesFor(t, st, QUESTS);
  return { talk: t, idx, shown, key: idx + '|' + shown.map(shownKey).join('\u0001') };
}
// everything explored, for the checks: talk keys chosen/held, replies shown
const EXPLORED = { chosen: new Set(), held: new Map(), shown: new Set(), opens: [] };
function note(who, st, res, where) {
  if (res.talk) EXPLORED.chosen.add(who + '#' + res.idx);
  (pack.talks[who] || []).forEach((t, i) => { if (cond(t.when, st, QUESTS) && !EXPLORED.held.has(who + '#' + i)) EXPLORED.held.set(who + '#' + i, where); });
  for (const r of res.shown) EXPLORED.shown.add(who + '/' + shownKey(r));
}

// a talk's conversation chain: pick each reply that is not a leave in turn, as long as something new shows
function chainOf(who, st, talk) {
  const s = clone(st);
  const steps = [];
  const picked = new Set();
  let shown = repliesFor(talk, s, QUESTS);
  for (let n = 0; n < 24; n++) {
    const next = shown.find((r) => !r.leave && !picked.has(r));
    if (!next) break;
    picked.add(next);
    const ctx = newCtx();
    if (typeof next.id === 'string' && (next.once || next.then)) markAsked(s, next.id);
    runSteps(next.do, s, ctx);
    const after = repliesFor(talk, s, QUESTS);
    const added = after.filter((r) => !shown.includes(r));
    const gone = shown.filter((r) => !after.includes(r));
    for (const r of after) EXPLORED.shown.add(who + '/' + shownKey(r));
    steps.push({ pick: next.say, added: added.map((r) => r.say + (shown.some((x) => x.then === r) ? ' (its follow-up)' : '')), gone: gone.map((r) => r.say), count: after.length });
    shown = after;
  }
  // the talk the next visit opens, once every question above is asked
  const nt = talkFor(pack, who, s);
  if (nt) note(who, s, look(who, s), 'after asking');
  // a leave reply with a do (Hollis's "Sit down") may change the next visit
  const leaves = [];
  for (const r of shown.filter((x) => x.leave && x.do)) {
    const s2 = clone(s);
    runSteps(r.do, s2, newCtx());
    const lt = talkFor(pack, who, s2);
    if (lt) note(who, s2, look(who, s2), `after "${r.say}"`);
    if (lt && lt !== talk) leaves.push({ say: r.say, next: pack.talks[who].indexOf(lt) });
  }
  return { steps, next: nt && nt !== talk ? pack.talks[who].indexOf(nt) : null, leaves, end: s };
}
// a talk with a `do` and no replies: what it opens next time
function nextTalks(who, st, talk, keep) {
  const out = [];
  let s = clone(st), t = talk;
  for (let n = 0; n < 5 && t && !t.turn && !(t.replies && t.replies.length) && t.do; n++) {
    runSteps(t.do, s, newCtx());
    if (keep) keep(s);
    const nt = talkFor(pack, who, s);
    if (nt) note(who, s, look(who, s), 'after talk #' + pack.talks[who].indexOf(t));
    if (!nt || nt === t) break;
    out.push(pack.talks[who].indexOf(nt));
    t = nt;
  }
  return out;
}

// the flags of each pick (one of a list, at random): flag -> its list
const PICKED = new Map();
(function walk(o) {
  if (Array.isArray(o)) { o.forEach(walk); return; }
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o.pick)) for (const f of o.pick) PICKED.set(f, o.pick);
  Object.values(o).forEach(walk);
})(pack);

// all value combinations of the threads, each forward of the baseline and reachable by then; or one thread at a time when many
function variantStates(who, base, R, k) {
  const ths = threadsOf(who).filter((th) => !spineMoves(th, k));
  const opts = ths.map((th) => {
    const b = th.get(base);
    const bi = th.values.findIndex((v) => JSON.stringify(v) === JSON.stringify(b));
    const vals = th.values.filter((v, i) => {
      if (JSON.stringify(v) === JSON.stringify(b)) return false;
      if (th.order && i < bi) return false;
      const a = th.atom(v);
      if (a === null) return th.key === 'hurt' || th.key === 'armed' && R.has('i:rapier') || th.key.startsWith('gold:') || !th.order;
      return R.has(a);
    });
    return { th, base: b, vals };
  }).filter((o) => o.vals.length);
  const combos = [];
  const total = opts.reduce((n, o) => n * (o.vals.length + 1), 1);
  if (total <= 256) {
    const rec = (i, chosen) => {
      if (i === opts.length) { if (chosen.length) combos.push(chosen); return; }
      rec(i + 1, chosen);
      for (const v of opts[i].vals) rec(i + 1, [...chosen, { th: opts[i].th, v }]);
    };
    rec(0, []);
  } else {   // too many to try all: each thread alone, and each pair
    for (const [i, o] of opts.entries()) for (const v of o.vals) {
      combos.push([{ th: o.th, v }]);
      for (const o2 of opts.slice(i + 1)) for (const v2 of o2.vals) combos.push([{ th: o.th, v }, { th: o2.th, v: v2 }]);
    }
  }
  return combos.map((c) => {
    const s = clone(base);
    for (const { th, v } of c) th.set(s, v);
    // a pick's flags exclude each other (core/effects.js: one of the list): a flag the combination turns on turns its group's others off
    for (const f of [...(s.flags || [])]) {
      const g = PICKED.get(f);
      if (g && c.some(({ th, v }) => th.atom && th.atom(v) === 'f:' + f)) s.flags = s.flags.filter((x) => x === f || !g.includes(x));
    }
    return { state: s, label: c.map(({ th, v }) => th.label(v)), size: c.length, keep: (x) => { for (const { th, v } of c) if (!th.order) th.set(x, v); } };
  });
}

const CHECK8 = new Set();
function namesIn(text) {
  const out = [];
  const lower = ' ' + text.toLowerCase() + ' ';
  for (const n of NAMES) if (n.re.test(lower)) out.push(n);
  return out;
}
let NAMES;
{
  NAMES = [];
  const word = (w) => new RegExp('[^a-z]' + w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^a-z]');
  for (const [id, p] of Object.entries(content.cast.people || {})) {
    if (/^(Risen|Thornreach Dead|Choir Acolyte)$/.test(p.name)) continue;
    const parts = p.name.replace(/^(The|Old|Elder|Brother) /, '').split(' ');
    NAMES.push({ kind: 'person', id, name: p.name, re: word(parts[0]) });
  }
  for (const it of (readJson(path.join(CONTENT, content.game.files.items)).list || [])) if (it.name) NAMES.push({ kind: 'item', id: it.id, name: it.name, re: word(it.name.replace(/^The /, '')) });
  for (const [id, q] of Object.entries(QUESTS)) if (q.name) NAMES.push({ kind: 'quest', id, name: q.name, re: word(q.name) });
}

// ── walking the moments ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const PEOPLE = [...new Set([...Object.keys(pack.talks || {}), ...(pack.places || []).map((p) => p.who)])];
function whereAll(st) {
  const at = {};
  for (const map of content.game.maps) for (const p of placesOn(pack, map, st)) at[p.who] = `${map}#${p.spot}`;
  return at;
}
function diffState(a, b) {
  const out = [];
  const fa = new Set(a.flags), fb = new Set(b.flags);
  const fl = [...fb].filter((f) => !fa.has(f));
  if (fl.length) out.push('flags +' + fl.join(', +'));
  for (const q of new Set([...Object.keys(a.quests), ...Object.keys(b.quests)])) {
    const va = a.quests[q] ? (a.quests[q].done ? 'done' : 'stage ' + a.quests[q].stage) : 'off';
    const vb = b.quests[q] ? (b.quests[q].done ? 'done' : 'stage ' + b.quests[q].stage) : 'off';
    if (va !== vb) out.push(`${q}: ${va} -> ${vb}`);
  }
  const items = new Set([...Object.keys(a.bag), ...Object.keys(b.bag)]);
  const bag = [];
  for (const i of items) { const d = (b.bag[i] || 0) - (a.bag[i] || 0); if (d) bag.push((d > 0 ? '+' : '') + d + ' ' + i); }
  if (bag.length) out.push('bag ' + bag.join(', '));
  if (b.gold !== a.gold) out.push(`gold ${a.gold} -> ${b.gold}`);
  return out;
}
function saveCheck(name, st) {
  if (!name) return null;
  const f = [path.join(ROOT, 'tests', 'saves', name + '.json'), path.join(ROOT, 'tests', 'saves-1', name + '.json')].find((p) => fs.existsSync(p));
  if (!f) return { name, missing: true };
  const sv = readJson(f);
  const qd = [];
  for (const q of new Set([...Object.keys(sv.quests || {}), ...Object.keys(st.quests)])) {
    const a = st.quests[q] ? (st.quests[q].done ? 'done' : st.quests[q].stage) : 'off';
    const b = sv.quests[q] ? (sv.quests[q].done ? 'done' : sv.quests[q].stage) : 'off';
    if (a !== b) qd.push(`${q} ${a} here, ${b} in the save`);
  }
  const onlyHere = st.flags.filter((x) => !(sv.flags || []).includes(x));
  const onlySave = (sv.flags || []).filter((x) => !st.flags.includes(x));
  return { name, file: path.relative(ROOT, f), quests: qd, onlyHere, onlySave, agrees: qd.length === 0 && onlyHere.length === 0 };
}

const findings = [];
const addF = (check, where, text, level = 'finding') => findings.push({ check, where, text, level });
const prevLines = new Map();
const metPeople = new Set();
const RESULTS = [];
const allStatesSoFar = [...preStates];
for (const [mi, M] of MOMENTS.entries()) {
  const st = M.after;
  allStatesSoFar.push(st);
  const R = reachable(allStatesSoFar);
  const at = whereAll(st);
  const persons = [];
  for (const who of PEOPLE) if (at[who] && talkFor(pack, who, st)) metPeople.add(who);
  for (const who of PEOPLE) {
    if (!at[who]) continue;
    const base = look(who, st);
    note(who, st, base, M.moment.id);
    if (!base.talk) { addF(2, `${M.moment.id} / ${who}`, `${castName(who)} stands at ${at[who]} with no talk whose when holds`); persons.push({ who, at: at[who], none: true }); continue; }
    metPeople.add(who);
    // variants, grouped by what the player sees
    const groups = new Map();
    for (const v of variantStates(who, st, R, preStates.length + mi)) {
      const res = look(who, v.state);
      note(who, v.state, res, `${M.moment.id} if ${v.label.join(' + ')}`);
      if (res.key === base.key) continue;
      const g = groups.get(res.key);
      if (!g) groups.set(res.key, { res, labels: [v.label], size: v.size, state: v.state, keep: v.keep });
      else if (v.size < g.size) { g.labels = [v.label]; g.size = v.size; g.state = v.state; g.keep = v.keep; }
      else if (v.size === g.size) g.labels.push(v.label);
    }
    const variants = [...groups.values()].sort((a, b) => a.size - b.size || a.res.idx - b.res.idx);
    const view = (res, s, keep) => {
      const t = res.talk;
      if (!t) return { idx: -1, talk: null, shown: [], chain: null, next: [], own: true };
      const ch = t.replies && t.replies.length && !t.turn ? chainOf(who, s, t) : null;
      return { idx: res.idx, talk: t, shown: res.shown, chain: ch, next: t.replies && t.replies.length ? [] : nextTalks(who, s, t, keep), own: isOwnTalk(who, t) };
    };
    const P = { who, at: at[who], base: view(base, st), variants: variants.map((g) => ({ labels: g.labels, ...view(g.res, g.state, g.keep) })) };
    // check 1: more replies than the box holds, when the talk opens
    for (const v of P.variants) if (!v.talk) addF(2, `${M.moment.id} / ${who}`, `${castName(who)} stands at ${at[who]} with no talk whose when holds, if ${v.labels.map((l) => l.join(' + ')).join(' or ')}`);
    for (const [vi, v] of [P.base, ...P.variants].entries()) if (v.shown.length > REPLIES_MAX) {
      const text = `${castName(who)}'s talk #${v.idx} opens with ${v.shown.length} replies (the box shows ${REPLIES_MAX}, the rest scroll)${vi ? ' if ' + v.labels.map((l) => l.join(' + ')).join(' or ') : ''}: ${v.shown.map((r) => r.say).join(' / ')}`;
      const f = findings.find((x) => x.check === 1 && x.text === text);
      if (f) f.moments.push(M.moment.id); else { addF(1, who, text); findings[findings.length - 1].moments = [M.moment.id]; }
    }
    // the lines this person shows now, and the change since the moment before
    const lines = new Set(linesOfTalk(P.base.talk, P.base.shown).map((l) => l.text));
    const prev = prevLines.get(who) || new Set();
    P.delta = { added: [...lines].filter((l) => !prev.has(l)), gone: [...prev].filter((l) => !lines.has(l)) };
    prevLines.set(who, lines);
    // check 8: a line naming what the player has not met yet
    for (const v of [P.base, ...P.variants]) for (const l of linesOfTalk(v.talk, v.shown)) for (const nm of namesIn(l.text)) {
      if (nm.kind === 'person' && (nm.id === who || metPeople.has(nm.id) || Object.entries(at).some(([w]) => w === nm.id && w === who))) continue;
      if (nm.kind === 'item' && SPINE_STATES.slice(0, preStates.length + mi + 1).some((s) => (s.bag[nm.id] || 0) > 0)) continue;
      if (nm.kind === 'item' && v !== P.base) continue;
      if (nm.kind === 'quest' && SPINE_STATES.slice(0, preStates.length + mi + 1).some((s) => s.quests[nm.id] && (s.quests[nm.id].stage > 0 || s.quests[nm.id].done))) continue;
      const key = `${who}|${nm.id}|${l.text}`;
      if (CHECK8.has(key)) continue;
      CHECK8.add(key);
      addF(8, `${M.moment.id} / ${who}`, `${castName(who)} names ${nm.kind} "${nm.name}" before the player has ${nm.kind === 'person' ? 'met them' : nm.kind === 'item' ? 'had it' : 'been given it'}: "${l.text}"`, 'to check');
    }
    persons.push(P);
  }
  for (const who of PEOPLE) if (!at[who]) prevLines.delete(who);
  const save = saveCheck(M.moment.save, st);
  RESULTS.push({ M, at, persons, changes: diffState(M.before, st), save });
}

function linesOfTalk(t, shown) {
  const out = [];
  if (!t) return out;
  for (const p of t.greet || []) out.push({ text: pageText(p), kind: 'greet' });
  out.push(...scriptLines(t.do).map((l) => ({ ...l, kind: 'do' })));
  for (const r of shown || []) {
    for (const p of r.pages || []) out.push({ text: pageText(p), kind: 'reply' });
    out.push(...scriptLines(r.do).map((l) => ({ ...l, kind: 'reply-do' })));
  }
  return out;
}
// ── the static checks ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const ownList = (who) => (pack.talks[who] || []).map((t, i) => ({ t, i })).filter(({ t }) => isOwnTalk(who, t));
const ALL_FLAGS_SET = new Set([...SETTERS.keys()].filter((a) => a.startsWith('f:')).map((a) => a.slice(2)));
const ITEMS_GIVEN = new Set([...SETTERS.keys()].filter((a) => a.startsWith('i:')).map((a) => a.slice(2)));
for (const st of SPINE_STATES) for (const i of Object.keys(st.bag)) ITEMS_GIVEN.add(i);
function neverHolds(when) {
  const why = [];
  const atoms = whenList(when).map((c) => ({ c, a: atomOf(c) }));
  for (const { c, a } of atoms) {
    if (!a) { why.push(`"${c}" is not a condition`); continue; }
    const p = a.p;
    if (!a.neg && p.form === 'flag' && !ALL_FLAGS_SET.has(p.id)) why.push(`nothing sets the flag "${p.id}"`);
    if (!a.neg && p.form === 'has' && !ITEMS_GIVEN.has(p.id)) why.push(`nothing gives "${p.id}"`);
    if (p.form === 'stage' && !QUESTS[p.id]) why.push(`no quest "${p.id}"`);
    if (!a.neg && p.form === 'stage' && QUESTS[p.id] && p.a > QMAX[p.id]) why.push(`${p.id} has stages 0..${QMAX[p.id]}, not ${p.a}`);
  }
  const pos = atoms.filter((x) => x.a && !x.a.neg).map((x) => x.a.p);
  for (const s of pos.filter((p) => p.form === 'stage')) if (pos.some((p) => p.form === 'done' && p.id === s.id)) why.push(`stage:${s.id} and done:${s.id} together (a stage is false once done)`);
  const posText = new Set(atoms.filter((x) => x.a && !x.a.neg).map((x) => x.c.replace(/^not:/, '')));
  for (const x of atoms) if (x.a && x.a.neg && posText.has(x.c.replace(/^not:/, ''))) why.push(`"${x.c}" and its opposite together`);
  return why;
}
for (const who of Object.keys(pack.talks || {})) {
  const own = ownList(who);
  if (!own.length) continue;
  // check 2: a talk for someone who stands nowhere
  if (!(pack.places || []).some((p) => p.who === who)) addF(2, who, `${castName(who)} has talks but no place entry: they stand nowhere`);
  else if (!RESULTS.some((r) => r.at[who])) addF(2, who, `${castName(who)} has talks but stands on no map at any moment of the spine`, 'to check');
  const ids = new Map();
  for (const { t, i } of own) {
    const src = whereIs(pageText((t.greet || [])[0] || ''));
    // check 3: a when that can never hold
    for (const w of neverHolds(t.when)) addF(3, `${who} #${i}`, `talk #${i} (when ${condText(t.when)}) can never open: ${w}${src ? ' [' + src + ']' : ''}`);
    // check 5: shadowed by an earlier talk that is always true when it is
    for (let j = 0; j < i; j++) {
      const e = pack.talks[who][j];
      if (implies(t.when, e.when)) { addF(5, `${who} #${i}`, `talk #${i} (when ${condText(t.when)}) is shadowed by talk #${j} (when ${condText(e.when)}): whenever #${i} holds, #${j} does too${src ? ' [' + src + ']' : ''}`); break; }
    }
    if (!EXPLORED.chosen.has(who + '#' + i) && !neverHolds(t.when).length && !RESULTS.some((r) => r.persons.some((p) => p.who === who && p.base && [p.base, ...p.variants].some((v) => v.idx === i)))) {
      const held = EXPLORED.held.get(who + '#' + i);
      addF(5, `${who} #${i}`, held ? `talk #${i} (when ${condText(t.when)}) never opened in the states tried; its when held at "${held}" but an earlier talk came first` : `talk #${i} (when ${condText(t.when)}) never opened in the states tried (its when never held on the spine or its threads)${src ? ' [' + src + ']' : ''}`, 'to check');
    }
    for (const r of t.replies || []) {
      for (const w of neverHolds(r.when)) addF(3, `${who} #${i} / ${r.say}`, `reply "${r.say}" (when ${condText(r.when)}) can never show: ${w}`);
      // check 4: a once reply never reachable
      if (r.once && !EXPLORED.shown.has(who + '/' + shownKey(r))) addF(4, `${who} #${i} / ${r.say}`, `once reply "${r.say}"${r.id ? ' (' + r.id + ')' : ''} never showed in any state tried${EXPLORED.chosen.has(who + '#' + i) ? '' : ' (its talk #' + i + ' never opened)'}`, neverHolds(r.when).length ? 'finding' : 'to check');
      if (r.once && !r.id) addF(9, `${who} #${i} / ${r.say}`, `reply "${r.say}" is once but has no id: it can never be marked asked, so it never goes`);
      // check 9: a then-reply with no id, a reply id used twice
      if (r.then && !r.id) addF(9, `${who} #${i} / ${r.say}`, `reply "${r.say}" has a then but no id: its follow-up never shows`);
      if (r.id) {
        const sig = JSON.stringify({ say: r.say, pages: r.pages, do: r.do, then: r.then });
        const prev = ids.get(r.id);
        if (prev && prev.talk === i) addF(9, `${who} #${i} / ${r.say}`, `reply id "${r.id}" is used twice in talk #${i}`);
        else if (prev && prev.sig !== sig) addF(9, `${who} #${i} / ${r.say}`, `reply id "${r.id}" is used for different replies (talk #${prev.talk} "${prev.say}" and talk #${i} "${r.say}"): asking one hides the other`);
        if (!prev) ids.set(r.id, { talk: i, sig, say: r.say });
      }
    }
  }
}
// a reply id shared across people
{
  const byId = new Map();
  for (const [who, list] of Object.entries(pack.talks || {})) for (const t of list) for (const r of t.replies || []) if (r.id) { if (!byId.has(r.id)) byId.set(r.id, new Set()); byId.get(r.id).add(who); }
  for (const [id, whos] of byId) if (whos.size > 1) addF(9, id, `reply id "${id}" is used by ${[...whos].join(' and ')}`);
}
// is `a` (a when) always true when `b`... no: does `later` imply `earlier`? (every atom of `earlier` is entailed by `later`)
function implies(later, earlier) {
  const L = whenList(later).map(atomOf), E = whenList(earlier).map(atomOf);
  if (L.some((x) => !x) || E.some((x) => !x)) return false;
  return E.every((e) => L.some((l) => entails(l, e)));
}
function entails(l, e) {
  if (l.neg !== e.neg) {
    // stage:q:a-b entails not:done:q and not:stage outside it
    if (!l.neg && e.neg && l.p.form === 'stage' && e.p.form === 'done' && e.p.id === l.p.id) return true;
    if (!l.neg && e.neg && l.p.form === 'stage' && e.p.form === 'stage' && e.p.id === l.p.id) return e.p.b < l.p.a || e.p.a > l.p.b;
    return false;
  }
  const a = l.p, b = e.p;
  if (!l.neg) {
    if (a.form === 'stage' && b.form === 'stage') return a.id === b.id && a.a >= b.a && a.b <= b.b;
    if (a.form === 'stage' && b.form === 'active') return a.id === b.id;
    if (a.form === 'gold' && b.form === 'gold') return a.a >= b.a;
  }
  return JSON.stringify(a) === JSON.stringify(b);
}
// check 6: a quest stage nothing reaches, a quest started never finished
{
  const RALL = reachable([...SPINE_STATES]);
  for (const q of ownQuests) {
    const started = SETTERS.has(`q:${q}=0`) || SETTERS.has('adv:' + q) || SPINE_STATES.some((s) => s.quests[q]);
    if (!started) { addF(6, q, `quest ${q} ("${QUESTS[q].name}") is never started: nothing turns it on`); continue; }
    if (!SETTERS.has(`q:${q}=done`)) addF(6, q, `quest ${q} ("${QUESTS[q].name}") is started but nothing finishes it`);
    else if (!RALL.has(`q:${q}=done`)) addF(6, q, `quest ${q} ("${QUESTS[q].name}") is started but its finish is never reachable`);
    for (let k = 1; k <= QMAX[q]; k++) if (!RALL.has(`q:${q}=${k}`)) addF(6, q, `quest ${q} stage ${k} is never reached`);
    // a stage a condition names beyond what anything reaches
    const named = new Set();
    for (const s of SOURCES) for (const c of whenList(s.when)) { const a = atomOf(c); if (a && a.p.form === 'stage' && a.p.id === q) for (let k = a.p.a; k <= a.p.b; k++) named.add(k); }
    for (const k of named) if (k > QMAX[q]) addF(6, q, `a condition names ${q} stage ${k}; the quest's stages are 0..${QMAX[q]}`);
  }
  const end = SPINE_STATES[SPINE_STATES.length - 1];
  for (const q of ownQuests) if (end.quests[q] && !end.quests[q].done) addF(6, q, `quest ${q} ("${QUESTS[q].name}") is still open when the chapter's spine ends (stage ${end.quests[q].stage})`, 'to check');
}
// check 7: the same line twice (one route or across speakers): every line the chapter's own talks can show
{
  const seenLine = new Map();   // text -> [{where, sig}]
  var COPIES = new Map();   // a reply with no id copied word for word into several talks (seen once per visit of each)
  const put = (text, where, sig) => {
    const t = norm(text);
    if (t.length < 12) return;
    if (!seenLine.has(t)) seenLine.set(t, []);
    const arr = seenLine.get(t);
    if (!arr.some((x) => x.sig === sig)) arr.push({ where, sig });
  };
  for (const who of Object.keys(pack.talks || {})) for (const { t, i } of ownList(who)) {
    (t.greet || []).forEach((p) => put(pageText(p), `${who} #${i} greeting`, `${who}#${i}`));
    for (const l of scriptLines(t.do)) put(l.text, `${who} #${i} (${l.who ? castName(l.who) : 'narration'})`, `${who}#${i}`);
    for (const r of t.replies || []) {
      const rs = r.id ? `reply:${r.id}` : `${who}/${r.say}/${JSON.stringify(r.pages || [])}/${JSON.stringify(r.do || [])}`;
      if (!r.id && (r.pages || []).length) { const k = `${who}/${r.say}/${JSON.stringify(r.pages)}`; if (!COPIES.has(k)) COPIES.set(k, { who, say: r.say, page: pageText(r.pages[0]), talks: [] }); COPIES.get(k).talks.push(i); }
      for (const p of r.pages || []) put(pageText(p), `${who} #${i} "${r.say}"`, rs);
      for (const l of scriptLines(r.do)) put(l.text, `${who} #${i} "${r.say}" (${l.who ? castName(l.who) : 'narration'})`, rs);
      if (r.then) for (const p of r.then.pages || []) put(pageText(p), `${who} #${i} "${r.then.say}" (follow-up)`, rs + '/then');
    }
  }
  for (const c of COPIES.values()) if (c.talks.length > 1) addF(7, `${c.who} #${c.talks.join(', #')} / ${c.say}`, `${castName(c.who)}'s "${c.say}" answers the same in talks ${c.talks.map((i) => `#${i} (when ${condText(pack.talks[c.who][i].when)})`).join(', ')}: "${c.page}"`, 'to check');
  // lines that repeat in the same places (a told story copied into three replies) make one finding
  const byPlaces = new Map();
  for (const [t, arr] of seenLine) if (arr.length > 1) {
    const k = arr.map((x) => x.where).join('; ');
    if (!byPlaces.has(k)) byPlaces.set(k, { arr, texts: [] });
    byPlaces.get(k).texts.push(t);
  }
  const cut = (t) => t.length > 110 ? t.slice(0, 107) + '...' : t;
  for (const { arr, texts } of byPlaces.values()) addF(7, arr[0].where, `${texts.length > 1 ? texts.length + ' lines, from ' : ''}"${cut(texts[0])}"${texts.length > 1 ? ' to "' + cut(texts[texts.length - 1]) + '",' : ''} ${texts.length > 1 ? 'are' : 'is'} in ${arr.length} places: ${arr.map((x) => x.where).join('; ')}${whereIs(texts[0]) ? ' [' + whereIs(texts[0]) + ']' : ''}`);
}

// ── the report ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const CHECKS = {
  1: 'More replies than the talk box holds when a talk opens',
  2: 'A person placed with no talk, or a talk for someone nowhere',
  3: 'A when that can never hold',
  4: 'A once reply never reachable',
  5: 'A talk shadowed by an earlier talk',
  6: 'A quest stage nothing reaches, a quest never finished',
  7: 'The same line twice',
  8: 'A line naming what the player has not met yet',
  9: 'A then-reply with no id, a reply id used twice',
};
for (const b of broken) addF(0, b.moment, `spine broken at "${b.moment}": ${b.spec} - ${b.why}`);

function talkBlock(who, v, md, prevIdx) {
  const t = v.talk;
  const L = [];
  const src = whereIs(pageText((t.greet || [])[0] || ''));
  L.push(md.talkHead(`talk #${v.idx}`, condText(t.when), src, v.own));
  if (t.turn) {
    L.push(md.para('A different line each time (rotation):'));
    L.push(md.list((t.greet || []).map((p, i) => `${i + 1}. ${md.q(pageText(p))}`)));
  } else {
    L.push(md.list((t.greet || []).map((p) => md.q(pageText(p)))));
    if (t.do && t.do.length) {
      const tags = scriptTags(t.do), ls = scriptLines(t.do);
      L.push(md.para(`Then: ${tags.join('; ') || 'nothing'}`));
      if (ls.length) L.push(md.list(ls.map((l) => `${l.cond ? md.tag('if ' + l.cond) + ' ' : ''}${md.who(l.who)}${md.q(l.text)}`)));
    }
    if (v.next && v.next.length) L.push(md.para(`Next time: ${v.next.map((n) => `talk #${n} (when ${condText(pack.talks[who][n].when)})`).join(', then ')}`));
  }
  if (v.shown && v.shown.length) {
    L.push(md.para(`Replies (${v.shown.length}${v.shown.length > REPLIES_MAX ? ', more than the box holds: it scrolls' : ''}):`));
    L.push(md.list(v.shown.map((r) => {
      const tags = [];
      if (r.once) tags.push('once');
      if (r.then) tags.push(`then "${r.then.say}"`);
      if (r.leave) tags.push('leave');
      if (r.id && !r.once && !r.then) tags.push('id ' + r.id);
      if (!r.id && !r.leave && t.replies && !t.replies.includes(r)) tags.push('follow-up');
      if (r.when) tags.push('when ' + condText(r.when));
      const dt = scriptTags(r.do);
      if (dt.length) tags.push('do: ' + dt.join(', '));
      const sub = [...(r.pages || []).map((p) => md.q(pageText(p))), ...scriptLines(r.do).map((l) => `${l.cond ? md.tag('if ' + l.cond) + ' ' : ''}${md.who(l.who)}${md.q(l.text)}`)];
      if (r.then) sub.push(`(after asking, it becomes "${r.then.say}": ${(r.then.pages || []).map((p) => md.q(pageText(p))).join(' ')})`);
      return md.reply(r.say, tags, sub);
    })));
  }
  if (v.chain && v.chain.steps.length) {
    L.push(md.para('Asking in turn (the conversation chain):'));
    L.push(md.list(v.chain.steps.map((s) => `${md.q(s.pick, true)}${s.added.length ? ' - shows ' + s.added.map((x) => md.q(x, true)).join(', ') : ''}${s.gone.length ? ' - gone: ' + s.gone.map((x) => md.q(x, true)).join(', ') : ''} (${s.count} left)`)));
    if (v.chain.next !== null) L.push(md.para(`After the chain, the next visit opens talk #${v.chain.next} (when ${condText(pack.talks[who][v.chain.next].when)}).`));
  }
  if (v.chain && v.chain.leaves.length) L.push(md.para(v.chain.leaves.map((x) => `After ${md.q(x.say, true)}, the next visit opens talk #${x.next} (when ${condText(pack.talks[who][x.next].when)}).`).join(' ')));
  return L.join('\n');
}

function render(md) {
  const out = [];
  const byCheck = (n) => findings.filter((f) => f.check === n);
  out.push(md.h(1, `Talk audit: chapter ${CHAPTER} (${OWN.title && OWN.title.text ? OWN.title.text : (typeof OWN.title === 'string' ? OWN.title : packMeta.file)})`));
  out.push(md.para(`Spine: ${path.relative(ROOT, spine.file)}${spine.after ? ` (after ${spine.after}'s spine)` : ''}; ${MOMENTS.length - 1} moments. Game folder: ${path.relative(ROOT, CONTENT) || '.'}. Made ${new Date().toISOString().slice(0, 16).replace('T', ' ')} by tools/story/audit.mjs.`));
  out.push(md.para(broken.length ? md.bad(`SPINE BROKEN: ${broken.length} moment(s) could not run their source (the report goes on, forcing their effects).`) : md.good('The spine holds: every moment\'s source was reachable when its turn came.')));
  out.push(md.h(2, 'Summary of the checks'));
  out.push(md.table(['Check', 'What', 'Findings', 'To check'], [
    ...(broken.length ? [['0', 'Spine broken', String(byCheck(0).length), '0']] : []),
    ...Object.entries(CHECKS).map(([n, w]) => [n, w, String(byCheck(+n).filter((f) => f.level === 'finding').length), String(byCheck(+n).filter((f) => f.level !== 'finding').length)])]));
  for (const n of [0, ...Object.keys(CHECKS).map(Number)]) {
    const fs_ = byCheck(n);
    if (!fs_.length) continue;
    out.push(md.h(3, n ? `${n}. ${CHECKS[n]}` : '0. Spine broken'));
    out.push(md.list(fs_.map((f) => `${f.level === "finding" ? "" : md.tag("to check") + " "}${md.esc(f.where)}: ${md.esc(f.text)}${f.moments ? md.esc(" (at " + f.moments.join(", ") + ")") : ""}`)));
  }
  out.push(md.h(2, 'The moments'));
  out.push(md.list(RESULTS.map((r, i) => md.link(`m-${r.M.moment.id}`, `${i}. ${r.M.moment.label || r.M.moment.id}`) + (r.M.broken.length ? ' ' + md.bad('broken') : ''))));
  for (const [i, r] of RESULTS.entries()) {
    const mo = r.M.moment;
    out.push(md.h(2, `${i}. ${mo.label || mo.id}`, `m-${mo.id}`));
    const head = [];
    if (mo.run) head.push(`Source: ${[].concat(mo.run).map((x) => md.code(x)).join(', ')}`);
    if (r.M.broken.length) head.push(md.bad('Spine broken: ' + r.M.broken.join('; ')));
    if (r.changes.length) head.push('What changed: ' + md.esc(r.changes.join('; ')));
    const ctx = r.M.ctx;
    if (ctx.notes.length) head.push('On the way: ' + md.esc(ctx.notes.join('; ')));
    if (ctx.errors.length) head.push(md.bad('Errors: ' + ctx.errors.join('; ')));
    const st = r.M.after;
    head.push('State: ' + md.esc(`quests ${Object.entries(st.quests).map(([q, v]) => `${q} ${v.done ? 'done' : 'stage ' + v.stage}`).join(', ') || 'none'}; bag ${Object.entries(st.bag).map(([k, n]) => (n > 1 ? n + ' ' : '') + k).join(', ') || 'empty'}; ${st.gold} gold`));
    if (r.save) head.push(r.save.missing ? md.bad(`Save ${r.save.name}: not found`) : `Save ${md.code(r.save.name)}: ${md.esc([r.save.agrees ? 'agrees on the quests and every flag the spine set' : 'differs',r.save.quests.length ? 'quests: ' + r.save.quests.join(', ') : '', r.save.onlySave.length ? 'flags only in the save (optional there): ' + r.save.onlySave.join(', ') : '', r.save.onlyHere.length ? 'flags only here (the save is older): ' + r.save.onlyHere.join(', ') : ''].filter(Boolean).join('; '))}`);
    const where = Object.entries(r.at).sort((a, b) => a[1].localeCompare(b[1]));
    head.push('Who is where: ' + md.esc(where.map(([w, a]) => `${castName(w)} ${a}`).join('; ') || 'nobody'));
    if (ctx.lines.length) head.push('Said on the way: ' + ctx.lines.map((l) => `${l.cond ? md.tag('if ' + l.cond) + ' ' : ''}${md.who(l.who)}${md.q(l.text)}`).join(' '));
    out.push(md.list(head));
    for (const P of r.persons) {
      out.push(md.h(3, `${castName(P.who)} (${P.at})`));
      if (P.none) { out.push(md.para(md.bad('No talk holds.'))); continue; }
      out.push(talkBlock(P.who, P.base, md));
      if (P.delta && (P.delta.added.length || P.delta.gone.length) && i > 0) {
        out.push(md.para(`Δ since the moment before: ${P.delta.added.length} new, ${P.delta.gone.length} gone`));
        out.push(md.list([...P.delta.added.map((l) => '+ ' + md.q(l)), ...P.delta.gone.map((l) => '- ' + md.q(l))]));
      }
      for (const v of P.variants) {
        out.push(md.variant(`if ${v.labels.slice(0, 3).map((l) => l.join(' + ')).join(' or ')}${v.labels.length > 3 ? ' or ...' : ''}`,
          !v.talk ? md.para(md.bad('No talk holds.')) : v.idx === P.base.idx && !v.talk.turn ? replyDiff(P.base, v, md) : talkBlock(P.who, v, md)));
      }
    }
  }
  return out.join('\n\n');
}
function replyDiff(base, v, md) {
  const add_ = v.shown.filter((r) => !base.shown.includes(r)), gone = base.shown.filter((r) => !v.shown.includes(r));
  const L = [md.para(`Same talk #${v.idx}; replies (${v.shown.length}${v.shown.length > REPLIES_MAX ? ', it scrolls' : ''}): ${v.shown.map((r) => md.q(r.say, true)).join(' / ')}`)];
  const items = [];
  for (const r of add_) items.push(md.reply('+ ' + r.say, [r.once ? 'once' : '', r.leave ? 'leave' : '', r.when ? 'when ' + condText(r.when) : '', ...scriptTags(r.do).map((x) => 'do: ' + x)].filter(Boolean), [...(r.pages || []).map((p) => md.q(pageText(p))), ...scriptLines(r.do).map((l) => `${l.cond ? md.tag('if ' + l.cond) + ' ' : ''}${md.who(l.who)}${md.q(l.text)}`)]));
  for (const r of gone) items.push('- ' + md.q(r.say, true));
  if (items.length) L.push(md.list(items));
  return L.join('\n');
}

const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MD = {
  h: (n, t) => '#'.repeat(n) + ' ' + t,
  para: (t) => t,
  list: (items) => items.map((x) => '- ' + String(x).replace(/\n/g, '\n  ')).join('\n'),
  table: (head, rows) => ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|', ...rows.map((r) => '| ' + r.join(' | ') + ' |')].join('\n'),
  q: (t, short) => short ? `"${t}"` : `"${t}"`,
  who: (w) => w ? `${castName(w)}: ` : '(no speaker) ',
  esc: (s) => String(s),
  code: (s) => '`' + s + '`',
  bad: (s) => `**${s}**`, good: (s) => s, tag: (s) => `[${s}]`,
  link: (id, t) => `[${t}](#${id})`,
  talkHead: (t, w, src, own) => `**${t}** when \`${w}\`${src ? ` (${src})` : ''}${own ? '' : ' (from another chapter\'s pack)'}`,
  reply: (say, tags, sub) => `> "${say}"${tags.length ? ' [' + tags.join('; ') + ']' : ''}${sub.length ? '\n' + sub.map((s) => '  ' + s).join('\n') : ''}`,
  variant: (label, body) => `**Variant ${label}:**\n\n${body}`,
};
const HT = {
  h: (n, t, id) => `<h${n}${id ? ` id="${escHtml(id)}"` : ''}>${escHtml(t)}</h${n}>`,
  para: (t) => `<p>${t}</p>`,
  list: (items) => '<ul>' + items.map((x) => `<li>${x}</li>`).join('') + '</ul>',
  table: (head, rows) => '<table><tr>' + head.map((h) => `<th>${escHtml(h)}</th>`).join('') + '</tr>' + rows.map((r) => '<tr>' + r.map((c, i) => `<td${i >= 2 ? ' class="n' + (c !== '0' ? ' hot' : '') + '"' : ''}>${escHtml(c)}</td>`).join('') + '</tr>').join('') + '</table>',
  q: (t, short) => short ? `<q>${escHtml(t)}</q>` : `<span class="line">${escHtml(t)}</span>`,
  who: (w) => `<span class="who">${escHtml(w ? castName(w) : 'no speaker')}:</span> `,
  esc: escHtml,
  code: (s) => `<code>${escHtml(s)}</code>`,
  bad: (s) => `<strong class="bad">${escHtml(s)}</strong>`, good: (s) => `<span class="good">${escHtml(s)}</span>`, tag: (s) => `<span class="tag">${escHtml(s)}</span>`,
  link: (id, t) => `<a href="#${escHtml(id)}">${escHtml(t)}</a>`,
  talkHead: (t, w, src, own) => `<p class="talk"><b>${escHtml(t)}</b> when <code>${escHtml(w)}</code>${src ? ` <span class="src">${escHtml(src)}</span>` : ''}${own ? '' : ' <span class="tag">another chapter\'s pack</span>'}</p>`,
  reply: (say, tags, sub) => `<span class="reply">${escHtml(say)}</span>${tags.map((t) => ` <span class="tag">${escHtml(t)}</span>`).join('')}${sub.length ? '<div class="sub">' + sub.map((s) => `<div>${s}</div>`).join('') + '</div>' : ''}`,
  variant: (label, body) => `<details class="variant"><summary>Variant ${escHtml(label)}</summary>${body}</details>`,
};
const CSS = `:root{color-scheme:light dark;--bg:#fbfaf6;--fg:#222;--mut:#6b6b6b;--line:#ddd8cc;--card:#fff;--acc:#8a4a1c;--bad:#b42318;--good:#2e7d32;--tag:#eee9dd}
@media (prefers-color-scheme:dark){:root{--bg:#16181a;--fg:#e6e3dc;--mut:#9a978f;--line:#3a3d40;--card:#1e2124;--acc:#e0a072;--bad:#ff8a80;--good:#8bc34a;--tag:#2c3034}}
body{background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;max-width:980px;margin:0 auto;padding:16px 20px 80px}
h1{font-size:1.5em}h2{margin-top:2.2em;border-bottom:2px solid var(--line);padding-bottom:4px}h3{margin:1.4em 0 .3em;color:var(--acc)}
ul{padding-left:1.3em}li{margin:.2em 0}code{background:var(--tag);padding:0 4px;border-radius:3px;font-size:.92em}
table{border-collapse:collapse;margin:.6em 0}td,th{border:1px solid var(--line);padding:3px 8px;text-align:left}td.n{text-align:right}td.hot{font-weight:bold;color:var(--acc)}
.line{display:inline}.line::before{content:"\\201C"}.line::after{content:"\\201D"}q{font-style:italic}.who{color:var(--mut);font-size:.9em}
.talk{background:var(--card);border-left:3px solid var(--acc);padding:4px 8px;margin:.4em 0}.src{color:var(--mut);font-size:.85em}
.reply{font-weight:600}.tag{background:var(--tag);border-radius:3px;padding:0 5px;font-size:.82em;color:var(--mut);margin-left:2px}.sub{margin:.2em 0 .4em 1em;color:var(--fg)}.sub div{margin:.15em 0}
.variant{margin:.5em 0 .5em 1em;border:1px dashed var(--line);border-radius:4px;padding:2px 10px}.variant summary{cursor:pointer;color:var(--acc)}
.bad{color:var(--bad)}.good{color:var(--good)}a{color:var(--acc)}`;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'report.md'), render(MD) + '\n');
fs.writeFileSync(path.join(OUT, 'report.html'), `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Talk audit: chapter ${escHtml(CHAPTER)}</title><style>${CSS}</style></head><body>\n${render(HT)}\n</body></html>\n`);
const json = {
  chapter: CHAPTER, broken, replies_max: REPLIES_MAX,
  counts: Object.fromEntries([0, ...Object.keys(CHECKS).map(Number)].map((n) => [n, { findings: findings.filter((f) => f.check === n && f.level === 'finding').length, toCheck: findings.filter((f) => f.check === n && f.level !== 'finding').length }])),
  findings,
  moments: RESULTS.map((r) => ({ id: r.M.moment.id, label: r.M.moment.label, broken: r.M.broken, changes: r.changes, at: r.at, save: r.save,
    persons: r.persons.map((P) => P.none ? { who: P.who, none: true } : { who: P.who, talk: P.base.idx, replies: P.base.shown.map((x) => x.say),
      variants: P.variants.map((v) => ({ if: v.labels, talk: v.idx, replies: v.shown.map((x) => x.say) })) }) })),
};
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(json, null, 1) + '\n');
const sum = Object.entries(json.counts).filter(([, c]) => c.findings || c.toCheck).map(([n, c]) => `${n}:${c.findings}${c.toCheck ? '+' + c.toCheck + '?' : ''}`).join(' ');
console.log(`audit ${CHAPTER}: ${MOMENTS.length - 1} moments, ${broken.length ? 'SPINE BROKEN (' + broken.length + ')' : 'spine holds'}; checks ${sum || 'none'}; ${path.join(OUT, 'report.html')}`);
process.exit(broken.length ? 1 : 0);
