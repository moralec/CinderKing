# Card V2HL: a person's help line on the talk that gives their quest (step 993)

Play notes #5, the author on the handheld, 7 Dec: "We need some special voices for the missions. Like 'Rowan, help me' instead of
'Hello trouble'"; 9 Dec: "Help lines now so I can see it". The pack's `spoken` may give a person a third line, `help`
(story/drafts/SPOKEN.md; the compiler emits it since 9 Dec). It is heard **instead of** the greeting (hello or again) when the talk
about to run gives a quest: its `do` has a step `{quest: <id>, to: "advance"}` for a quest not yet given (no record, or stage 0 and not
done). Any other talk: hello on the first talk of a visit, again after, as now. A person with no `help` line: as now.

CinderKing's data has the lines and their voice files already (Orwyn, Elder Maren, Pella, Hale; inert until this card lands).

Test: `tests/step-993.mjs` (headless browser, CinderKing's folder as the game; V2M1's helper from the card folder). Checked 9 Dec in an
engine-only build: fails before, passes with the reference diff.

## Rules

Touch only `systems/converse.js`. Never edit a test. Do not create `data/`.
