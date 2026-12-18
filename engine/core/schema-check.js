/**
 * Schema check (step 929, design docs/designs/schema-check/DESIGN.md, D1-D4): a story pack against the engine's schema file
 * (core/schema.json), at load. It reports what the pack holds that the schema does not list: a command that is not one, a field a
 * command does not take, a needed field that is missing, a page, a trigger kind, a condition form. It changes nothing.
 *
 * Copies Solarus's EntityData.cpp: the loader checks each entity against one table of kinds and their fields. And Tuxemon's db.py
 * models with extra="forbid": a field the model does not name is reported. No DOM, no fetch: Node and the browser run the same code.
 */
import { parse } from './cond.js';

// The check's settings (design D3-D4; kept here, not in config.js, which card V2BA's step 480 holds to its first names):
// SCHEMA_CHECK 'warn' lists what the packs hold that core/schema.json does not, on the console and the hook (hook.js, warnings);
// 'error' stops the load with a ContentError, from step 935 (D9, Solarus's rule: an entity that breaks the table does not load).
// SCHEMA_WARN_SHOW: how many warnings the console prints; the hook holds all of them.
export const SCHEMA_CONFIG = Object.freeze({
  SCHEMA_CHECK: 'error',
  SCHEMA_WARN_SHOW: 10,
});

// The command fields that hold a script of their own (`if` … `do`/`else`, `battle` … `win`/`lose`, `check` … `fail`; a check's
// `pass` bands each hold one in `do`).
const BRANCHES = ['do', 'else', 'win', 'lose', 'fail'];
// The pack lists whose entries carry a `when`.
const WHEN_LISTS = ['places', 'journal', 'locks', 'lights', 'encounters', 'patches', 'sounds'];

const each = (x, f) => { if (Array.isArray(x)) x.forEach(f); };
const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * Check one pack against the schema.
 * @param {Object} pack - a story pack as the loader read it (not merged)
 * @param {Object} schema - core/schema.json
 * @param {string} file - the pack's file, named in every warning
 * @param {Object} [counts] - when given, counts.commands and counts.conditions are set to how many were walked
 * @returns {Array<{file:string, path:string, what:string}>} the warnings, [] when the pack is clean
 */
export function checkPack(pack, schema, file, counts) {
  const out = [];
  const warn = (path, what) => out.push({ file, path, what });
  const commands = schema.commands || {}, forms = schema.conditions || [], kinds = schema.triggers || [], pages = schema.pages || [];
  let nCommands = 0, nConditions = 0;

  // a `when`, `show`, `until` or `if`: one condition text or a list of them; each must parse, and its form (through each `not:`)
  // must be in the schema's conditions
  const conditions = (w, path) => {
    if (w == null) return;
    const list = typeof w === 'string' ? [w] : w;
    if (!Array.isArray(list)) { warn(path, 'a condition is a text or a list of texts'); return; }
    list.forEach((c, i) => {
      const p = Array.isArray(w) ? `${path}[${i}]` : path;
      nConditions++;
      if (typeof c !== 'string') { warn(p, 'a condition is a text'); return; }
      let q;
      try { q = parse(c); } catch (e) { warn(p, `"${c}" is not a condition the engine reads`); return; }
      while (q) {
        if (!forms.includes(q.form)) warn(p, `"${c}": the form ${q.form} is not in the schema's conditions`);
        // engine audit D4: a reversed range is never true
        if (q.form === 'stage' && q.a > q.b) warn(p, `"${c}": the stage range ${q.a}-${q.b} is reversed, never true`);
        q = q.form === 'not' ? q.inner : null;
      }
    });
  };

  // a script: a list of commands, each an object whose first key is its verb
  const script = (s, path) => {
    if (s == null) return;
    if (!Array.isArray(s)) { warn(path, 'a script is a list of commands'); return; }
    s.forEach((cmd, i) => {
      const p = `${path}[${i}]`;
      nCommands++;
      if (!isObj(cmd) || !Object.keys(cmd).length) { warn(p, 'a command is an object'); return; }
      const word = Object.keys(cmd)[0], d = commands[word];
      if (!d) { warn(p, `"${word}" is not a command of the schema`); return; }
      const needs = d.needs || [], may = d.may || [];
      for (const f of Object.keys(cmd)) {
        if (!needs.includes(f) && !may.includes(f)) warn(p, `the command ${word} has the field "${f}", which the schema does not list for it`);
      }
      for (const f of needs) if (!(f in cmd)) warn(p, `the command ${word} lacks its needed field "${f}"`);
      // engine audit D4: a flag named as a condition word is read as that word (armed, hurt), never as the flag
      if (word === 'set-flag' && typeof cmd['set-flag'] === 'string') {
        let f = null; try { f = parse(cmd['set-flag']); } catch { /* not a condition at all: the flag check elsewhere */ }
        if (f && f.form !== 'flag') warn(p, `set-flag "${cmd['set-flag']}": a reserved word (the condition ${f.form}), never read as the flag`);
      }
      if (word === 'open' && !pages.includes(cmd.open)) warn(p, `the page "${cmd.open}" is not in the schema's pages`);
      if ('if' in cmd) conditions(cmd.if, `${p}.if`);
      for (const b of BRANCHES) if (Array.isArray(cmd[b])) script(cmd[b], `${p}.${b}`);
      if (word === 'check') {
        each(cmd.pass, (band, j) => {
          if (!isObj(band) || !Number.isInteger(band.at)) { warn(`${p}.pass[${j}]`, 'a check band is {at: <a whole number>, do: [...]}'); return; }
          script(band.do, `${p}.pass[${j}].do`);
        });
      }
      if (word === 'choice') {
        each(cmd.choice, (r, j) => {
          if (!isObj(r)) return;
          conditions(r.when, `${p}.choice[${j}].when`);
          script(r.do, `${p}.choice[${j}].do`);
        });
      }
    });
  };

  // every place a pack holds a script or a condition (the compiler's _scripts and _all_conditions, and the gates' `do`)
  script(pack.start, 'start');
  if (isObj(pack.scenes)) for (const [id, s] of Object.entries(pack.scenes)) script(s, `scenes.${id}`);
  if (isObj(pack.talks)) {
    for (const [who, list] of Object.entries(pack.talks)) {
      each(list, (t, i) => {
        if (!isObj(t)) return;
        const p = `talks.${who}[${i}]`;
        conditions(t.when, `${p}.when`);
        script(t.do, `${p}.do`);
        each(t.replies, (r, j) => {
          if (!isObj(r)) return;
          const q = `${p}.replies[${j}]`;
          conditions(r.when, `${q}.when`);
          script(r.do, `${q}.do`);
          if (isObj(r.then)) script(r.then.do, `${q}.then.do`);
        });
      });
    }
  }
  each(pack.things, (th, i) => {
    if (!isObj(th)) return;
    const p = `things[${i}]`;
    conditions(th.show, `${p}.show`);
    each(th.says, (e, j) => {
      if (!isObj(e)) return;
      const q = `${p}.says[${j}]`;
      conditions(e.when, `${q}.when`);
      script(e.do, `${q}.do`);
      each(e.choice, (r, k) => {
        if (!isObj(r)) return;
        conditions(r.when, `${q}.choice[${k}].when`);
        script(r.do, `${q}.choice[${k}].do`);
      });
    });
  });
  each(pack.triggers, (t, i) => {
    if (!isObj(t)) return;
    const p = `triggers[${i}]`;
    if (!kinds.includes(t.on)) warn(`${p}.on`, `the trigger kind "${t.on}" is not in the schema's triggers`);
    // engine audit D1: a once trigger is marked used by its id, kept in the save; with none, the save held a null
    if (t.once && (typeof t.id !== 'string' || !t.id)) warn(`${p}.id`, 'a once trigger needs an id (it is kept in the save as used)');
    conditions(t.when, `${p}.when`);
    script(t.do, `${p}.do`);
  });
  each(pack.gates, (g, i) => {
    if (!isObj(g)) return;
    conditions(g.until, `gates[${i}].until`);
    script(g.do, `gates[${i}].do`);
  });
  for (const key of WHEN_LISTS) each(pack[key], (e, i) => { if (isObj(e)) conditions(e.when, `${key}[${i}].when`); });

  if (counts) { counts.commands = nCommands; counts.conditions = nConditions; }
  return out;
}

