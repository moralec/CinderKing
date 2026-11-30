# Step 481: Phaser and the bitmap font in place

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, DESIGN 7.1 and 7.3). Already here:
`config.js` and `core/`.

**Files.** `vendor/phaser.min.js`, `assets/fonts/press-start-8.png`, `assets/fonts/press-start-8.json`. Change nothing else.

**Do.**

Copy three files of this card into the game, byte for byte (use `cp`; never open, rewrite or reformat them):

- `plans/v2-base-a/assets/phaser.min.js` to `vendor/phaser.min.js`: Phaser 3.90.0, the drawing library (the same file today's game
  ships). It lives in `vendor/`, not `lib/`.
- `plans/v2-base-a/assets/fonts/press-start-8.png` to `assets/fonts/press-start-8.png`: the letters of Press Start 2P as one picture
  (white on transparent, 8x8 cells, 16 to a row).
- `plans/v2-base-a/assets/fonts/press-start-8.json` to `assets/fonts/press-start-8.json`: which letter is in which cell, in the
  shape Phaser's `RetroFont.Parse` reads (`width`, `height`, `chars`, `charsPerRow`, `spacing`, `offset`, `lineSpacing`).

(The font files were made from the TTF by `plans/v2-base-a/assets/make-font.mjs`; you do not need to run it.)

**Acceptance test.** `node plans/v2-base-a/tests/step-481.mjs` (seconds).
