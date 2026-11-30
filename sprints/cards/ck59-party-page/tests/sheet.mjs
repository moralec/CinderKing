// sheet.mjs - what the step tests of CK59 share: the Party sheet as the player sees it (texts, places, pixels).
export const PAPER = [0xf8, 0xf8, 0xe8];
export const near = (a, b, d = 40) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < d;
export const strip = (l) => l.replace(/^\s*[>▶►]\s*/, '').trim();

/** gear as a set-up (never the thing under test): the slots given, every other slot empty */
export async function gear(t, eq = {}) {
  await t.ev(`(() => { G.hero.equipment = Object.assign({ weapon: null, armor: null, shield: null }, ${JSON.stringify(eq)}); Hero.refresh(); if (window.Outfit && Outfit.show) Outfit.show(); return 1; })()`);
}
/** START, the cursor to Party, A: the sheet */
export async function openSheet(t) {
  if (await t.ev('window.__game.menuOpen')) { await t.START(150); }
  await t.menu('Party'); await t.A(250);
}
/** nothing of the sheet overlaps, runs off the 256 x 192 screen or out of its paper (4..252 x 4..188) */
export async function clean(t, where) {
  const r = await t.ev(`({ over: T.overlaps(), off: T.offscreen(), out: T.texts().filter(a => a.scene === 'UI' && (a.x < 4 || a.y < 4 || a.x + a.w > 252 || a.y + a.h > 188)).map(a => JSON.stringify(a.text.slice(0, 30)) + ' at ' + a.x + ',' + a.y + ' size ' + a.w + 'x' + a.h) })`);
  const bad = [...r.over.map((x) => 'two texts overlap: ' + x), ...r.off.map((x) => 'off the screen: ' + x), ...r.out.map((x) => 'outside the sheet\'s paper: ' + x)];
  t.must(!bad.length, `${where}: ${bad.slice(0, 3).join(' | ')}`);
}
/** the text drawn that has a row (cursor stripped) equal to `row`: { x, y, w, h, text, rows } or null */
export async function textAt(t, row) {
  const all = await t.texts();
  return all.find((a) => a.rows.some((r) => strip(r) === row)) || null;
}
export async function placed(t, row, x, y, what) {
  const a = await textAt(t, row);
  t.must(a, `${what}: no line "${row}" is drawn (lines: ${JSON.stringify((await t.lines()).slice(0, 30))})`);
  t.must(Math.abs(a.x - x) <= 2 && Math.abs(a.y - y) <= 2, `${what}: "${row}" is drawn at ${a.x},${a.y}; the sheet puts it at ${x},${y}`);
  return a;
}
/** the hero's numbers as the game computes them */
export const hero = (t) => t.ev(`(() => { const h = G.hero; return { name: h.name, cls: h.cls, level: h.level, xp: h.xp, next: Rules.xpNext(h), hp: h.hp, max: h.maxHp, ac: h.ac, bonus: h.attack.bonus, dmg: h.attack.damage, gold: G.gold, stats: Hero.stats() }; })()`);
