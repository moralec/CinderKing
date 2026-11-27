# Code review 5: engine v2 conversation and scripts (cards v2-talk-a, v2-talk-b)

Reviewed 27 Nov 2026 on a copy of `game-v2/` at `1351abb` (engine-v2): `systems/runner.js`, `systems/talk.js`, `systems/triggers.js`,
`systems/walk.js` part 2, `gfx/fx.js` part 2, `main.js` part 2, `hook.js` part 2. Measured against APPENDIX-D (D0, D17-D20, D34, D37,
D39), DESIGN 4.3 and 5, A4/A10 and APPENDIX-C, and by playing the real game (game-v2's own data, `index.html` and a review page that
keeps the Engine) in headless Chromium. In the real game I talked to every person in Brindlemere from each side, used every thing in
Brindlemere and Rowan's house, tried all 11 Brindlemere doors and the four roads, played the storm (`p5-storm`) and the night
(`p6-night`), and checked that all 85 pages of the pack fit the box with their replies (they do).

The fixes are in `test/review/fixes.diff` (paths `talk-2/...`). Each has a test in `test/review/r20-*` to `r25-*` that fails on the
code as landed and passes with the fix (checked by stashing the fix).

## Verdict per file

| File | Verdict | Why |
|---|---|---|
| `systems/runner.js` | **keep** (one small fix) | Queue, `if`, `run`, `choice` and the script mode are right; a script queued during another waits for it; errors reach the caller. `run` of a missing scene failed as "steps is not iterable" (F8). |
| `systems/talk.js` | **keep** (one fix) | Pages, the face and its mood, the name or short name, narration, replies, the cursor wrapping both ways, B picking the last reply, the hint all work. The box reported itself not busy while its portrait loaded (F6). |
| `systems/triggers.js` | **fix** | One script that throws locked the trigger queue for good, and with it the walk (F1). |
| `systems/walk.js` part 2 | **fix** | The talk and thing logic follows the card. What it did after a script differed by path: no HUD refresh after a talk, no fade in after a script that travelled (F2, F3); a press while busy could start waiting triggers under a fade (F7). |
| `gfx/fx.js` part 2 | **keep** | `overlay(def)`: one tint at a time, `light` layer, alpha default 1, the fade untouched. Rain and flash are part 3 (M4) as planned. |
| `main.js` part 2 | **fix** | Scripts moved Rowan without telling the state (F4); `open` missing, so the bookshelf threw (F5); `buildJson` read the manifest from the site root, a work-round for the card's incomplete test tree (F9); `travel`'s facing read from a string (F10); six copies of one handler (F11). |
| `hook.js` part 2 | **keep** | Reads only; `actions.setFlag`/`setQuest` only set up and then refresh. `idle` now also waits for a portrait to load (F6, in `talk.js`). |

