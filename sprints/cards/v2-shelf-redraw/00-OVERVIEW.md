# Engine v2, card BR2 (queue round V2BR2, after V2BR): the shelf page is drawn anew, not over the old one (step 834)

A regression inside card V2BR, found 28 Nov: its run passed steps 792-797 one by one, but step 797's work on `pages/reader.js` left
`drawShelf` without its first line (destroying the view before drawing it), so Up, Down and B back to the shelf draw a second shelf
over the first one: card V2BR's step 795 test fails ("the shelf is drawn once, not over the old one (44 rectangles)"). (Step 798 did not
pass in the run either: step 791 had written `data/texts.json` anew with only seven of its keys; Claude rebuilt the file from HEAD with
the asset's `book` and landed the card's files by hand, and step 791's test now checks every key.)

One step: `drawShelf` destroys what is drawn before it draws.

Checked 28 Nov in a scratch copy of game-v2 with V2BR's files: step 834 fails today (step 795 fails) and passes with a one-line reference
fix (then thrown away); with it the review tests r22, r29, r30, r31 pass.
