# Step 404: js/talkbox.js: the whole portrait in the conversation box (64 x 64)

Feature: **screen** (code)

**The change.** The bigger screen has room for the whole portrait: the face square becomes 64 x 64 and shows the full picture (shoulders and all), not the 48 x 48 crop.

**Files.** `js/talkbox.js` only.

**Do.**

1. In `js/talkbox.js`, this:

```
FACE: 48,
```

   becomes

```
FACE: 64,
```

2. In `js/talkbox.js`, this (it is there twice: change both):

```
add(ui.add.image(FX - 8, y0 + 4, key).setOrigin(0, 0).setCrop(8, 2, F, F).setDepth(11))
```

   becomes

```
add(ui.add.image(FX, y0 + 6, key).setOrigin(0, 0).setDepth(11))
```

**Contract.** In a conversation the person's portrait is drawn whole, 64 x 64, in its frame at the left of the box.

**Acceptance test.** `node plans/ck161b-hud/tests/chunk-404.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/talkbox.js`.
