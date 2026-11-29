# Engine v2, card AF (queue round V2AF): the arrow for anything near Rowan (step 876)

The author's playthrough, 29 Nov: "Yellow arrows should appear as you walk close to something, not just standing directly there."
**876** (systems/hint.js) looks further out than the cells beside Rowan: out to `layouts.hint.near` steps (data; 2 in the game),
nearest first. A still needs Rowan beside the thing (walk.js is unchanged): the arrow says "there is something here".
**Checked 29 Nov** in a scratch copy: step 876 fails today and passes with the reference below; steps 864 and 865 still pass.
