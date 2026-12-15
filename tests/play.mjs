// play.mjs - story.play.P: the Prologue played with real keys from New game to the Chapter 1 cover (APPENDIX-C C4, DESIGN 8.1 "How
// story.play plays", kind 1). Loaded only by `node tests/run.mjs --v2`, as part of `story`.
//
// One run, in a fixed order. Rowan walks by a path found on the walk grid (window.__game.blocked when the hook has it, else the map
// file's walk layer) and every step is an arrow key; talks and objects are A, replies are the arrows and A, pages are A. After each
// step the words drawn (window.__game.drawn()) are compared with the story pack's words (data/story/P.json: the data is the truth).
// The run stops at the FIRST step that does not happen and says which, so the line of the report is how far the Prologue plays today.
// A screenshot of each step goes to tests/out/v2/play-NN-<step>.png.
//
// The state used to know which talk should answer is the hook's (flags, quests) plus what the run itself has been given; the
// conditions are worked out by the suite (lib/v2play.mjs cond), never by the engine.
import fs from 'node:fs';
import path from 'node:path';
import { sleep } from './lib/harness.mjs';
import { resolve } from './lib/v2data.mjs';
import { onBox, onFight, pos, idle, grid, walkTo, faceTo, box, allText, readTalk, missing, pageText, placeOf, talkOf, squash, cond, findPath, repliesNow, markAsked } from './lib/v2play.mjs';

class StepFail extends Error {}

// The kept saves (design engine-rework, "Guards"): with `--save-at <folder>` the run saves through the hook after each of these steps
// and writes the stored text of the game's save, as it is, to the file. tests/lift.mjs checks the eight files of tests/saves/.
// A step name that ends in ':' is a prefix: the first step whose name starts with it (the first find).
export const KEPT = [
  ['Rowan outside his door', 'P-1-start.json'],
  ['the find:', 'P-2-search.json'],
  ['the chest', 'P-3-chest.json'],
  ['the Ham Thief in the cellar', 'P-4-ham-thief.json'],
  ['the storm scene', 'P-5-storm.json'],
  ['the bed, the night and the morning line', 'P-6-morning.json'],
  ['Maren\'s hand-over', 'P-7-road-open.json'],
  ['the Chapter 1 cover', 'P-8-end.json'],
];
const keptFor = (name) => KEPT.find(([at]) => (at.endsWith(':') ? name.startsWith(at) : name === at));

/** The play-through itself, so that a second test can run it on other data (tests/lift.mjs, lift.chapters.play: the Prologue with
 *  a later chapter's pack listed). t: a session's test context; D: that session's data (loadV2); wait: suite.wait; shared: ctx.shared
 *  (what the play shows feeds the story part's rules) or a throwaway object; args: ctx.args (--save-at); out: where the pictures go. */
