// notes.mjs - the words of step 306 (card CK-121): what each quest thing is for, in Rowan's voice (use_note), and what it did (used_note)
export const USE = {
 "healing-draught": "Elder Maren's draught. I'll drink it when I'm hurt.",
 "crypt-key": "It should open the crypt gate in the Thornwood.",
 "gravecallers-bell": "The bell that woke the dead. Someone wise should see it.",
 "thornwood-charm": "Elder Maren's thanks. I'll keep it close.",
 "ashen-ledger": "Loremistress Quill wants to read this ledger.",
 "ashen-sigil": "The Loremistress should see this seal.",
 "moonstone-rubbing": "The Loremistress should read this rubbing.",
 "letter-of-passage": "The dwarves of Karn Doruhl should let me in with this.",
 "star-iron-ingot": "Only a dwarf smith could work this metal.",
 "unquenched-blade": "It must be quenched in winter's heart.",
 "heart-of-rime": "Brakka Ironvein can quench the blade in this.",
 "cinder-key": "It should open the Cindergate.",
 "pale-note": "Who is V? Someone who knows old hands should see this.",
 "lighthouse-lens": "Old Corwin needs this back in his lamp.",
 "oldkings-circlet": "Sister Averil wants to bless this circlet.",
 "venom-sac": "Hakim Nour is waiting for this venom.",
 "canopic-jar": "Nessa Quickfingers will want to see this jar.",
 "mabels-reply": "Greta Fenn in Pinewatch should read this.",
 "torn-tally": "Corin Ashwalker should have this tally.",
 "edmunds-knife": "Someone on Greywether Moor may know this knife.",
 "widows-lamp": "Sister Averil should keep this lamp lit.",
 "bone-gull": "Nan Saltwhistle in Saltmere should have this gull.",
 "brass-key": "It should open Father's old chest by my bed."
};
export const USED = {
 "crypt-key": "It opened the crypt gate, then crumbled to rust.",
 "cinder-key": "It opened the Cindergate. The way is clear.",
 "brass-key": "It opened Father's chest. His gear is mine now."
};
export const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
/** open the old chest by the bed with the Brass Key, by keys (set-up: the key is put in the bag, Rowan stands by the chest) */
export async function openChest(t) {
  const lock = t.json().loot.locked[0];
  await t.ev(`(() => { const a = window.__game.actions; a.setEncounters(false); a.addItem('brass-key'); return 1; })()`);
  const s = await t.ev(`T.standBy(${JSON.stringify({ map: lock.room, x: lock.x, y: lock.y })})`); await t.arrow(s.dir, 120); await t.A(200);
  const pages = [];
  for (let i = 0; i < 12 && (await t.state()).dialogue; i++) { const p = flat((await t.state()).page); pages.push(p); if (/^(You found|Found:) /.test(p)) await t.B(200); else await t.A(200); }
  return pages;
}
/** START, Items, the cursor to the thing, A: the texts of its item card (depth 13), top to bottom */
export async function cardOf(t, name) {
  await t.ev('T.shut()'); await t.START(200); await t.menu('Items'); await t.A(200);
  if (!(await t.cursorTo(new RegExp('^' + name.slice(0, 10)), { max: 14 }))) throw new Error(`the cursor never reaches ${name} in the Items list`);
  await t.A(250);
  const tx = await t.ev(`T.texts().filter(x => x.depth === 13).sort((a, b) => a.y - b.y || a.x - b.x).map(x => ({ text: x.text, x: x.x, y: x.y }))`);
  await t.ev('T.shut()');
  return tx;
}
