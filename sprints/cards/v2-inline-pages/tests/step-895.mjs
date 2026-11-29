// step 895 (pages/sheet.js inline): node plans/v2-inline-pages/tests/step-895.mjs (build folder)
// The character sheet in the inline frame (board/designs/inline-all "Character", approved 29 Nov): the item screen's ground, panel and
// strip; the title in capitals; face, level, HP and XP bars; the six scores; the four numbers (a soft label and its value); the strip
// says how far the next level is; no keys line (the author, 29 Nov: "remove any 'B: Back' messages as this is universal"). B closes.
// Self-contained: the words and the layout are set here as the card's data-proposal has them.
const STEP = 'step-895';
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
const dog = setTimeout(() => { console.log(`FAIL ${STEP}: no answer in 150 s`); process.exit(1); }, 150000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
const press = async (...keys) => { for (const k of keys) { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(200); } };
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
const words = () => g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'page').map((t) => ({s: t.text, x: t.x, y: t.y, w: t.w}))`);
const boxes = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'page' && d.kind === 'box').map((d) => [d.x, d.y, d.w, d.h])`);
const pageParts = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'page').length + __main.engine.text.drawn().filter((t) => t.layer === 'page').length`);
// every word inside the panel or inside the strip
const inside = (w, P, S) => [P, S].some(([x, y, bw, bh]) => w.x >= x && w.x + (w.w || 0) <= x + bw && w.y >= y && w.y + 8 <= y + bh);
const noKeys = (ws) => !ws.some((w) => /\bB\b|START|\bA:/.test(w.s));
const LAY = {"note": "the character sheet inline (card V2IP, board/designs/inline-all 'Character', approved 29 Nov): the item screen's panel and strip (layouts.itemscreen), the capitals title, Rowan's face, level, HP and XP bars, the six scores and the four numbers; the strip says how far the next level is. No keys line (the author: B is universal)", "ground": "#d0d8c0", "panel": [4, 4, 312, 170], "strip": [4, 178, 312, 58], "title": [12, 12], "portrait": [14, 26], "portrait_back": "#3a3430", "frame": "#203020", "level": [92, 28], "bar_back": "#d0d4c4", "bar_edge": "#203020", "hp": {"label": [92, 44], "bar": [116, 45, 90, 6], "value": [214, 44], "ink": "#58a048", "low_ink": "#c84830", "low": 0.3}, "xp": {"label": [92, 58], "bar": [116, 59, 90, 6], "value": [214, 58], "ink": "#e0b030"}, "abilities": {"x": 14, "y": 100, "gap": 11, "order": ["str", "dex", "con", "int", "wis", "cha"]}, "right": {"x": 150, "value_x": 246, "y": 100, "gap": 11, "order": ["attack", "damage", "ac", "speed"]}, "lines": [[12, 186], [12, 200]]};
const WORDS = {"labels": {"attack": "Attack", "damage": "Damage", "ac": "Armor Class", "speed": "Speed"}, "speed_value": "{speed} ft", "strip": "Level {level}. {left} XP to level {next}.", "strip_max": "Level {level}.", "foot": ""};
try {
  await g.ev(`const c = __main.engine.content; c.layouts.character = ${J(LAY)}; Object.assign(c.texts.sheet, ${J(WORDS)}); return 1`);
  const H = await g.ev(`const s = __main.engine.state, r = __main.engine.content.srd.rules; s.hero.xp = 85; s.hero.level = 1;
    return {name: s.hero.name, cls: s.hero.cls, next: r.level_xp[1], max: r.level_xp.length}`);
  const base = await pageParts();
  await g.ev(`window.__SH = 'open'; import('/pages/sheet.js').then((m) => m.openSheet(__main.engine)).then(() => { window.__SH = 'closed'; }, (x) => { window.__SH = 'threw ' + x.message; }); return 1`);
  await g.wait(900);
  must(await top() === 'page:sheet', `the sheet is the top mode (got ${await top()})`);
  const bx = await boxes();
  must(bx.some((b) => J(b) === J(LAY.panel)) && bx.some((b) => J(b) === J(LAY.strip)), `the panel ${J(LAY.panel)} and the strip ${J(LAY.strip)} are drawn (boxes ${J(bx)})`);
  const ws = await words();
  const at = (s) => ws.find((w) => w.s === s);
  const title = (H.name + ', ' + H.cls).toUpperCase();
  must(at(title) && at(title).x === LAY.title[0] && at(title).y === LAY.title[1], `the title "${title}" at ${J(LAY.title)} (${J(at(title))})`);
  const strip = `Level 1. ${H.next - 85} XP to level 2.`;
  must(at(strip) && at(strip).x === LAY.lines[0][0] && at(strip).y === LAY.lines[0][1], `the strip says "${strip}" at ${J(LAY.lines[0])} (words ${J(ws.map((w) => w.s))})`);
  must(noKeys(ws), `no keys line: no "B ...", "START", "A:" (words ${J(ws.map((w) => w.s))})`);
  must(!ws.some((w) => /^ABILITY|^ATTACK$|^DEFENSE$/.test(w.s)), 'no old headings (ABILITY SCORES, ATTACK, DEFENSE)');
  const ac = at('Armor Class');
  must(ac && ac.x === LAY.right.x && ac.y === LAY.right.y + 2 * LAY.right.gap, `"Armor Class" at x ${LAY.right.x}, the third number's row (${J(ac)})`);
  must(ac && ws.some((w) => w.x === LAY.right.value_x && w.y === ac.y && /^\d+$/.test(w.s)), 'its value in the value column, same row');
  must(ws.some((w) => w.x === LAY.right.value_x && /^\d+ ft$/.test(w.s)), 'the speed as "<n> ft"');
  const ab = ws.filter((w) => w.x === LAY.abilities.x && /^(STR|DEX|CON|INT|WIS|CHA) /.test(w.s));
  must(ab.length === 6 && ab.every((w, j) => w.y === LAY.abilities.y + j * LAY.abilities.gap), `six scores from y ${LAY.abilities.y}, ${LAY.abilities.gap} apart (${J(ab.map((w) => [w.s, w.y]))})`);
  must(ws.some((w) => w.s === 'Level 1' && w.x === LAY.level[0] && w.y === LAY.level[1]), 'the level at its place');
  const out = ws.filter((w) => !inside(w, LAY.panel, LAY.strip));
  must(out.length === 0, `every word inside the panel or the strip (out: ${J(out)})`);
  await press('b'); await g.wait(300);
  must(await g.ev('return window.__SH') === 'closed' && await top() === 'walk', `B closes the sheet (${await g.ev('return window.__SH')}, top ${await top()})`);
  must(await pageParts() === base, `nothing left drawn (page parts ${base} -> ${await pageParts()})`);
  // at the last level: the strip says only the level
  await g.ev(`const s = __main.engine.state, r = __main.engine.content.srd.rules; s.hero.level = r.level_xp.length; s.hero.xp = r.level_xp[r.level_xp.length - 1]; return 1`);
  await g.ev(`window.__SH = 'open'; import('/pages/sheet.js').then((m) => m.openSheet(__main.engine)).then(() => { window.__SH = 'closed'; }); return 1`);
  await g.wait(900);
  const ws2 = await words();
  must(ws2.some((w) => w.s === `Level ${H.max}.` && w.x === LAY.lines[0][0] && w.y === LAY.lines[0][1]), `at the last level the strip says "Level ${H.max}." (${J(ws2.filter((w) => w.y >= LAY.strip[1]).map((w) => w.s))})`);
  await press('b'); await g.wait(300);
  const errs = typeof g.errors === 'function' ? await g.errors() : (g.errors || []);
  must(errs.length === 0, `no page errors (${errs.slice(0, 2).join('; ')})`);
} catch (x) { must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close();
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