export async function playPrologue(t, D, { wait, shared, args = {}, out }) {
  const OUT = out, P = D.pack, suite = { wait }, ctx = { shared };
  const SAVE_AT = typeof args['save-at'] === 'string' ? path.resolve(args['save-at']) : null;
  {
    if (!D.game) suite.wait('no data/game.json in the build (the game folder, --content, has none)');
    if (!P) suite.wait('no story pack in data/game.json (data/story/P.json, from tools/story/emit_engine.py)');
    const model = { has: new Set(), used: new Set(), armed: false, turns: {}, asked: new Set() }, done = [];
    // what the play shows feeds the story part's general rules (story.pages.whole, story.pages.fit, story.quest.added, story.rewards)
    const SS = ctx.shared.story || (ctx.shared.story = { done: {}, paid: [], pages: [], unfit: [], bosses: [], starts: [] });
    readTalk.onPage = async (tt, txt) => { SS.pages.push(txt.replace(/\n/g, ' ').replace(/^\s*[▶>]\s*/, ''));
      const lay = await tt.ev('({ over: T.overlaps(), off: T.offscreen() })'); for (const x of [...lay.over, ...lay.off]) SS.unfit.push(`story.play.P: ${x}`);
      const qa = /quest added|new quest/i.test(txt) && Object.values(P.quests || {}).find((q) => squash(txt).includes(squash(q.name)));
      if (qa && !SS.starts.some((x) => x.name === qa.name)) SS.starts.push({ quest: qa.name, name: qa.name, pages: [txt] }); };
    const S = async () => { const h = await t.ev('({ flags: window.__game.flags || [], quests: window.__game.quests || {}, hurt: (() => { const p = (window.__game.party || [])[0]; return !!p && p.hp < p.maxHp; })() })');
      const chapters = Object.entries(P.quests || {}).filter(([id, q]) => q.kind === 'main' && h.quests[id] && (h.quests[id].done || h.quests[id].stage > 0)).map(([, q]) => q.chapter);
      return { ...h, chapters, has: model.has, used: model.used, armed: model.armed }; };
    const fail = (why) => { throw new StepFail(why); };
    const need = (c, why) => { if (!c) fail(why); };
    let n = 0;
    const step = async (name, fn) => {
      n++; let note;
      try { note = await fn(); await keep(name); } catch (e) { const why = e instanceof StepFail ? e.message : 'error: ' + String(e && e.message || e).split('\n')[0];
        await snap(`${String(n).padStart(2, '0')}-FAILED-${name}`);
        throw new Error(`step ${n} "${name}" did not happen: ${why}. Played before it: ${done.length ? done.join(', ') : 'nothing'}`); }
      done.push(name); await snap(`${String(n).padStart(2, '0')}-${name}`); if (note) t.note(`${name}: ${note}`); };
    // --save-at: after a kept step, save through the hook and write the stored text of the save as it is (each file once per run)
    const kept = new Set();
    const keep = async (name) => { const k = SAVE_AT && keptFor(name); if (!k || kept.has(k[1])) return; kept.add(k[1]);
      const key = D.game.save_key; need(typeof key === 'string' && key, 'data/game.json has no save_key: the kept saves need the save\'s name');
      need(await t.ev('window.__game.actions.save()'), `the hook did not save after "${name}"`);
      const text = await t.ev(`localStorage.getItem(${JSON.stringify(key)})`); need(typeof text === 'string' && text, `no ${key} in the store after "${name}"`);
      fs.mkdirSync(SAVE_AT, { recursive: true }); fs.writeFileSync(path.join(SAVE_AT, k[1]), text); t.note(`kept save ${k[1]}`); };
    const snap = async (name) => { try { fs.mkdirSync(OUT, { recursive: true }); await t.shot(path.join(OUT, 'play-' + name.replace(/[^a-z0-9-]+/gi, '-') + '.png')); } catch { /* no picture */ } };

    // ---- moving between maps: through the door that leads there (walk to its out cell, the arrow into it)
    const doorDir = (d) => ({ '0,-1': 'up', '0,1': 'down', '-1,0': 'left', '1,0': 'right' }[`${d.x - d.out.x},${d.y - d.out.y}`]);
    async function goMap(map) {
      for (let hop = 0; hop < 3; hop++) {
        const p = await pos(t); if (p.map === map) return;
        const here = D.maps[p.map]; need(here, `no map file for ${p.map}`);
        const direct = here.doors.find((d) => d.to && d.to.split('#')[0] === map && d.out);
        const via = direct || here.doors.find((d) => d.to && d.out && D.maps[d.to.split('#')[0]] && D.maps[d.to.split('#')[0]].doors.some((e) => e.to && e.to.split('#')[0] === map));
        need(via, `no door on ${p.map} leads towards ${map}`);
        const r = await walkTo(t, D, via.out.x, via.out.y); need(r.ok, `walking to the door ${p.map}#${via.name}: ${r.why}`);
        await t.arrow(doorDir(via), 60);
        await t.ev(`T.until(() => window.__game.player.map !== ${JSON.stringify(p.map)} && window.__game.idle, 5000)`); await idle(t, 4000);
        const q = await pos(t); need(q.map !== p.map, `the arrow ${doorDir(via)} into the door ${p.map}#${via.name} did not lead anywhere (box: ${JSON.stringify((await box(t)).slice(0, 80))})`);
      }
      need((await pos(t)).map === map, `could not reach ${map}`);
    }
    /** go to a map by the shortest run of doors (the Kettle's cellar is two doors from the village, Rowan's house three from it) */
    async function goRoute(map) {
      const from = (await pos(t)).map; if (from === map) return;
      const prev = { [from]: null }, q = [from];
      while (q.length && !(map in prev)) { const m = q.shift(); for (const d of (D.maps[m] || { doors: [] }).doors) { const to = d.to && d.to.split('#')[0];
        if (to && D.maps[to] && !(to in prev)) { prev[to] = m; q.push(to); } } }
      need(map in prev, `no run of doors from ${from} to ${map}`);
      const hops = []; for (let m = map; m !== from; m = prev[m]) hops.unshift(m);
      for (const m of hops) await goMap(m); }
    /** walk to a place's cell and face it: a person or a thing at 'map#name' */
    async function faceAt(ref) {
      const at = typeof ref === 'string' ? resolve(D, ref) : ref; need(at, `the place ${JSON.stringify(ref)} is not a spot or door of an installed map`);
      await goRoute(at.map); const f = await faceTo(t, D, at.x, at.y); need(f.ok, `to ${at.map} ${at.x},${at.y}: ${f.why}`);
    }
    const closed = () => t.ev('T.until(() => !window.__game.dialogueOpen && window.__game.idle, 4000)');
    /** talk to a person as the pack says they answer now; replies: 'all' (each shown reply, then the leaving one) or 'leave' */
    // people who come to Rowan (`approach` triggers, docs/designs/npc-approach/DESIGN.md): their talk opens by itself as he walks near;
    // the walk (onBox) plays it then, and the step that wants that talk takes the pages it drew (once each)
    const came = new Map();   // trigger id -> {who, pages, claimed}
    const liveApproaches = (s) => (P.triggers || []).filter((x) => x.approach && !came.has(x.id) && cond(x.when, s));
    const claim = (who) => { const c = [...came.values()].find((v) => v.who === who && !v.claimed); if (!c) return null; c.claimed = true; return c.pages; };
    onBox(async () => {
      const s = await S(), map = (await pos(t)).map;
      const a = liveApproaches(s).find((x) => x.map === map); if (!a) return false;
      const tk = talkOf(D, a.approach, s); need(tk, `${a.approach} came to Rowan (${a.id}) with no talk now`);
      const pages = await answer(a.approach, s, tk, 'leave'); came.set(a.id, { who: a.approach, pages, claimed: false });
      await t.ev('T.until(() => !window.__game.dialogueOpen && window.__game.idle, 15000)'); return true; });
    async function talk(who, { replies = 'leave', expectWhen } = {}) {
      const was = claim(who); if (was) return was;
      let s = await S(); const at = placeOf(D, who, s); need(at, `the pack places ${who} nowhere now`);
      let tk = talkOf(D, who, s); need(tk, `the pack gives ${who} no talk now`);
      if (expectWhen) need(JSON.stringify(tk.when) === JSON.stringify(expectWhen), `the state makes ${who}'s talk ${JSON.stringify(tk.when)}, not ${JSON.stringify(expectWhen)} (flags ${JSON.stringify(s.flags)}, quests ${JSON.stringify(s.quests)})`);
      const ap = liveApproaches(s).find((x) => x.approach === who);
      if (ap) { await goRoute(ap.map); await faceTo(t, D, at.x, at.y); const c = claim(who); need(c, `${who} did not come to Rowan near ${ap.map}#${ap.near} (${ap.id})`); return c; }
      // the walk there can change the state (a foe in sight, Orwyn coming with Lost Things): the talk is the one of the state on arrival
      await faceAt(at); s = await S(); tk = talkOf(D, who, s); need(tk, `the pack gives ${who} no talk on arrival`); await t.A(120);
      return answer(who, s, tk, replies); }
    /** a talk that is open: read it as the pack says it goes now; replies: 'all' (each shown reply, then the leaving one) or 'leave' */
    async function answer(who, s, tk, replies) {
      const key = who + ':' + JSON.stringify(tk.when);
      if (tk.turn) { const i = model.turns[key] || 0; model.turns[key] = i + 1; const got = (await readTalk(t)).join('\n'), w = pageText(tk.greet[i % tk.greet.length]);
        need(squash(got).includes(squash(w)), `${who}'s line ${i + 1} should be ${JSON.stringify(w)}; drawn: ${JSON.stringify(got.slice(0, 140))}`); await closed(); return [got]; }
      // the replies shown now: an asked one is gone or shown as its follow-up (card V2RA), so the run keeps what it asked
      let now = repliesNow(tk, s, model.asked);
      const shown = now, hidden = (tk.replies || []).filter((r) => !shown.includes(r) && !shown.some((x) => x.say === r.say));
      const upTo = (txt) => now.length && now.every((r) => squash(txt).includes(squash(r.say)));
      const pages = await readTalk(t, { stop: upTo });
      const miss = missing(pages, tk.greet || []); need(!miss.length, `${who} did not say ${JSON.stringify(miss[0])}`);
      if (!shown.length) { await closed(); applyDo(tk.do); return pages; }
      const last = pages[pages.length - 1] || '';
      for (const r of shown) need(squash(last).includes(squash(r.say)), `${who}'s replies do not show ${JSON.stringify(r.say)}`);
      for (const r of hidden) need(!squash(last).includes(squash(r.say)), `${who}'s replies show ${JSON.stringify(r.say)}, whose condition ${JSON.stringify(r.when)} is false or which was asked`);
      if (replies === 'all') for (let i = 0; i < shown.length; i++) { if (shown[i].leave) continue;
        await cursorTo(shown[i].say); await t.A(120); markAsked(tk, shown[i], model.asked); now = repliesNow(tk, s, model.asked);
        const got = await readTalk(t, { stop: upTo }), m = missing(got, shown[i].pages || []);
        need(!m.length, `${who}'s reply ${JSON.stringify(shown[i].say)} did not draw ${JSON.stringify(m[0])}`); }
      const lv = now.filter((r) => r.leave).pop() || now[now.length - 1];
      await cursorTo(lv.say); await t.A(120); const tail = await readTalk(t); const m = missing(tail, lv.pages || []);
      need(!m.length, `${who}'s reply ${JSON.stringify(lv.say)} did not draw ${JSON.stringify(m[0])}`); await closed();
      return pages; }
    const cursorRow = () => t.ev(`(() => { const b = T.texts().filter(x => x.layer === 'box'), c = b.find(x => /^\\s*[▶>]\\s*$/.test(x.text)); if (!c) return null;
      const r = b.filter(x => x !== c && Math.abs(x.y - c.y) <= 3 && x.x > c.x).sort((p, q) => p.x - q.x)[0]; return r ? r.text : null; })()`);
    async function cursorTo(say) { for (let i = 0; i < 8; i++) { if (squash((await cursorRow()) || '') === squash(say)) return; await t.arrow('down', 120); }
      fail(`the cursor never reached the reply ${JSON.stringify(say)} (on ${JSON.stringify(await cursorRow())})`); }
    /** what a script gives, for the run's own state (has, armed) */
    function applyDo(list) { for (const c of list || []) { if (c.give) for (const id of c.give) model.has.add(id); if (c.take) for (const id of c.take) model.has.delete(id);
      if (c.do) applyDo(c.do); } }
    /** what a talk that ends a quest paid (gold, XP, things), against what its data says: feeds story.rewards */
    const purse = () => t.ev('({ gold: window.__game.gold, xp: (window.__game.party || [{}])[0].xp, bag: (window.__game.inventory || []).map((r) => r.id || (r.item && r.item.id) || r.name) })');
    async function paying(quest, who, fn) {
      const tk = talkOf(D, who, await S()), g = (tk && tk.do || []).find((c) => c.give) || { give: [] };
      const b = await purse(); await fn(); const a = await purse();
      SS.paid.push({ quest, want: { xp: g.xp || 0, gold: g.gold || 0 }, gold: a.gold - b.gold, xp: a.xp - b.xp, items: (g.give || []).filter((id) => !a.bag.includes(id)) }); }
    /** fight to the end with A on Attack (an arrow still held from the walk when the fight began can leave the cursor on Item or Run) */
    async function fightOut() {
      // the arena (game.json "battle": "arena", restored 9 Dec): walk at the foe and strike when it is in reach, as a player does, through
      // the hook's steps (actions.arenaStep). The arena's positions are pixels (battle.json arena.hero.reach); its first fight opens
      // the (i) help, a box closed with A. In the arena window.__game.mode can still read "walk": battle.active says the fight is on
      // addendum G: from the stats when not written: 5 ft x battle.json arena.from_stats.px_ft (6.8, 34 px, before fight step 2's 9.4)
      const AR = (D.battle || {}).arena || {}, reach = (AR.hero || {}).reach || Math.round(5 * ((AR.from_stats || {}).px_ft || 6.8));
      if (await t.ev('T.until(() => !!(window.__game.battle || {}).arena || !window.__game.battle.active, 1500)') && (await t.ev('!!(window.__game.battle || {}).arena'))) {
        for (let i = 0; i < 900 && (await t.ev('window.__game.battle.active')); i++) {
          const r = await t.ev(`(() => { const G = window.__game, v = G.battle.arena; if (!v || v.over) return 'over';
            const ex = v.foe.x - v.hero.x, ey = v.foe.y - v.hero.y, near = Math.abs(ex) <= ${reach} - 4 && Math.abs(ey) <= 8;
            const dx = Math.abs(ex) > ${reach} - 8 ? Math.sign(ex) : 0, dy = Math.abs(ey) > 4 ? Math.sign(ey) : 0;
            try { const o = G.actions.arenaStep(near ? 3 : 2, near ? { a: v.foe.state !== 'hover' && v.foe.state !== 'out' } : { dx, dy }); return o.ok ? 'ok' : o.why; } catch (e) { return String(e.message || e); } })()`);
          if (r === 'over') break;
          if (r !== 'ok') { if (await t.ev('!!window.__game.dialogueOpen')) await t.A(150); else await sleep(100); } }
        for (let i = 0; i < 60 && (await t.ev('window.__game.battle.active || !!window.__game.dialogueOpen')); i++) await t.A(150);
        // a lost fight's telling ("... carries you home") opens a moment after the arena closes: wait for it and read it as a player would
        if (/lost/i.test(String(await t.ev('window.__game.battle.result')))) {
          for (let k = 0; k < 3; k++) { if (!(await t.ev('T.until(() => !!window.__game.dialogueOpen, 3000)'))) break;
            for (let i = 0; i < 20 && (await t.ev('!!window.__game.dialogueOpen')); i++) await t.A(150); } }
        return !(await t.ev('window.__game.battle.active')); }
      for (let i = 0; i < 300 && (await t.ev('window.__game.battle.active')); i++) {
        const marked = await t.ev('T.marked()');
        if (marked.some((m) => /^(item|run)\b/i.test(m))) { for (let k = 0; k < 3 && !(await t.ev('T.marked().some((m) => /^attack/i.test(m))')); k++) await t.arrow('up', 120); }
        await t.A(150); }
      return !(await t.ev('window.__game.battle.active')); }
    onFight(t, fightOut);   // a random fight that starts on a walk (the wheat on the way to the cellar) is fought out, and the walk goes on
    const hp = () => t.ev('(({ hp, maxHp }) => ({ hp, maxHp }))((window.__game.party || [{}])[0])');
    /** home to the hearth's stew (a full heal, any time but the storm night) when Rowan has less than `want` of his HP */
    async function topUp(want) { const h = await hp(); if (h.hp >= Math.min(want, h.maxHp)) return;
      await useThing('hearth', { pick: 'Yes' }); const a = await hp(); need(a.hp === a.maxHp, `the stew left Rowan at ${a.hp} of ${a.maxHp} HP`); }
    /** A on a thing that is a fight (a rat in plain sight, or a search hiding one: Rowan's look first), fought out; a lost fight is
     *  fought again after the stew (a fled or lost foe stays where it was); won() says when it is beaten */
    async function fightThing(id, won, want = 0) {
      const th = (P.things || []).find((x) => x.id === id); need(th, `the pack has no thing ${id}`);
      for (let tries = 0; tries < 4; tries++) {
        await topUp(want); await faceAt(th.at); await t.A(150);
        for (let i = 0; i < 8 && !(await t.ev('window.__game.battle.active')); i++) { if (await t.ev('!!window.__game.dialogueOpen')) await t.A(150); else await sleep(150); }
        need(await t.ev('T.until(() => window.__game.battle.active, 4000)'), `A on ${id} at ${th.at} started no fight (mode ${await t.ev('window.__game.mode')})`);
        need(await fightOut(), `the fight at ${id} did not end`);
        for (let i = 0; i < 8 && (await t.ev('!!window.__game.dialogueOpen')); i++) await t.A(150); await idle(t, 4000);
        if (won(await S())) return tries ? `won at the ${tries + 1}th try` : null;
        want = 99; }
      fail(`${id}: four fights lost in a row`); }
    /** A on a thing: its first true entry (pages, a choice) */
    async function useThing(id, { pick = null } = {}) {
      const th = (P.things || []).find((x) => x.id === id); need(th, `the pack has no thing ${id}`);
      const s = await S(), e = th.says.find((x) => cond(x.when, s) && !(x.once && model.used.has(id))); need(e, `no entry of ${id} is true now`);
      await faceAt(th.at); await t.A(120);
      const choice = e.choice ? e.choice.filter((c) => cond(c.when, s)) : [];
      const pages = await readTalk(t, { stop: choice.length ? (txt) => choice.every((c) => squash(txt).includes(squash(c.say))) : null });
      const m = missing(pages, e.pages || []); need(!m.length, `${id} did not draw ${JSON.stringify(m[0])}`);
      if (choice.length) { const c = choice.find((x) => x.say === pick) || choice[0]; await cursorTo(c.say); await t.A(150); applyDo(c.do); pages.push(...(await readTalk(t))); }
      if (e.once) model.used.add(id); applyDo(e.do); await idle(t, 4000);
      return { entry: e, pages }; }
    /** the say pages of a script, in order, outside any if */
    const sayPages = (list) => (list || []).flatMap((c) => (c.say ? c.say.map(pageText) : c.run && P.scenes[c.run] ? sayPages(P.scenes[c.run]) : []));
    async function readScene(id, before = []) { const want = sayPages(P.scenes[id]), got = [...before];   // before: pages of it already read (a choice's readTalk reads on into the scene)
      // a vista (card V2VS, about 7 s, no words) plays without counting against the pages' 60 tries: watched to its end, not skipped
      for (let i = 0, v = 0; i < 60; i++) { if (v < 100 && (await t.ev('window.__game.mode === "vista"'))) { v++; i--; await sleep(150); continue; }
        const b = await box(t); if (b) { got.push(b); await t.A(120); continue; } if (await t.ev('window.__game.idle && window.__game.mode === "walk"')) break; await sleep(120); }
      const m = missing(got, want); need(!m.length, `the scene ${id} did not draw ${JSON.stringify(m[0])} (${got.length} pages read)`); return got; }
    const coverUp = (id) => t.ev(`/^page:(cover|reader)/.test(String(window.__game.mode || ''))`);
    async function readCover(id) { const c = D.covers && (D.covers[id] || (D.covers.covers || {})[id]);
      need(D.covers, 'data/covers.json is not in the build (game.json files.covers)'); need(await t.ev('T.until(() => /^page:(cover|reader)/.test(String(window.__game.mode || "")), 4000)'), `the cover "${id}" is not up (mode ${await t.ev('window.__game.mode')})`);
      const seen = []; for (let i = 0; i < 20 && (await coverUp(id)); i++) { seen.push(await allText(t)); await t.A(200); }
      if (c && c.title) need(squash(seen.join(' ')).includes(squash(c.title)), `the cover "${id}" does not draw its title ${JSON.stringify(c.title)}`);
      await idle(t, 4000); return seen.length; }

    // ------------------------------------------------------------------------------------------------------------------------
    await t.open();
    await step('boot', async () => need(await t.ev('window.__game.ready'), 'window.__game.ready is not true'));
    await step('New game', async () => {
      if (!(await t.ev('T.onTitle()'))) return 'no title page yet (pages/title.js, card v2-pages-a): played from boot';
      for (let i = 0; i < 4 && !(await t.ev('T.marked().some(l => /new game/i.test(l)) || T.texts().some(x => /new game/i.test(x.text)) && !T.texts().some(x => /continue/i.test(x.text))')); i++) await t.arrow('down', 150);
      await t.START(400); need(!(await t.ev('T.onTitle()')), 'START on New game did not leave the title'); });
    // the pack's start script, under black: it turns lost-things on at stage 0 (DESIGN 5.1: no page yet; "Quest added" comes with
    // the first advance, Orwyn's hand-over, checked there), then the cover
    await step('the start script\'s pages', async () => { const pages = await readTalk(t, { max: 8 });
      for (const c of P.start || []) if (c.quest && c.to === 'on') { const q = P.quests[c.quest];
        need(!squash(pages.join(' ')).includes(squash('Quest added')), `New game said "Quest added" for ${q.name} at stage 0 (it comes with the first advance); pages: ${JSON.stringify(pages.slice(0, 3))}`); }
      return `${pages.length} pages`; });
    // the cover page comes with card V2MA (until then main.js has a placeholder cover handler that resolves at once): note it and go on
    if ((P.start || []).some((c) => c.cover)) await step('the cover', async () => {
      await sleep(800); if (!String(await t.ev('window.__game.mode')).startsWith('cover') && !(await t.ev('!!(window.__game.actions && window.__game.actions.save)'))) return 'no cover page yet (card V2MA): skipped';
      return `${await readCover(P.start.find((c) => c.cover).cover)} pages`; });
    // after the cover, the start script may go on with Rowan's own reflection, with his face (the author, 28 Nov): read its pages
    const afterCover = (P.start || []).slice((P.start || []).findIndex((c) => c.cover) + 1);
    if ((P.start || []).some((c) => c.cover) && afterCover.some((c) => c.say)) await step('Rowan\'s first thought', async () => {
      const pages = await readTalk(t, { max: 12 }); const m = missing(pages, sayPages(afterCover));
      need(!m.length, `after the cover the start script did not draw ${JSON.stringify(m[0])} (${pages.length} pages read)`); return `${pages.length} pages`; });
    await step('Rowan outside his door', async () => {
      need(await t.ev('T.until(() => !!window.__game.player && window.__game.idle, 6000)'), `the game never became idle with a player (mode ${await t.ev('window.__game.mode')}, player ${JSON.stringify(await t.ev('window.__game.player || null'))})`);
      const p = await pos(t), w = D.shape.start; need(p.map === w.map && p.x === w.x && p.y === w.y, `Rowan is at ${p.map} ${p.x},${p.y}, not at ${D.game.start.at} (${w.x},${w.y})`);
      const s = await S(); for (const c of P.start || []) if (c.quest && c.to === 'on') need(s.quests[c.quest] && s.quests[c.quest].stage === 0, `the start script did not turn ${c.quest} on (quests ${JSON.stringify(s.quests)})`); });
    // each person's first words
    for (const who of ['elder-maren', 'mabel-fenn', 'pella-thrushcombe']) await step(`${who}: first words`, async () => { await talk(who, { replies: 'all' }); });
    // Old Hollis on his bench (the script, Scenes 0, 1 and 7; card V2PP): played when the pack has him. Before Orwyn's mission:
    // his greeting, "Sit and listen?", and "Another time" (the leave reply talk() takes)
    const HOLLIS = !!(P.talks || {})['old-hollis'];
    if (HOLLIS) await step('old-hollis: first words', async () => { await talk('old-hollis'); });
    // each road's line (a closed gate: the exit turns him back; a drawn gate stops him where it stands)
    // (a later gate of the same exit speaks only once the first is open: the east road's honest end, after the Chapter 1 cover)
    const firstGate = (g) => (P.gates || []).find((x) => x.map === g.map && x.exit === g.exit) === g;
    // walk up to a road's exit (or its drawn gate) and step into it; road() then checks its line, the cover step its cover
    const approach = async (g) => {
      await goMap(g.map); const m = D.maps[g.map], ex = m.exits.find((e) => e.name === g.exit), bl = g.block && m.blocks.find((b) => b.name === g.block);
      need(ex || bl, `the map ${g.map} has no exit ${g.exit}`);
      const G = await grid(t, D, g.map), p = await pos(t); let target = null, dir = null;
      for (const cellset of [ex && ex.cells, bl && bl.cells].filter(Boolean)) { for (const [x, y] of cellset) for (const [d, dx, dy] of [['up', 0, 1], ['down', 0, -1], ['left', 1, 0], ['right', -1, 0]]) {
        if (target) break; if (G.kind(x + dx, y + dy) === 'free' && findPath(G, p, { x: x + dx, y: y + dy })) { target = { x: x + dx, y: y + dy }; dir = d; } } if (target) break; }
      need(target, `no free cell from which to walk into the ${g.exit} road`);
      const r = await walkTo(t, D, target.x, target.y); need(r.ok, r.why); await t.arrow(dir, 60); };
    const road = async (g) => {
      await goMap(g.map); const m = D.maps[g.map], ex = m.exits.find((e) => e.name === g.exit), bl = g.block && m.blocks.find((b) => b.name === g.block);
      need(ex || bl, `the map ${g.map} has no exit ${g.exit}`);
      const G = await grid(t, D, g.map), p = await pos(t); let target = null, dir = null;
      for (const cellset of [ex && ex.cells, bl && bl.cells].filter(Boolean)) { for (const [x, y] of cellset) for (const [d, dx, dy] of [['up', 0, 1], ['down', 0, -1], ['left', 1, 0], ['right', -1, 0]]) {
        if (target) break; if (G.kind(x + dx, y + dy) === 'free' && findPath(G, p, { x: x + dx, y: y + dy })) { target = { x: x + dx, y: y + dy }; dir = d; } } if (target) break; }
      need(target, `no free cell from which to walk into the ${g.exit} road`);
      const r = await walkTo(t, D, target.x, target.y); need(r.ok, r.why);
      await t.arrow(dir, 60); const t0 = Date.now(); let seen = '';
      while (Date.now() - t0 < 2500 && !squash(seen).includes(squash(g.line))) { seen = await allText(t); await sleep(80); }
      need(squash(seen).includes(squash(g.line)), `walking into the ${g.exit} road did not draw its line ${JSON.stringify(g.line.slice(0, 60))}`);
      for (let i = 0; i < 4 && (await t.ev('window.__game.dialogueOpen')); i++) await t.A(150); await idle(t, 4000);
      need((await pos(t)).map === g.map, `the closed ${g.exit} road let Rowan leave ${g.map}`); };
    for (const g of (P.gates || []).filter((x) => x.line && firstGate(x))) await step(`the ${g.exit} road's line`, () => road(g));
    await step('Orwyn\'s hand-over', async () => { const pages = await talk('orwyn');
      const more = (await t.ev('window.__game.dialogueOpen')) ? await readTalk(t, { max: 4 }) : [];
      const qn = (P.quests['lost-things'] || {}).name || 'Lost Things';
      need(squash(pages.concat(more).join(' ')).includes(squash(qn)), `the first advance of lost-things drew no page naming it ("Quest added: ${qn}"); last pages: ${JSON.stringify(pages.concat(more).slice(-2))}`);
      const s = await S(); need(s.quests['lost-things'] && s.quests['lost-things'].stage === 1, `after Orwyn's hand-over lost-things is ${JSON.stringify(s.quests['lost-things'])}, not stage 1`); });
    // Hollis's tale, read to the end with A (B would leave it): it sets hollis-tale, so Orwyn's dragon reply shows in the next step
    if (HOLLIS) await step('Old Hollis tells his tale', async () => {
      const s = await S(), tk = talkOf(D, 'old-hollis', s); need(tk && tk.replies, `Old Hollis has no talk with replies now (${JSON.stringify(tk && tk.when)})`);
      const sit = tk.replies.find((r) => r.say === 'Sit down'); need(sit, 'Old Hollis offers no "Sit down"');
      await faceAt(placeOf(D, 'old-hollis', s)); await t.A(120);
      // only the replies shown now: the penny answer waits for the penny (29 Nov)
      const pages = await readTalk(t, { stop: (txt) => repliesNow(tk, s, model.asked).every((r) => squash(txt).includes(squash(r.say))) });
      const miss = missing(pages, tk.greet || []); need(!miss.length, `Old Hollis did not say ${JSON.stringify(miss[0])}`);
      await cursorTo('Sit down'); await t.A(120);
      const tale = await readTalk(t, { max: 40 }); const m = missing(tale, sit.pages || []);
      need(!m.length, `the tale did not draw ${JSON.stringify(m[0])} (${tale.length} pages read)`); await closed();
      need((await S()).flags.includes('hollis-tale'), 'the tale read to the end did not set hollis-tale');
      return `${tale.length} pages`; });
    await step('Orwyn\'s replies while the search is on', async () => { await talk('orwyn', { replies: 'all' }); });
    await step('Pella\'s replies while the search is on', async () => { await talk('pella-thrushcombe', { replies: 'all' }); });
    const finds = (P.things || []).filter((x) => (x.says || []).some((e) => e.once && (e.do || []).some((d) => d.quest === 'lost-things' && d.to === 'advance')));
    for (const th of finds) await step(`the find: ${th.id}`, async () => { const s0 = await S(), st0 = (s0.quests['lost-things'] || {}).stage;
      const { pages } = await useThing(th.id); const s1 = await S();
      need((s1.quests['lost-things'] || {}).stage === st0 + 1, `${th.id}: lost-things went from stage ${st0} to ${(s1.quests['lost-things'] || {}).stage}`);
      const counts = (th.says.find((e) => e.once).do || []).filter((c) => c.if && cond(c.if, s1)).flatMap((c) => sayPages(c.do));
      const m = missing(pages, counts); need(!m.length, `${th.id}: the count line ${JSON.stringify(m[0])} was not drawn`); });
    await step('Orwyn takes the things and gives the key', async () => { await paying('lost-things', 'orwyn', () => talk('orwyn'));
      const s = await S(); need(s.quests['lost-things'] && s.quests['lost-things'].done, `lost-things is ${JSON.stringify(s.quests['lost-things'])}, not done`); });
    await step('Orwyn\'s replies after the search', async () => { await talk('orwyn', { replies: 'all' }); });
    await step('the chest', async () => { const ch = (P.things || []).find((x) => /#chest$/.test(x.at || '')); need(ch, 'the pack has no thing at a #chest spot');
      await useThing(ch.id); need((await S()).flags.includes('chest-opened'), 'the chest did not set chest-opened'); });
    await step('wearing the gear', async () => {
      need(await t.ev('"menuOpen" in window.__game'), 'no Start menu in the hook (pages/menu.js, card v2-pages-a)');
      await t.menu('Gear'); await t.A(400);
      const wearHere = async () => { await t.A(250); await t.A(250); await t.arrow('down', 150); await t.A(300); };
      await t.arrow('right', 150); await t.arrow('right', 150); await t.arrow('right', 150); await t.arrow('down', 150); await wearHere();   // right hand: the rapier
      await t.arrow('up', 150); await t.arrow('left', 150); await t.arrow('left', 150); await wearHere();                                   // armour: the leather
      await t.arrow('left', 150); await t.arrow('down', 150); await wearHere();                                                            // left hand: the shield
      for (let i = 0; i < 4; i++) await t.B(150); model.armed = true;
      // the hint "It fits. Almost." is retired (the author, 7 Dec play notes #4; removed 8 Dec): the armed tip is the first thing shown
      let seen = '';
      // the armed tip: Rowan's thought, then the game message on experience (the author, 30 Nov); A through both
      let all = seen; const t1 = Date.now(); while (Date.now() - t1 < 3000 && !await t.ev('!!window.__game.dialogueOpen')) await sleep(80);
      for (let i = 0; i < 10 && await t.ev('!!window.__game.dialogueOpen'); i++) { await sleep(700); all += ' ' + squash(await allText(t)); await t.A(250); }
      await closed(); need(/experience/i.test(all), 'the game message on experience did not show after the armed tip'); });
    // stage 2 (story/drafts/PROLOGUE-THREE-STAGES.md, the author 29 Nov: "the storm happens AFTER beating the ham eater"): out of the
    // house with the gear, Pella waits by the well with her mission; no storm yet
    await step('Pella at the well gives Rats in the Kettle', async () => { await goMap('rowan-house'); await goMap('brindlemere');
      need(!(await S()).flags.includes('storm-night'), 'the storm came on leaving the house (it comes after Rats in the Kettle)');
      const pages = await talk('pella-thrushcombe', { expectWhen: 'stage:cellar-rats:0' });
      const qn = (P.quests['cellar-rats'] || {}).name || 'Rats in the Kettle';
      need(squash(pages.join(' ')).includes(squash(qn)), `Pella's hand-over drew no page naming ${JSON.stringify(qn)} ("Quest added"); pages: ${JSON.stringify(pages.slice(-2))}`);
      const s = await S(); need(s.quests['cellar-rats'] && s.quests['cellar-rats'].stage === 1, `after Pella's hand-over cellar-rats is ${JSON.stringify(s.quests['cellar-rats'])}, not stage 1`); });
    // the script (Scene 4): fights in the wheat once he holds a weapon (before the cellar now: the storm night no longer comes first)
    await step('one fight in the wheat', async () => {
      const enc = (P.encounters || [])[0]; need(enc, 'the pack has no encounters'); await goRoute(enc.map);
      const z = D.maps[enc.map].zones.filter((q) => q.name === enc.zone).flatMap((q) => q.cells); need(z.length, `no zone ${enc.zone} on ${enc.map}`);
      let fought = false; onFight(t, null);   // this step wants the fight itself: the walk leaves it open
      try { for (let i = 0; i < 120 && !fought; i++) { const c = z[(i * 7) % z.length]; await walkTo(t, D, c[0], c[1]); fought = await t.ev('window.__game.battle.active'); } } finally { onFight(t, fightOut); }
      need(fought, 'no fight started in 120 walks across the wheat');
      need(await fightOut(), 'the fight did not end'); for (let i = 0; i < 8 && (await t.ev('!!window.__game.dialogueOpen')); i++) await t.A(150); await idle(t, 4000); });
    const cellarIn = (P.triggers || []).find((x) => x.on === 'enter' && x.map === 'kettle-cellar');
    if (cellarIn) await step('the first step into the cellar', async () => { await goRoute('kettle-cellar'); const got = [];
      for (let i = 0; i < 20; i++) { const b = await box(t); if (b) { got.push(b); await t.A(120); continue; } if (await t.ev('window.__game.idle && window.__game.mode === "walk"')) break; await sleep(120); }
      const m = missing(got, sayPages(cellarIn.do)); need(!m.length, `going down to the cellar did not draw ${JSON.stringify(m[0])}`); });
    const beaten = (id) => (s) => s.flags.includes('beaten-' + id);
    const rats = (P.things || []).filter((x) => /^cellar-rat-/.test(x.id));
    for (const r of rats) await step(`the rat ${r.id}`, () => fightThing(r.id, beaten(r.id), 4));
    const hints = ((P.talks || {})['pella-thrushcombe'] || []).filter((x) => Array.isArray(x.when) && x.when[0] === 'stage:cellar-rats:1');
    if (rats.length && hints.length) await step('Pella\'s hint upstairs', async () => {
      // Rowan back up from the rats with less than full HP: Pella's cider comes first and heals him (TALKS.md cider-1, the author 30 Nov);
      // which it is depends on the fights' rolls, so the run takes it when the state gives it, then asks for the hint
      const pre = talkOf(D, 'pella-thrushcombe', await S()); if (pre && [].concat(pre.when).includes('hurt')) await talk('pella-thrushcombe', { expectWhen: pre.when });
      await talk('pella-thrushcombe', { expectWhen: ['stage:cellar-rats:1', ...rats.map((r) => 'beaten-' + r.id)], replies: 'all' }); });
    for (const id of ['cellar-sacks', 'cellar-kegs'].filter((x) => (P.things || []).some((y) => y.id === x)))
      await step(`the giant rat: ${id}`, () => fightThing(id, beaten(id), 8));
    await step('the Ham Thief in the cellar', async () => {
      // the fight may sit inside an answer (a thing that asks first, story/drafts/THING-PROMPTS.md) or an if: look through them
      const steps = (list) => (list || []).flatMap((c) => [c, ...steps(c.do), ...steps(c.else), ...(c.choice || []).flatMap((r) => steps(r.do))]);
      const th = (P.things || []).find((x) => (x.says || []).some((e) => steps(e.do).some((c) => c.battle && (c.win || []).some((w) => w.quest === 'cellar-rats'))));
      need(th, 'the pack has no fight that advances cellar-rats');
      return fightThing(th.id, (s) => !!s.quests['cellar-rats'] && s.quests['cellar-rats'].stage === 2, 99); });
    await step('Pella\'s reward', async () => { await paying('cellar-rats', 'pella-thrushcombe', () => talk('pella-thrushcombe', { expectWhen: 'stage:cellar-rats:2' }));
      const s = await S(); need(s.quests['cellar-rats'] && s.quests['cellar-rats'].done, `after Pella's last talk cellar-rats is ${JSON.stringify(s.quests['cellar-rats'])}, not done`); });
    // stage 3: out of the Kettle, Orwyn at its door, the storm; a fade, and Rowan is home for the night
    await step('the storm scene', async () => { await goRoute('brindlemere');
      const s = await readScene('p5-storm'); need((await S()).flags.includes('storm-night'), 'the storm scene did not set storm-night');
      await idle(t, 4000); need((await pos(t)).map === 'rowan-house', `after the storm Rowan is on ${(await pos(t)).map}, not at home`); return `${s.length} pages`; });
    await step('save in the storm night, reload, Continue', async () => {
      const before = await pos(t); await t.menu('Save'); await t.A(300); for (let i = 0; i < 4; i++) await t.B(150);
      await t.open({ clear: false }); need(await t.ev('T.onTitle() && T.sees(/continue/i)'), 'after a reload the title offers no Continue');
      await t.START(500); await t.ev('T.until(() => window.__game.player && window.__game.idle, 6000)');
      const p = await pos(t); need(p.map === before.map && p.x === before.x && p.y === before.y, `Continue put Rowan at ${p.map} ${p.x},${p.y}, saved at ${before.map} ${before.x},${before.y}`); });
    await step('the door\'s refusal', async () => { const lk = (P.locks || [])[0]; need(lk, 'the pack has no lock'); const at = resolve(D, lk.door), d = D.maps[at.map].doors.find((q) => q.name === lk.door.split('#')[1]);
      const r = await walkTo(t, D, d.out.x, d.out.y); need(r.ok, r.why); await t.arrow(doorDir(d), 60); const got = (await readTalk(t)).join(' ');
      need(squash(got).includes(squash(lk.line)), `the locked door did not say ${JSON.stringify(lk.line)}`); need((await pos(t)).map === at.map, 'the locked door let Rowan out'); });
    await step('the hearth', async () => { await useThing('hearth', { pick: 'Yes' }); });
    await step('one book', async () => { await useThing('bookshelf');
      need(await t.ev('T.until(() => /^page:(book|reader)/.test(String(window.__game.mode || "")), 3000)'), 'no book page opened from the bookshelf');
      await t.B(200); await idle(t, 3000); });
    await step('the bed, the night and the morning line', async () => { const { pages } = await useThing('bed', { pick: 'Yes' }); await readScene('p6-night', pages);
      need((await S()).flags.includes('morning'), 'the night did not end in the morning'); });
    await step('Orwyn in the morning', async () => { await talk('orwyn', { expectWhen: 'morning' }); });
    // 11 Dec (b14595a, approved): her gleaning memory comes first in the morning, then the bell
    await step('Mabel in the morning', async () => { await talk('mabel-fenn', { expectWhen: ['morning', 'not:asked-gleaning'] }); await talk('mabel-fenn', { expectWhen: 'morning' }); });
    if (HOLLIS) await step('Old Hollis in the morning', async () => { await talk('old-hollis', { expectWhen: 'morning' }); });
    await step('Pella in the morning', async () => { await talk('pella-thrushcombe', { expectWhen: 'done:cellar-rats' }); });
    await step('Maren\'s hand-over', async () => { await t.ev('true'); const tk = talkOf(D, 'elder-maren', await S()); need(tk && /restless-crypt/.test(JSON.stringify(tk.when)), `Maren's talk now is ${JSON.stringify(tk && tk.when)}, not the hand-over`);
      const s = await S(), at = placeOf(D, 'elder-maren', s); await faceAt(at); const was = claim('elder-maren');   // she comes to him at her door (2 Dec)
      need(was, 'Maren did not come to Rowan as he walked into her cottage (approach-maren)'); const pages = was;
      const m = missing(pages, tk.greet); need(!m.length, `Maren did not say ${JSON.stringify(m[0])}`); });
    // the Chapter 1 cover waits for the east road (the author, 30 Nov: "it should wait until he leaves the area to the graveyard
    // area. That is the milestone"), and since 10 Dec plays once he is in the next map (10/12 review note 8: "the chapter 1 should
    // start once you enter the new map, not before"): nearing the road's end sets the chapter's flag (the pack's leaving-<map>-<exit>
    // reach trigger), the road is open, and Chapter 1's first trigger on entering shows the cover
    await step('the Chapter 1 cover', async () => { need(!(await t.ev('/^page:(cover|reader)/.test(String(window.__game.mode || ""))')), 'the Chapter 1 cover came up before the east road');
      const lv = (P.triggers || []).find((x) => x.on === 'reach' && /^leaving-/.test(x.id) && (x.do || []).some((d) => d['set-flag']));
      need(lv, 'the pack has no leaving-<map>-<exit> trigger that sets the next chapter\'s flag');
      const g = (P.gates || []).find((x) => x.map === lv.map && x.to && x.until === [].concat(lv.when)[0]);
      need(g, `no road out of ${lv.map} that opens with ${JSON.stringify([].concat(lv.when)[0])}`);
      await approach(g);
      // the cover is played by the next chapter's pack (ch1-thornwood): with another chapter listed in its place (lift.chapters.play's
      // stub C1) no pack plays it, and the Prologue's end is the flag set and the road open
      const plays = await t.ev('fetch("data/game.json").then((r) => r.json()).then((gm) => Promise.all(gm.packs.filter((p) => p.chapter !== "P").map((p) => fetch(p.file).then((r) => r.text())))).then((xs) => xs.some((x) => /"cover":\\s*"ch1"/.test(x))).catch(() => true)');
      if (!plays) { const flag = (lv.do.find((d) => d['set-flag']) || {})['set-flag'], s2 = await S();
        need(s2.flags.includes(flag), `nearing the road's end did not set ${flag}`); return `no listed chapter plays the cover; ${flag} set`; }
      return `${await readCover('ch1')} pages`; });
    // the Prologue's end: the road Maren opened is open (its drawn gate too), and its end says so honestly (card V2GT)
    // a road's later line speaks once the gates before it on that exit are open: Chapter 1's north road end (until chapter-2, after
    // chapter-1-done) is not the Prologue's, and is played by tests/chapter1-play.mjs
    const opened = async (g) => { const s = await S(), all = (P.gates || []).filter((x) => x.map === g.map && x.exit === g.exit); return all.slice(0, all.indexOf(g)).every((x) => cond(x.until, s)); };
    for (const g of (P.gates || []).filter((x) => x.line && !firstGate(x))) if (await opened(g)) await step(`the ${g.exit} road's end`, async () => { await idle(t, 4000); await road(g); });
    readTalk.onPage = null;
    return `${done.length} steps: ${done.join(', ')}`;
  }
}

export default function (suite, ctx) {
  suite.test('story.play.P', 'the Prologue with keys only, New game to the Chapter 1 cover (APPENDIX-C C4); stops at the first step that does not happen',
    (t) => playPrologue(t, ctx.data, { wait: suite.wait, shared: ctx.shared, args: ctx.args, out: path.join(ctx.here, 'out', 'v2') }), { timeout: 900000 });
}
