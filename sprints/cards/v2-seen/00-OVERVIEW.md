# Engine v2, card SN (queue round V2SN): a book chapter read and a fight ended are recorded (step 870)

Design systems-before-ch1, piece 5a (approved 29 Nov): the play report tells the author what he has not yet played. Two of the
places that record it: the book reader (a chapter counts as read when its last page is on screen) and the battle (a fight counts
when it closes). Both add an id to `state.seen.ids`, once. Nothing reads it in the game. **Checked 29 Nov**: the test fails today
and passes with the reference.