Also touched, outside the seven files: `core/story.js` `thingsOn` (F12: a picked-up find left an invisible wall), and the card's
test tree `plans/v2-talk-b/assets/game/data` (completed so `main.js` can load it without F9's work-round).

## Findings

| # | Severity | File | Finding | Fix | Test |
|---|---|---|---|---|---|
| F1 | **High** | triggers.js | `drain()` clears `currentDrain` only on success. After one trigger script throws (an unknown command, a page that does not fit), every later `drain()` hands back the same rejected promise, the queue never empties, and `walk.press` (which drains on every press while scripts wait) does nothing on any key again: a soft lock. | `try { ... } finally { currentDrain = null; }` | r20 |
| F2 | **Medium** | walk.js | A script started by the walk (a thing, a talk, a reply's `do`) that ends with `travel` leaves the screen black. `enter` does not fade in while a script runs, and nothing fades in when the script ends. DESIGN 4.3 says the screen fades in "when the script says fade in or ends". The Prologue does not hit it today (its only travelling script, `p5-storm`, is a trigger, and the outer `enter` fades in), but any door-like thing or a talk that sends Rowan somewhere would. | One `afterScript()` used by every path: drain the triggers, `refresh()`, `hud.refresh()`, and fade in if the screen is black and no script runs. Replaces five copies of the drain-and-refresh code. | r21 |
| F3 | **Medium** | walk.js | The HUD was refreshed only after a thing's script. Talks change gold and XP too (Orwyn's reward gives 25 XP and items; Maren gives a draught), and the HUD stayed stale until the next thing. | in `afterScript()` (F2) | r21 |
| F4 | **Medium** | main.js | `place`, `move` and `face` of Rowan changed the sprite but not `state.at`. After the night scene the sprite is at the bedside (3,4 down) while `state.at` and `__game.player` still say the cell he stood on before (3,3 left): a save there would put him back in the wrong place, and the suite reads the wrong position. | `heroMoved(who)`: after those three commands, when `who` is the hero (`content.cast.hero.id`, not a story word), `setAt` from `actors.where`. | r22 |
| F5 | **Medium** | main.js | No `open` handler. The bookshelf in Rowan's house (`{open: 'book', ...}`) threw `unknown command: "open"` into the page when a book was picked. `sound`, `loop` and `cover` already have placeholders for the same reason. | `open: async () => {}` until the pages (cards V2PA/V2PB). `battle` is still missing; no Prologue script uses it. | r22 |
| F6 | Low | talk.js | Both talk modes said `busy() === false` from the moment they were pushed, while the portrait was still loading and an A would be dropped. The hook's `idle` was therefore true too early: a test that presses A on idle could lose the key. | `busy()` is true until the page (and replies) are drawn. `say()` also throws on pages that are not a list (a string would show one letter a page). | r23 |
| F7 | Low | walk.js | The "drain waiting triggers on a press" check ran before the busy check, so a press during a step or a fade of `enter` could start a script under it (the card said "after the busy check"). | The busy check (keeping an arrow pressed mid-step, as before) is now first, and the drain sets busy while it runs. | r21 |
| F8 | Low | runner.js | `{run: id}` with an id the pack does not have failed as "steps is not iterable", naming nothing (D0). | Throws `unknown scene: "<id>"`. | r20 |
| F9 | Medium | main.js | `buildJson` read `data/game.json` and every other file from `/data/...` (the site root) and only cast and the pack from the page's tree: a work-round for the card test tree, which lacked eight data files. In the real game it only works when the game is served at the root; under a sub-folder (a web host, `/<repo>/`) the game does not start (404 on `/data/game.json`). D37 says `loadContent(screen.getJson)`. | `loadContent(screen.getJson)`; the eight missing files (shops, audio, covers, backdrops, battle, defeat, srd items and monsters) copied from `game-v2/data` into the card tree and listed in its `game.json`, so steps 605/606 still pass on it. | r25 |
| F10 | Low | main.js | `travel` read `step.travel.facing`, but `step.travel` is a string; the facing is the step's own key. Step 606's check passed only because the door's out place already faces up. | `step.facing`, and the state follows (F4). | r22 |
| F11 | Low | main.js | Six identical handlers for the six state words; `EFFECTS` was imported and unused. | One `effect` handler registered for each word of `EFFECTS`. | (step 606, r22) |
| F12 | Medium | core/story.js | `thingsOn` gave a hidden thing (show false: a find already picked up) `solid: true`, so after Rowan picks up the shield its cell in the reeds stays blocked by something nobody can see (`__game.blocked(29, 29)` true). | `solid` is false while the show is false. The thing stays in the list, so A on the spot still answers ("Just mud now." in the card pack); a thing with no picture and no show (hearth, bed) stays solid. | r24, r22 |

### Checked and found right (no change)

- **Runner queue and modes.** A script started while another runs waits for it. `travel` inside a script does not drain the new map's
  triggers (it would wait on itself); the walk drains them after the script. While a script runs the `script` mode is on top, so an
  arrow or A reaches no walk code; during a fade A does nothing. A nested `runner.run` from inside a handler would deadlock; no handler
  does that, and the comment in `walk.enter` says why it must not.
- **Triggers.** `p5-storm` fires once (marked used when queued), only on entering Brindlemere from Rowan's house with the chest open,
  not on other doors or maps; `p4-fits` (wear) matches by item. Once-only things stay used after going through a door (the state holds
  them).
- **Talk box.** Paging one A a page; the reply cursor wraps down from the last and up from the first; B picks the last reply (the
  "leave" one in every talk of the pack); moods are checked against the cast and every mood the pack uses has its portrait file;
  narration has no name and no face; all 85 pages fit with their replies (`core/textfit.js`, and the suite's `story.pages.fit`).
- **A on a person or a thing** uses the cell Rowan faces (checked from all four sides). **People turn to face Rowan** while he talks
  to them (checked from the side: Orwyn turns left to face Rowan on his left) and go back to their place's facing at the end (the
  refresh). D17 and DESIGN do not say this; the card (step 602) does. Recommend adding one line to D17. The overlap of two 48 px people one
  tile apart top-to-bottom is handled by depth (feet y): the lower one is drawn in front, whichever way they face.
- **Locks and gates.** The storm lock on Rowan's door, "Nobody home." on the eight doors with no room, the four road lines, the drawn
  east gate; the three doors with rooms go in and out to their out cells.
- **Overlay.** Storm outside, storm-indoor in the house, night in the scene; light worked out again after every script.
- **"Quest added"** shows on the first advance (Orwyn's hand-over), not when the start script turns the quest on (DESIGN 5.1).

### Left as notes (not fixed)

- `walk.js`: A on a person with no true talk leaves them turned until the next refresh. A thing entry with both `choice` and `do`
  ignores `do` (no entry in the pack has both).
- `actors.setPlaces` (called by every refresh, so after every script) destroys and rebuilds every person's sprite. Fine on a PC;
  worth watching on the handheld (DESIGN 7.5).
- The `overlay` command's light is put back by the walk's refresh after the scripts the walk runs; a script run elsewhere (the start
  script) keeps it until the next refresh. No Prologue script depends on it.

## Test runs (with the fixes)

- Step tests of the landed cards (v2-core-a..f, v2-base-a/b, v2-walk-a/b, v2-talk-a/b; 411, 492, 493 skipped) and `test/review/*`
  (r1-r25): **110 pass, 0 fail** (104 before the review's tests were added, also all passing on the code as landed).
- `node tests/run.mjs --v2 --game talk-2`: 12 pass, 1 fail (`story.play.P`), 92 waiting, 24 retired. The fail is the known
  one: 21 steps played, stops at step 22 "wearing the gear" (no Start menu until card v2-pages-a), the same as before the fixes.
