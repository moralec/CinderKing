# Engine v2, card RV (queue round V2RV): the road lines in Rowan's voice (step 855)

The author, 28 Nov: "everytime certain self reflection appears it should include his face". Rowan's thoughts in things and scripts
are said as him by data (`say` with `who: rowan`, the story compiler's STAGING "thoughts"); the road lines (the gates' lines, e.g.
"The coast road. Wreckers out that way, Pella says.") are said by systems/walk.js with no speaker. After this card a gate may carry
`who` and `mood`; Claude then gives the four roads' gates `who: rowan` in the compiler (the honest Chapter 1 end stays narration).

**Step** 855 (model): `systems/walk.js`, both places that say a gate's line pass the gate's `who`/`mood` when it has `who`.

**Checked 28 Nov** in a scratch copy of game-v2: step 855 fails today and passes with a reference (then thrown away).
