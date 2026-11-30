# Step 343: the crypt drawn from its painting; the Restless Crypt end to end

Feature: **paint** (pictures to copy; a data edit; no code)

**The change** (the author, 25 Nov). The approved painting of floor 1 (`assets/paint/crypt.png`, 384 x 256, the torchlight painted in)
and its over picture (the throne's crown and the tops of the pillars and the stone chair, drawn above Rowan: `assets/paint/crypt-over.png`)
become the crypt's pictures: the engine of step 198-199 (`js/paint.js`) draws a map from `data/paint.json` and hides its tiles. Then the
main quest is played as the player will: Maren, Brother Tobin, the chest, the gate, the crypt, the Gravecaller, back up the stair, the
bell to Maren.

**Files.** `assets/paint/crypt.png`, `assets/paint/crypt-over.png` (copies); `data/paint.json`.

**Do.**
1. Copy, do not open or redraw:

```
cp plans/ck74-crypt-floor1/assets/crypt.png assets/paint/crypt.png
cp plans/ck74-crypt-floor1/assets/crypt-over.png assets/paint/crypt-over.png
```

2. `data/paint.json`, in `"maps"`, after the `"town"` entry (mind the comma after its `}`), add:

```json
  "crypt": {
   "image": "assets/paint/crypt.png",
   "over": "assets/paint/crypt-over.png"
  }
```

   The `"town"` entry and the `"note"` stay as they are. Check it is still JSON: `python3 -c "import json; json.load(open('data/paint.json'))"`.

**Contract.** The two files are the copies (same bytes). In the crypt `G.scene.paint` shows `paint-crypt` (384 x 256), `G.scene.paintOver`
`paint-crypt-over` above the hero, no tile layer shown. The Restless Crypt with the keys: stage 1 at Maren, 2 at Tobin, 3 at the chest, 4
at the gate (forest 27,13), up into crypt 11,3, the Gravecaller at 5,4 (stage 5), back to 11,3 and up the stair to forest 27,14, Maren:
the quest done, gold paid, the bell taken.

**Acceptance test.** `node plans/ck74-crypt-floor1/tests/chunk-343.mjs` (about 4 min).
