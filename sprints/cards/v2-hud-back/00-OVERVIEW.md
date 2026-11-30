# Engine v2, card HU (queue round V2HU): the HUD comes back (step 866)

The author, 28 Nov: "HUD is disappearing". Cause: a page closing under a non-walk mode (a scripted fight) never re-shows the HUD. input.pop tells the new top mode `resumed()`; the walk shows the HUD. **Checked 28 Nov**: the test fails today (part 3 reproduces the bug) and passes with the reference.
