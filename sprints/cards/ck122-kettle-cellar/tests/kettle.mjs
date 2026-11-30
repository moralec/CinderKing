// kettle.mjs - what the steps of CK122 share: a new game, set-up travel, the hero's place, A through a talk or a fight.
// Set-up (travel, encounters off, the hero's HP in a fight) goes through the hook; every thing under test is done with real keys.
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a new game on the map, with no random fights */
export async function newGame(t) { await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); }
/** set-up: put the hero on map x, y (travel) */
export async function go(t, map, x, y) { await t.ev(`T.go(${JSON.stringify(map)}, ${x}, ${y})`); await t.ev('T.idle()'); }
/** where the hero is: "map x,y" */
export async function at(t) { const s = await t.state(); return `${s.map} ${s.x},${s.y}`; }
/** walk with the arrow keys; a warp at the end of a step changes the map; waits until the game is idle again */
export async function walk(t, dir, n = 1) { for (let i = 0; i < n; i++) { await t.arrow(dir, 60); await t.ev('T.idle(4000)'); await sleep(60); } await sleep(250); await t.ev('T.idle(4000)'); }
/** the person with this id, as the game places her: { id, map, x, y } */
export const person = (t, id) => t.ev(`(() => { const n = window.__game.npcs.find(n => n.id === ${JSON.stringify(id)}); return n ? { id: n.id, map: n.map, x: n.x, y: n.y } : null; })()`);
/** the Rats in the Kettle, as the hook shows it: { status, stage } */
export const rats = (t) => t.ev(`(() => { const q = window.__game.quests.side.find(q => q.id === 'cellar-rats'); return { status: q.status, stage: q.stage }; })()`);
/** A, then A through every page and every round of a fight (the hero cannot die: his HP is set high, a set-up); returns the pages read */
export async function press(t) {
  await t.A(120); const pages = []; let fought = false;
  for (let i = 0; i < 700; i++) { const st = await t.state();
    if (st.dialogue) { pages.push(st.page); await t.A(); }
    else if (st.battle) { if (!fought) { fought = true; await t.ev('TA.setHp(99999)'); } await t.A(); }
    else if (!st.idle) await sleep(30);
    else break; }
  if (fought) await t.ev('TA.setHp(T.hero().maxHp)');
  return { pages, fought };
}
/** the pictures drawn on the map's scene whose centre is on tile x, y */
export const drawnAt = (t, x, y) => t.ev(`T.sprites().filter(s => s.scene !== 'UI' && Math.floor(s.cx / 16) === ${x} && Math.floor(s.cy / 16) === ${y}).map(s => ({ key: s.key, frame: s.frame }))`);
