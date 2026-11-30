# Card V2GS: a second gain stands above the first (step 912)

Found 30 Nov by `ui.layout.battle` after card V2GP: two fights in a row drew "+25 XP" over "+450 XP" and "+3" over "+45". The
pop-ups are the author's approved look (card V2GP); this keeps two of them from being drawn on top of each other.

| step | file | what |
|---|---|---|
| 912 | `systems/gains.js` | `show()` lifts each new pop by what still shows in its column: left (HP) by `layouts.gains.stack` a row; right (XP and gold) by `stack` for each row; things over Rowan by `layouts.gains.item.stack` an icon |

Data (already in data/layouts.json): `gains.stack` 10, `gains.item.stack` 18.

**Test:** `tests/step-912.mjs`. It FAILS on the current tree and PASSES with the reference (`gains-stack.diff`); step 908 still passes.
