# Engine v2, card HA (queue round V2HA): the arrow over what A would use (step 840)

The author, 28 Nov: "it would be very nice for somehow a small indicator to appear when you come close something you can interact
with"; of the four mockups (board/designs/interact-hint/) he chose B: a small arrow over the thing itself.

**Done outside the card** (Claude): the arrow's look is data, `data/layouts.json` "hint" (six pixel rows, dark edge and gold middle,
the offsets over a thing and over a person's head, a 1 px bob every 400 ms). After the card lands Claude wires it in `main.js`
(create it after the walk; `engine.hint.update()` in onFrame) and checks it in the real game (review test).

**Step** 840 (model): new `systems/hint.js`, `createHint(engine)` -> `{update}`: the arrow over the faced person, thing or counter
while Rowan stands still on the walking map; hidden otherwise; rects made once.

**Checked 28 Nov** in a scratch copy of game-v2: step 840 fails today (no file) and passes with a reference (then thrown away).