/**
 * Write the warnings through `log`: one count line, then at most `show` warnings, one a line. Nothing when there are none.
 * @param {Array<{file:string, path:string, what:string}>} list
 * @param {function(string)} log
 * @param {number} show
 */
export function reportWarnings(list, log, show) {
  if (!Array.isArray(list) || list.length === 0) return;
  const shown = list.slice(0, show);
  log(`schema check: ${list.length} warning(s) in the game's packs against core/schema.json` +
    (shown.length < list.length ? `; the first ${shown.length} (all of them: window.__game.warnings):` : ':'));
  for (const w of shown) log(`  ${w.file}: ${w.path}: ${w.what}`);
}

/**
 * Engine audit D4: the names the conditions of the merged pack read that nothing in the game knows: has:<item> not in the items,
 * done:/active:/stage:<quest> not in the quests, a flag no set-flag, no pack's begins and no trigger or thing id sets. A list for
 * the data-check to print, not a refusal (the engine sets some flags itself: those are listed by `known`).
 * @returns {{name: string, where: string}[]}
 */
export function unknownNames(pack, items, game, known) {
  const flags = new Set(known || []), out = [], seen = new Set();
  for (const p of (game && game.packs) || []) if (p.begins) flags.add(p.begins);
  (function walk(o) {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!isObj(o)) return;
    if (typeof o['set-flag'] === 'string') flags.add(o['set-flag']);
    if (Array.isArray(o.pick)) for (const f of o.pick) if (typeof f === 'string') flags.add(f);
    Object.values(o).forEach(walk);
  })(pack);
  const quests = (pack && pack.quests) || {};
  const look = (c, where) => {
    if (typeof c !== 'string') return;
    let q; try { q = parse(c); } catch { return; }
    while (q && q.form === 'not') q = q.inner;
    if (!q) return;
    let bad = false;
    if (q.form === 'has') bad = !items[q.id];
    else if (q.form === 'done' || q.form === 'active' || q.form === 'stage') bad = !quests[q.id];
    else if (q.form === 'flag') bad = !flags.has(q.id);
    const name = q.form === 'flag' ? q.id : `${q.form}:${q.id}`;
    if (bad && !seen.has(name)) { seen.add(name); out.push({ name, where }); }
  };
  (function walk(o, at) {
    if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${at}[${i}]`)); return; }
    if (!isObj(o)) return;
    for (const [k, v] of Object.entries(o)) {
      if (['when', 'show', 'until', 'if'].includes(k)) (typeof v === 'string' ? [v] : Array.isArray(v) ? v : []).forEach((c) => look(c, `${at}.${k}`));
      else walk(v, `${at}.${k}`);
    }
  })(pack, 'pack');
  return out;
}
