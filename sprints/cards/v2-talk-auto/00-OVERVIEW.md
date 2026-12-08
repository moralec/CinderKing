# Card V2TA: messages after an action go by themselves (step 990)

Play notes 7 Dec #7 (the author): "Think like "game saved" that are messages after an action, should not wait for another A before
they disband." Chosen 8 Dec ("#7 Messages close themselves"). `talk.say` gets `{auto: ms}`: each drawn page turns by itself once that
long has passed on the game's clock (`engine.clock.after`), and A still turns it at once. Three lines use it, with
`layouts.talk.game.auto_ms` from the game's data: "Game saved." (not the failure), the quest-added line, the level-up line. Every
other message waits for A as now. No `auto_ms` in a game's data: nothing changes.

CinderKing's data gets `layouts.talk.game.auto_ms: 1600` by hand (it is inert until this card lands; the engine reads it only here).

Test: `tests/step-990.mjs` (fakes, no browser; the game's data from CinderKing's folder when the build has no data/). Checked
8 Dec in an engine-only build (as the runner's): 9 failures before, passes with the reference diff.

## Rules

Touch only `systems/talk.js`, `pages/menu.js`, `main.js` and `systems/battle.js`. Never edit a test. Do not create `data/`.
