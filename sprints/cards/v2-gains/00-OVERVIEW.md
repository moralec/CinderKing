# Card V2GP: the gain pop-ups (steps 908-909)

The author, 30 Nov: "we have way too many text and something like *Aurelan's blessing: fully healed, +50 experience* can be
simplified with something visual"; "lets make this a feature that is permanent. Experience after every fight, interaction, healing
after eating, and maybe the glow reserved to when something magical happens"; with an Exiled Kingdoms screenshot: "the number and
effect appears around the subject. It's a simple overlay"; then, on the mock-up (https://claude.ai/artifact/VHjzzX8XWgs9VmxmaEQXuE,
version 5): "This is approved". The look: the number next to Rowan (XP on his right, HP on his left at the same height, gold under
the XP with a coin), a received thing's icon over him, specks of the effect's colour rising around his body (green for healing, gold
for experience, many white-gold ones only for magic). No box, no key: play goes on. The HUD's bars already move on their own.

| step | file | what |
|---|---|---|
| 908 | `systems/gains.js` (new) | `createGains(engine)` -> `{show(list), update(), clear(), count()}`: the pop-ups, from `layouts.gains` and `texts.gains` |
| 909 | `core/effects.js`, `systems/battle.js` | `give` and `heal` return `gains` instead of a received line; a won fight shows its spoils through `engine.gains.show` instead of the spoils and found lines |

**Why two steps.** 908 is the drawing alone (a new file, tested on the real engine with the card's data); 909 changes what the game
says, so the old "received" and "You gain" lines go only once the pop-ups exist.

**After landing (Claude):** main.js makes `engine.gains = createGains(engine)` after the HUD, adds `engine.gains.update()` to the
frame list, and the effect handler shows `r.gains` (`main.diff`); `layouts.gains` and `texts.gains` go into data/ (assets/gains.json);
the chapel's candle heal gets `magic: true`; the play-through and review tests that read "received" or "You gain" lines follow;
old step tests that expect those lines are superseded. XP for a first interaction (the author's "experience after every ...
interaction") is content, written in the packs after this card.

**Tests:** `tests/step-908.mjs` and `tests/step-909.mjs` (the real game in headless Chromium). Each FAILS on the current tree and
PASSES with the reference (`gains.js.ref`, `wiring.diff`).
