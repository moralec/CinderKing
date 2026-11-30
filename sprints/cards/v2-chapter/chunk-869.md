# Step 869: core/cond.js, core/state.js and core/store.js, the current chapter

Change `core/cond.js`, `core/state.js` and `core/store.js` only.

1. `core/state.js`, `newState(game, rules)`: the state gets a key `chapter`, right after `seen`: the `chapter` of the first entry of
   `game.packs`, or `'P'` when `game.packs` is missing or empty.
2. `core/cond.js`:
   - `parse`: the text `chapter:<id>` (a colon; `<id>` any non-empty text) gives `{ form: 'in-chapter', id: <id> }`. The old
     `chapter-<N>` (a dash) is unchanged.
   - `evaluate`: `in-chapter` is true when `(state.chapter ?? 'P') === p.id`.
3. `core/store.js`:
   - `SAVE_KEYS` gets `'chapter'` after `'seen'`, so a save keeps it.
   - In `parse(text)`, beside `if (obj.asked === undefined) obj.asked = [];` add `if (obj.chapter === undefined) obj.chapter = 'P';`
     (a save made before this card is a Prologue save).
   - `broken(s)`: `if (typeof s.chapter !== 'string' || !s.chapter) return 'chapter';` before the `rng` check.
   - `SAVE_VERSION` stays 2.

## Test

`node plans/v2-chapter/tests/step-869.mjs` (from the build folder). Exit 0 = pass.
