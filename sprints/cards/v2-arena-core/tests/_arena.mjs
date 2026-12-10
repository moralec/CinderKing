// The arenas, heroes and foes the step tests of card V2AC use (numbers from the mock-up the author played, design action-battle).
export const ROOM = { w: 256, h: 192, wall: 16, hero: [64, 96], foe: [192, 96] };
export const ROWAN = { hp: 20, maxHp: 20, ac: 15, attack: 5, damage: '1d8+3', moves: { speed: 62, reach: 26, swing: 0.25, round: 1.3 } };
export const RISEN = { name: 'Risen', hp: 22, ac: 8, attacks: [{ bonus: 3, damage: '1d6+1' }],
  moves: { speed: 20, reach: 26, enter: 0.5, tell: 0.75, recover: 0.85, round: 1.3, bold: 4 } };
export const WOLF = { name: 'Wolf', hp: 11, ac: 13, attacks: [{ bonus: 4, damage: '2d4+2' }],
  moves: { speed: 52, reach: 40, enter: 0.5, tell: 0.45, recover: 0.6, round: 1.3, bold: 4 } };
export const copy = (x) => JSON.parse(JSON.stringify(x));
// scripted dice: the test says what each die gives and sees which were asked for
export const fake = (ints = [], rolls = [], nexts = []) => { const r = { calls: [] };
  r.int = (k) => { r.calls.push('int(' + k + ')'); if (!ints.length) throw new Error('the fake dice were asked for one int too many'); return ints.shift(); };
  r.roll = (d) => { r.calls.push(d); if (!rolls.length) throw new Error('the fake dice were asked for one roll too many (' + d + ')'); return rolls.shift(); };
  r.next = () => { r.calls.push('next'); if (!nexts.length) throw new Error('the fake dice were asked for one next too many'); return nexts.shift(); };
  return r; };
// run n steps with keys(i, arena) and gather every event, each with the step it came in
export const run = (A, a, n, keys) => { const out = []; for (let i = 0; i < n; i++) for (const e of A.step(a, keys ? keys(i, a) : {})) out.push({ ...e, at: a.steps }); return out; };
export const gap = (a) => Math.hypot(a.hero.x - a.foe.x, a.hero.y - a.foe.y);
// the state without the dice (for comparing two arenas)
export const bare = (a) => JSON.stringify({ ...a, dice: null });
