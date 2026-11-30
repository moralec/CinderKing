# Step 360: Rowan drawn by Retro Diffusion

Feature: **people** (copies)

**The change.** Rowan's nine walk sheets are replaced by Rowan v3 (Retro Diffusion, one look in all nine) (the same file names, the same 480 x 48 layout of
ten 48 x 48 frames).

**Files.** `assets/people/rowan.png`, `assets/people/rowan-0.png` ... `assets/people/rowan-7.png` (replaced by copies).

**Do.**

```
cp plans/ck143-rowan-face/assets/people/rowan*.png assets/people/
```

Nothing else.

**Contract.** The nine files are the copies (same bytes); each is 480 x 48; in a new game the hero is drawn from a Rowan sheet.

**Acceptance test.** `node plans/ck143-rowan-face/tests/chunk-360.mjs` (about 3 min).
