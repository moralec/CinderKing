# Engine v2, card C: the box measure, the shop's rules, a fair rng, the battle's rules (steps 420-427)

Pure files of `core/`. Steps 420-421 write `core/textfit.js`, the one copy of the conversation box's arithmetic; its cases are the
golden pages measured in the current game (plans/v2-core-c/assets/golden_pages.json, with the box numbers in measure.json). Steps
422-423 write `core/shop-rules.js` (prices, buying, selling). Step 424 fixes `core/rng.js` so every number is equally likely (the
battle needs fair dice). Steps 425-427 write `core/battle-rules.js`: a fight as data, by the SRD's rules (d20 against Armor Class),
with win rates checked against the current build's (assets/battle-bands.json). Write only the file each step names.
