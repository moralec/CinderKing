# Step 310: Pella stands behind the bar of the Brass Kettle

Feature: **kettle** (a data edit)

**The change** (the author, 24 Nov: "the cellar should be an underground area that you visit from the tavern itself"; 25 Nov: "the
entrance to the cellar is still behind Pella"). Pella no longer waits by a cellar door in the street: from the start of the game she
stands behind the bar of the Brass Kettle, where the player talks to her across the counter. The quest log says where to find her.

**Files.** `data/world.json`.

**Do.**
1. In the person `"pella-thrushcombe"` (in `"npcs"`), replace

   `"at": {"near": "kettle-cellar"}`

   with

   `"at": {"site": "brass-kettle", "spot": "bar"}`

   Her `"then"` stays as it is.
2. In the side quest `"cellar-rats"`, the first step's log: replace

   `"log": "Talk to Pella by the cellar door of the Brass Kettle."`

   with

   `"log": "Talk to Pella at the bar of the Brass Kettle."`
3. Nothing else in the file changes. Check it is still JSON: `python3 -c "import json; json.load(open('data/world.json'))"`.

**Contract.** In a new game Pella stands at brass-kettle 2,2 (the Kettle's `bar` spot, behind the counter of row 3); nobody stands at
town 31,18; from brass-kettle 2,4, facing up, A talks to her across the counter and begins the Rats in the Kettle.

**Acceptance test.** `node plans/ck122-kettle-cellar/tests/chunk-310.mjs` (about 3 min).
