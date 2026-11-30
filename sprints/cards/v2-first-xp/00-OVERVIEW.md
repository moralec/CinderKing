# Card V2FX: XP for a first talk and a first look (step 915)

The author: experience "after every fight, interaction"; the approved pop-ups mock-up (30 Nov,
https://claude.ai/artifact/VHjzzX8XWgs9VmxmaEQXuE): "a first look or a first talk gives a small gold +5 XP".

| step | file | what |
|---|---|---|
| 915 | systems/walk.js | the first A on each person and each thing gives `game.json` `xp_first[person|thing]` XP, once, kept in `state.seen.firsts` |
| 916 | systems/walk.js | patches only where the map has them (V2MP's reference broke ten older tests' stand-in maps) |

Data (Claude, after landing): `game.json` `"xp_first": {"person": 5, "thing": 2}`, tuned with the author.

Builds on card V2MP's walk.js (queue after it is in game-v2). **Test:** `tests/step-915.mjs` FAILS on the tree and PASSES with the
reference (`first-xp.diff`).
