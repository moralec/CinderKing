# Card run CK136 (Rowan v2): the new Rowan in his 8 looks

The author approved Rowan's new design (26 Nov: "This is great. Approved. Now we need the other outfits" and "oufits are awesome"): golden
hair, warm skin, a blue-grey tunic and a brown cloak over one shoulder, drawn in 8 looks (`Outfit.frame()`: 0 tunic, 1 leather, 2 chain
mail, 3 half-plate, +4 with a shield). Today the game draws Rowan from `assets/people/rowan.png` and `assets/people/rowan-0.png` to
`rowan-7.png`: one row of 10 frames of 48 x 48 (down0 down1 down2 left0 left1 right0 right1 up0 up1 up2). The new sheets have exactly
that layout and size. **One card**, **light** (no gate chunk), from the build of the run before. **Only pictures change**: no code, no data.

| step | what the player gets | kind of step |
|---|---|---|
| 356 | Rowan is the new Rowan, walking in four facings, in every armour and with or without a shield | **copies** (nine pictures replaced) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck136-rowan-v2/tests/chunk-356.mjs` in the game folder (3 to 5 min). The test checks the
copies, then plays a new game and looks at the hero. A FAIL line says what a player could not see. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold. **Touch only the nine files the step names.**
- **The pictures are copied, never redrawn or edited.** `data/people.json`, `js/people.js` and `js/outfit.js` do not change.
