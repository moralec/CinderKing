# Engine v2, card CU (queue round V2CU): the current chapter (step 869)

Design systems-before-ch1, piece 4 (approved 29 Nov). The state knows which chapter is being played (`chapter`, `P` for the
Prologue), saves and loads it, and a condition `chapter:<id>` is true only in that chapter, so a chapter's talks and triggers are live
only in it. **Checked 29 Nov**: the test fails today and passes with the reference.
