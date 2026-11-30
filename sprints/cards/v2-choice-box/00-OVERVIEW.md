# Card V2CX: A selects, B goes back (the box of choices on the one item screen)

Round V2CX, steps 893-894. (The round name V2CB was taken by an old round.)

**What the author asked, 29 Nov** (approved "1 OK perfect" on the mock https://claude.ai/artifact/8pMACWZq1FB8FSdbZVwvyG):
- "Lets also remove any 'B: Back' messages as this is universal."
- "A: always select B: always back. For items that have more options (equip, look, buy, etc) we use the floating options like we
  have in the battle. So basically A is always select, B is back and anything that requires a decision is about moving the arrows
  like in a conversation."
- "Default action should always be 'look' before anything that has a real implication (buy, drink). We should put the action menu
  always in the same spot so its predictable."

**How it plays** (reference-shot-bag.png, reference-shot-buy-poor.png):
- No screen of the item family prints a keys line ("A drink   START look closer   B back" goes).
- A on a thing with an action opens a small box in the battle menu's style (cream card, `>` cursor, rows 14 apart), always at the item
  panel's bottom right corner: `>Look` first, then the action (Drink, Wear, Read, Buy, Sell, Take). Up and down move, A picks, B closes
  the box. Look opens the look-only item card (step 880).
- A thing with no action (a keepsake) has one choice, Look: A opens the card at once.
- TAKE ALL has one choice: A does it.
- Buy and Sell need no question in the strip any more (Look first is the guard); with too little gold Buy is grey and says so.

**Steps:**
- 893 `pages/itemscreen.js`: the box, A/B/arrows, no keys line (chunk-893.md). My bag and a barrel use it unchanged (their actions'
  verbs are shown with a capital).
- 894 `pages/trade.js`: Buy/Sell without `ask`; Buy `grey` with too little gold (chunk-894.md).

**Data (data-proposal/install.py, run from the build folder BEFORE queuing):** `layouts.itemscreen.choices` (where the box sits),
`texts.itemscreen.look_choice` ("Look"); and the data-only removals of the "B ..." words elsewhere: `texts.journal.back`,
`texts.sheet.foot`, `texts.card.keys_back` emptied; `texts.card.keys_do/keys_buy/keys_poor/keys_sell` lose "  B back";
`texts.shop.keys` loses "  B: leave"; `texts.book.hint` loses "B: close   ". Each is changed only from its known old value.

**Not in this card (need engine code elsewhere):** the item card's own keys line in the do/buy/sell contexts still says "A ..." (gear
and the old shop page use them; the gear screen is to be rebuilt on the shared parts); the talk box has no B words.

## Tests that change by design (checked 30 Nov on scratch copies)

These were run on a clean copy of game-v2 and on the reference (the new itemscreen.js and trade.js, with install.py applied).

- **Main suite** (`node tests/run.mjs --v2`): the same on both, 46 pass and 1 fail. The one failure is `story.play.P`, which was failing before this card.
- **Steps 893 and 894**: fail on the clean copy and pass on the reference.
- **Fail on the reference only because of this design** (they expect a keys line, A acting at once, or a "?" question). These go to `sprints/v2-superseded.txt` when the card lands:
  - step-884: also a page error, because its setup replaces layouts.itemscreen and texts.itemscreen with its own, which have no `choices` or `look_choice`.
  - step-885.
  - step-886.
  - step-887: times out after the earlier checks fail.
- **step-881** already fails on the clean copy and is already in `v2-superseded.txt`.
- **r-tests to update** (Claude's files):
  - r27-items: the Moonpetal card's keys line is now "".
  - r45-item-card-real: the buy and sell card keys lose "  B back".
  - r52-containers-real: taking an item is now A, down, A.
- **Unchanged**: steps 880, 882 and 883, and r29 and r31 pass on both copies.
