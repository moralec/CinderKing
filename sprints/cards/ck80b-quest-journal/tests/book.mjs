// book.mjs - what the step tests of CK80 share: quests set up through the suite's hook, the journal as the player sees it.
export const PAPER = [0xf8, 0xf8, 0xe8], INK = [0x20, 0x30, 0x20], SOFT = [0x58, 0x70, 0x58], RED = [0xc0, 0x38, 0x28];
export const near = (a, b, d = 40) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < d;

/** the quests of the data, by id: { kind, i, q } */
export function quests(W) {
  const out = {};
  W.quests.main.forEach((q, i) => { out[q.id] = { kind: 'main', i, q }; });
  W.quests.side.forEach((q, i) => { out[q.id] = { kind: 'side', i, q }; });
  return out;
}
/** set-up: play quest `id` through its first `upto` steps (the suite's T.hookPlay), then close what it left open */
export async function playTo(t, W, id, upto) {
  const e = quests(W)[id];
  await t.ev(`T.hookPlay(${JSON.stringify(e.kind)}, ${e.i}, ${upto})`, 90000);
  await t.ev('T.shut()'); await t.ev('T.idle()');
}
/** START, the cursor to Quest, A: the journal */
export async function openBook(t) {
  if (await t.ev('window.__game.menuOpen')) await t.START(150);
  await t.menu('Quest'); await t.A(250);
}
/** nothing overlaps, runs off the 256 x 192 screen or out of the journal's paper (4..252 x 4..188) */
export async function clean(t, where) {
  const r = await t.ev(`({ over: T.overlaps(), off: T.offscreen(), out: T.texts().filter(a => a.scene === 'UI' && (a.x < 4 || a.y < 4 || a.x + a.w > 252 || a.y + a.h > 188)).map(a => JSON.stringify(a.text.slice(0, 30)) + ' at ' + a.x + ',' + a.y + ' size ' + a.w + 'x' + a.h) })`);
  const bad = [...r.over.map((x) => 'two texts overlap: ' + x), ...r.off.map((x) => 'off the screen: ' + x), ...r.out.map((x) => 'outside the journal\'s paper: ' + x)];
  t.must(!bad.length, `${where}: ${bad.slice(0, 3).join(' | ')}`);
}
export async function textAt(t, row) { return (await t.texts()).find((a) => a.rows.some((r) => r.trim() === row)) || null; }
export async function placed(t, row, x, y, what) {
  const a = await textAt(t, row);
  t.must(a, `${what}: no line "${row}" is drawn (lines: ${JSON.stringify((await t.lines()).slice(0, 24))})`);
  t.must(Math.abs(a.x - x) <= 2 && Math.abs(a.y - y) <= 2, `${what}: "${row}" is drawn at ${a.x},${a.y}; the journal puts it at ${x},${y}`);
  return a;
}
/** the drawn text whose rows, joined, read `s` (word wrap undone) */
export async function body(t, s) {
  const flat = (x) => x.replace(/\s+/g, ' ').trim();
  return (await t.texts()).find((a) => flat(a.rows.join(' ')) === flat(s)) || null;
}
