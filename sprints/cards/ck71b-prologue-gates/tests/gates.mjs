// gates.mjs - helpers of card CK71B: a new game, talking to a quest's person with the keys, Orwyn's mission done (set-up)
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
/** a new game, with no random fights */
export async function newGame(t) { await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); }
/** the index of quest id in DB.world.quests[kind] */
export const idx = (t, kind, id) => t.ev(`DB.world.quests.${kind}.findIndex(q => q.id === ${JSON.stringify(id)})`);
/** stand by the person of the quest's first step (set-up), turn to them with the arrow key, A, read every page with A */
export async function talkTo(t, kind, i) {
  if ((await t.state()).dialogue) await t.ev('T.shut()');
  const s = await t.ev(`T.standBy(T.quest('${kind}', ${i}).steps[0].at)`);
  await t.arrow(s.dir, 120); await t.A(150); const pages = [];
  for (let k = 0; k < 60; k++) { const st = await t.state();
    if (st.dialogue) { pages.push(flat(st.page)); await t.A(); }
    else if (!st.idle) await sleep(30);
    else break; }
  return pages;
}
/** set-up: Orwyn's mission ("lost-things") played to its end through the hook */
export async function lostThingsDone(t) {
  const i = await idx(t, 'side', 'lost-things');
  await t.ev(`T.hookPlay('side', ${i})`, 90000); await t.ev('T.shut()');
  return t.ev(`Tales.status(DB.world.quests.side[${i}])`);
}
