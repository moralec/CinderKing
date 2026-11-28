# Engine v2, card PP3 (queue round V2PP3, after V2PP2, before V2BR): say rejects again when a page cannot be drawn (step 833)

A regression of card V2PP2, found by its landing pipe on 28 Nov: card V2TA's step 583 froze ("an unknown who rejects naming it"):
V2PP2's step 830 made `talk.say` catch every error to let B leave a page, so an unknown speaker, an unknown mood or a page too long
for the box never settles. One step: only B's way out is swallowed; every other error rejects the `say`, as before.

Checked 28 Nov in a scratch copy of game-v2 at 1f9eee7: step 833 fails today (the three errors pending, with and without `{skip}`, and
on a second page) and passes with a two-line reference fix (re-throw in the `catch` unless the page was left with B), which was then
thrown away; with it steps 583, 830 and 831 pass too.
