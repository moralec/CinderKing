# Engine v2, card TB (milestone M2, talk): triggers, A on people and things, the light, the whole engine at boot (steps 600-607)

Step 600 writes `systems/triggers.js` (APPENDIX-D page D18): a script that starts with no key press, when Rowan arrives on a map
(`enter`) or puts on gear (`wear`); queued, then run one after another through the runner. Steps 601-603 write `systems/walk.js`
part 2 (D17): A on a thing runs its first true entry (pages, a choice, a script); A on a person runs their talk (plain lines one a
press, a greeting with a script, or a greeting with Rowan's replies, where an answer returns to the replies unless it leaves); entering
a map runs its `enter` triggers under black. Step 604 writes `gfx/fx.js` part 2 (D34): the light over the map (a tint; rain and
flash come with the storm, milestone M4). Steps 605-606 write `main.js` part 2 (D37): the content, the state and every system of M1
and M2 at boot, the runner's table of handlers (D20), the pack's start script and Rowan on the start place (New game; the title page
comes with its own card). Step 607 writes `hook.js` part 2 (D39, A10): `player`, `dialogueOpen`, `flags`, `quests`, `start` and the
set-ups `actions.setFlag`, `actions.setQuest`. Write only the file each step names.

The card's little game tree `plans/v2-talk-b/assets/game/` holds the exported maps (Brindlemere r04, Rowan's house r03), a cast with
portraits, the layout numbers (the HUD's and the talk box's), and a test pack (`data/story/P.json`, not the compiled pack): the
walking cards' gates, locks and doors, plus Elder Maren's plain lines, Pella's hand-over and replies, a coin in the reeds, Rowan's
father's chest with a choice, an `evening` scene and its `enter` trigger. Steps 600-603 are tested in Node: the real core files and
the real runner (card V2TA), with stand-ins for the map, the actors, the fades and the talk box (`tests/walkfix.mjs`). 604 also in
headless Chromium on the test stage `assets/stage.html`; 605 and 606 start the game itself on `assets/main.html` (the real base,
systems and pages, the suite's harness and driver, `tests/browser.mjs`) and play it with real keys; 607 in Node with a pretend
`window`.
