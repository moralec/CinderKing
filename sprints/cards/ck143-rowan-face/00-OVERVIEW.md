# Card run CK143 (Rowan v3): Rowan drawn by Retro Diffusion, like the other characters

Since CK136 the game draws Rowan v2 (Gemini). The author chose the Retro Diffusion figure instead (26 Nov: "lets stay with the retrodifussion and lets forget about changing outfits for now. Lets move to wire this in"): the same look in all nine sheets, so every outfit shows him the same. His face is now redrawn pixel by pixel on every frame in the other characters' style (big dark eyes with a highlight, brows, cheeks, mouth; author, 26 Nov: "great", and "merge ... and do this in one go"). The author approved Rowan's new design (26 Nov: "This is great. Approved. Now we need the other outfits" and "oufits are awesome"): golden
hair, warm skin, a blue-grey tunic and a brown cloak over one shoulder, drawn in 8 looks (`Outfit.frame()`: 0 tunic, 1 leather, 2 chain
mail, 3 half-plate, +4 with a shield). Today the game draws Rowan from `assets/people/rowan.png` and `assets/people/rowan-0.png` to
`rowan-7.png`: one row of 10 frames of 48 x 48 (down0 down1 down2 left0 left1 right0 right1 up0 up1 up2). The new sheets have exactly
that layout and size. **One card**, **light** (no gate chunk), from the build of the run before. **Only pictures change**: no code, no data.

| step | what the player gets | kind of step |
|---|---|---|
| 360 | Rowan is drawn in the same pixel-art style as everyone else (Retro Diffusion), golden hair, warm skin, blue-grey tunic; one look in every outfit for now | **copies** (nine pictures replaced) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck143-rowan-face/tests/chunk-360.mjs` in the game folder (3 to 5 min). The test checks the
copies, then plays a new game and looks at the hero. A FAIL line says what a player could not see. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold. **Touch only the nine files the step names.**
- **The pictures are copied, never redrawn or edited.** `data/people.json`, `js/people.js` and `js/outfit.js` do not change.
