# Step 365: the portraits come into the game (pictures and data)

Feature: **talk** (pictures + a data line)

**The change.** Fifteen dialogue portraits (Retro Diffusion, 64 x 64, approved by the author on card CK-96): Rowan, Orwyn, Elder Maren,
Mabel Fenn and Pella, each calm, happy and worried. They are in this card's `assets/portraits/` folder, named `<person id>-<mood>.png`.
`data/portraits.json` lists the people who have them. Nothing reads them yet (step 368 does).

**Files.** `assets/portraits/` (new folder, 15 pictures), `data/portraits.json`.

**Do.**
1. Copy the pictures, byte for byte, from the game folder:

```
mkdir -p assets/portraits && cp plans/ck96a-talk-box/assets/portraits/*.png assets/portraits/
```

2. In `data/portraits.json`, **just after** the line ` "sheet": "assets/portraits.png",` add this line:

```
 "people": ["rowan", "orwyn", "elder-maren", "mabel-fenn", "pella-thrushcombe"],
```

Change nothing else.

**Contract.** `assets/portraits/` holds the 15 files, identical to the card's; `data/portraits.json` is valid JSON with that `people` list;
the battle portraits (`monsters`) are as before.

**Acceptance test.** `node plans/ck96a-talk-box/tests/chunk-365.mjs` (about 3 min).
