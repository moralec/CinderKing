# Engine v2, card TX (queue round V2TX): the text block part (step 871)

Design systems-before-ch1, piece 6 (approved 29 Nov). The item card v3 (approved 28 Nov: Story, Characteristics, Special features on
parchment) and every later screen need the same thing: a red heading with a thin rule under it, then text wrapped into the space
and cut with "..." when it does not fit. One shared part in `pages/parts.js` instead of each page doing it again. **Checked 29
Nov**: the test fails today and passes with the reference.
