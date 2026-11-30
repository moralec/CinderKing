# Engine v2, card PK (queue round V2PK): every chapter's pack, merged into one (step 868)

Design systems-before-ch1, piece 4 (approved 29 Nov). `data/game.json` lists one pack per chapter; the game reads only the first.
After this card it reads all of them and merges them into the one `content.pack` the engine already reads, so Chapter 1 can be a
second file of data. **Checked 29 Nov**: the test fails today and passes with the reference.
