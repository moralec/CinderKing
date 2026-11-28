# Engine v2, card BL (queue round V2BL, after V2BR2): the battle as the approved picture: shadows, and a backdrop per place (step 835)

Plan of the next 8 hours, block 2 item 9 ("the backdrop per place, shadows and the ridge of ref-battle.png"). The approved battle
picture (`board/designs/screen-320/ref-battle.png`, card CK-161B) is the "town" backdrop of `data/backdrops.json` (sky, the ridge,
the ground: every colour and height matches) with a shadow under Rowan and under the foe. The game drew neither shadow, and the
Prologue's two fights named no backdrop, so both showed the plain default (no ridge to speak of).

**Done outside the card** (Claude, 28 Nov): `layouts.battle.shadows` read off the picture (the shadow is the ground darkened by a
quarter: black at alpha 0.25, one rect a row); a "cellar" backdrop (stone wall, barrels, the stone floor: colours of the painted
cellar room) in `data/backdrops.json`; the story compiler stages the Ham Thief's fight with `backdrop: "cellar"` and the wheat
field's rats with `backdrop: "town"` and checks a backdrop names a biome (tools/story/emit_engine.py, its tests pass); `data/story/P.json`
recompiled (two lines differ: the two backdrops); `main.js` (a cloud file, D37) passes a scripted battle's `backdrop` to `fight`
(only when the step gives one). Card V2BA's test game data has the shadows too, so its tests keep passing.

**Step** 835 (model): `systems/battle.js` draws the two shadows after the backdrop, before the two pictures.

**Checked 28 Nov** in a scratch copy of game-v2: step 835 fails today and passes with a three-line reference (then thrown away),
including pixel compares with the approved picture in headless Chromium; with it every landed card's tests (V2BA's 670-675 among
them) and the review tests pass.
