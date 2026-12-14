# The review tests

The 53 files `r*.mjs` are the review tests: the card pipeline (`sprints/v2pipe.sh`) runs all of them after every card. This list marks
each as **engine** (it runs on stand-ins, or on the engine's own files) or **game** (it reads CinderKing's data (run in a laid-out copy: the engine with `cinderking/data` and `cinderking/assets` copied over it, as `sprints/v2pipe.sh` makes), or runs
the real game on it). Design docs/designs/engine-rework/design.md, "Tests during the rework": none moves, CinderKing's data stays in
place; a review test a card breaks is edited, never retired. Counts: 24 engine, 29 game.

| Test | Mark | What it reads | What it checks (its first line) |
|---|---|---|---|
| `r1-bag.mjs` | engine | stand-ins or the engine's own files | Review fixes F1, F6, F7 (core/bag.js). |
| `r2-effects.mjs` | engine | stand-ins or the engine's own files | Review fixes F2, F3, F9 (core/effects.js) and F4 (state.js moveQuest). |
| `r3-cond-story-hero.mjs` | engine | stand-ins or the engine's own files | Review fixes F5, F8 (cond.js, story.js) and F10 (hero.js). |
| `r4-flow.mjs` | engine | a stand-in pack, plans/v2-core-e/assets | Integration: the files together on the Prologue's chest and quest path (newState -> effects ... |
| `r5-rng.mjs` | engine | stand-ins or the engine's own files | Review 2 fixes F1, F6 (core/rng.js). Run from the build folder: node review-tests/r5-rng.mjs |
| `r6-textfit.mjs` | engine | stand-ins or the engine's own files | Review 2 fixes F2, F3 (core/textfit.js). Expected values are tools/story/fit.py's (the game's measure); D6 ... |
| `r7-battle.mjs` | engine | stand-ins or the engine's own files | Review 2 fixes F4, F5, F7 (core/battle-rules.js) and F8 (core/hero.js, the damage string battle-rules ... |
| `r8-shop.mjs` | engine | reads the old build's SRD items, ../game/data/srd | shop-rules.js with bag.js on the real SRD items (no fix needed; guards the fit). ... |
| `r9-draw.mjs` | engine | stand-ins or the engine's own files | gfx/draw.js. The alpha given to rect() is applied once; a box's 1 px edge ... |
| `r10-fx.mjs` | engine | stand-ins or the engine's own files | gfx/fx.js. isBlack() turns false when the next fade starts (step 488); a fade time ... |
| `r11-screen-dpr.mjs` | engine | stand-ins or the engine's own files | gfx/screen.js. Whole steps are counted in the display's real pixels: at devicePixelRatio 1.25 (a ... |
| `r12-input.mjs` | engine | stand-ins or the engine's own files | input.js. A held arrow stops when the window loses focus (no keyup ever comes ... |
| `r13-ship.mjs` | engine | stand-ins or the engine's own files | the shipped folder. Powerboat opens the game folder's index.html and cannot load modules, but ... |
| `r14-text-ink.mjs` | engine | stand-ins or the engine's own files | gfx/text.js. An ink must colour the text under the Canvas renderer too (DESIGN 7.1's ... |
| `r15-tiled-content.mjs` | game | the real maps in data/ | core/tiled.js and core/content.js against D12/D13, cards 520-523, and the four real maps in data/. |
| `r16-actors-camera.mjs` | game | reads data/game.json and the cast | systems/actors.js with the real systems/map.js camera (D15, D16, card 527). While Rowan walks the ... |
| `r17-walk-feel.mjs` | game | reads data/game.json and the cast | systems/walk.js with the real map.js, actors.js, story.js and state.js (stand-ins only for the drawing ... |
| `r18-hud-parts.mjs` | game | reads data/game.json and the cast | pages/hud.js and pages/parts.js (D23, D24, cards 542-546) with the card's stand-ins. |
| `r19-walk-browser.mjs` | engine | stand-ins or the engine's own files | in headless Chromium on the card's test stage (real config, screen, draw, text, input; ... |
| `r20-triggers-runner.mjs` | engine | stand-ins or the engine's own files | a trigger script that throws must not lock the trigger queue (systems/triggers.js), and `run` ... |
| `r21-walk-after-script.mjs` | engine | stand-ins or the engine's own files | what the walk does after every script (systems/walk.js). A thing whose script travels leaves ... |
| `r22-main-handlers.mjs` | game | the real game on CinderKing's data | main.js's handler table in the real game (headless Chromium, CinderKing's data): Rowan placed, ... |
| `r23-talk-busy.mjs` | engine | stand-ins or the engine's own files | the talk box is busy until its page is drawn (a portrait loading), so ... |
| `r24-hidden-thing.mjs` | game | data/story/P.json | a thing whose show is false (a find already picked up) is not solid: ... |
| `r25-subpath.mjs` | game | the real index.html on CinderKing's data | the real index.html starts when the game is served from a folder that is ... |
| `r26-store.mjs` | engine | stand-ins or the engine's own files | core/store.js. Broken saves are refused cleanly (null, never a throw, and hasSave agrees), a ... |
| `r27-items.mjs` | engine | stand-ins or the engine's own files | pages/items.js on the card's engine (Node stand-ins, real core files). Gear with nothing to ... |
| `r28-sheet-title-menu.mjs` | game | the real layouts and texts | pages/sheet.js, pages/title.js, pages/menu.js on Node stand-ins (the cards' fakes, real core files). |
| `r29-shop-reader.mjs` | engine | stand-ins or the engine's own files | pages/shop.js and pages/reader.js on the card's engine (Node stand-ins, real core files). |
| `r30-pages-browser.mjs` | game | the real layouts, texts and pack | every page on the real drawing layer in headless Chromium (the card's stage of ... |
| `r31-pages-real.mjs` | game | the real game on CinderKing's data | Every page and the battle on the REAL data: the real game (main.js start() ... |
| `r32-draw-scale.mjs` | engine | stand-ins or the engine's own files | gfx/draw.js honours opts.scale on sprite() and image() (D33; the battle draws Rowan and the ... |
| `r33-battle-potions.mjs` | game | the battle stand-ins on the real data | Item in battle on the real data. The Moonpetal Draught (a quest thing of ... |
| `r34-battle-twice.mjs` | game | the battle stand-ins on the real data | two fights in a row on one battle controller (the game makes one, main.js ... |
| `r35-battle-telling.mjs` | game | the battle stand-ins on the real data | the telling. (1) A Run against a boss is told whole: "no running", then ... |
| `r36-defeat-robbed.mjs` | game | the battle stand-ins on the real data | the 'robbed' outcome takes one thing from the bag, but never a quest thing ... |
| `r37-battle-real.mjs` | game | the real game on CinderKing's data | Review 7 (battle) in the REAL game (main.js on CinderKing's data, headless Chromium): the ... |
| `r38-hud-on-enter.mjs` | game | the real game on CinderKing's data | The author (27 Nov): "Location titles do not update immediately when entering a new ... |
| `r39-journal-stage0.mjs` | game | data/story/P.json | The author (27 Nov): "Quest lost things is appearing before you get any quests". ... |
| `r40-audio-missing.mjs` | game | data/audio.json in the real game | A missing sound file never holds a script (27 Nov: data/audio.json names assets/sfx/*.ogg, and ... |
| `r41-counter-talk.mjs` | engine | stand-ins or the engine's own files | talking across a counter (author, 27 Nov, on the painted rooms: "we need to ... |
| `r42-counter-talk-real.mjs` | game | the real game on CinderKing's data | talking across a counter in the real game (author, 27 Nov: "we need to ... |
| `r43-paths-walkable.mjs` | game | Brindlemere's map | Review r43: every painted path of Brindlemere is walkable (author 27 Nov, with a ... |
| `r44-card-fits.mjs` | game | the build folder's data | Review 9 (card V2IC, the item card): core/itemfacts.js on the build folder's own data. ... |
| `r45-item-card-real.mjs` | game | the real game on CinderKing's data | Review 9 (card V2IC, the item card): the real game (main.js on the engine's own ... |
| `r46-journal-faces-real.mjs` | game | the real game on CinderKing's data | Review 9 (card V2JF, the journal with faces): the real game (main.js on the engine's ... |
| `r47-maren-cottage-real.mjs` | game | the real game on CinderKing's data | Maren's cottage, the pilot house (CK-165, wired 28 Nov at the author's "wire everything ... |
| `r48-village-things-real.mjs` | game | the real game on CinderKing's data | the village's things to look at (the author, 28 Nov: "map secondary elements in ... |
| `r49-hint-arrow-real.mjs` | game | the real game on CinderKing's data | the gold arrow over what A would use (author 28 Nov, mockup B; card ... |
| `r50-animals-real.mjs` | game | the real game on CinderKing's data | the animals of Brindlemere move (CK-90; card V2AN). Real game from New game: on ... |
| `r51-library-real.mjs` | game | the real game on CinderKing's data | Orwyn's house, the library, and the deeper talks (the author, 28 Nov: "Big library ... |
| `r52-containers-real.mjs` | game | the real game on CinderKing's data | keepsakes in barrels, crates and boxes, and Pella's Knight (story/drafts/KEEPSAKES-V2.md, approved 29 Nov: "most ... |
| `r57-touch.mjs` | engine | stand-ins or the engine's own files | the touch controls on a phone (the author, 10 Dec): input.js's touch source and touch.js's pad. A touch press reaches ... |
| `r58-statcard.mjs` | engine | the laid-out data (srd items, items.json, texts.json) | the character sheet's line cards (core/statcard.js explain) add up to core/hero.js derive() for bare hands, a finesse blade, a bow, a plain weapon, light, medium and heavy armour, a shield, a ring and a belt; every piece has its words. Engine audit D5 (14 Dec) adds items with a base: longsword +1 with chain mail +1, shortbow +1 with a shield, the longsword +1's 1d8 and the shortbow +1's DEX. |
| `r60-ship-only-used.mjs` | game | engine/build.mjs on cinderking/, the shipped folder in headless Chromium | engine audit A1: the build leaves out the story trees, reports, item drafts and voice manifest, keeps the credits, and the shipped build boots to the title. Run from anywhere. |
| `r61-ship-no-cheats.mjs` | game | engine/build.mjs on cinderking/, the module page, in headless Chromium | engine audit A2: a shipped build offers the hook's actions only with ?test; the read-only hook stays; the module page and the --bundle-only bundle keep them. Run from anywhere. |
| `r62-ship-minified.mjs` | game | engine/build.mjs on cinderking/, the shipped folders in headless Chromium | engine audit A3: the ship bundle is minified, no source map, and still plays to the walk; --no-minify is readable; --web puts web/index.html in as index.html, the default keeps the handheld's bundle page. Run from anywhere. |
| `r63-bundle-fresh.mjs` | game | tests/run.mjs --bundle with a stale engine/dist/game.js planted; npm run ship from engine/ | engine audit A4: --bundle builds today's engine every time; GAME_DIR=<game> npm run ship works from engine/. Run from anywhere (~1 min). |
| `r64-busy-nests.mjs` | game | the real game on CinderKing's data | engine audit B1: the rope down the Catacombs' shaft with an arrow held: walk.busy() on every frame of the press's script (enter restores the busy it found), and the held arrow no faster than a cell a step. |
| `r65-no-step-after-fight.mjs` | game | the real game on CinderKing's data | engine audit B2: in Thornwood's tall grass, an arrow held through the step that rolls a fight (the roll forced, the fight won): he does not step on by himself after it. |
| `r66-sighters-kept.mjs` | game | the real game on CinderKing's data | engine audit B3: (b) Maren's enter approach with no path beside Rowan: her talk plays, no throw, the screen not black; (a) two acolytes on one step, the first fight lost: only the one who came is used up, the other sees him again. |
| `r67-fight-in-fight.mjs` | game | the real game on CinderKing's data | engine audit B4: a fight in a fight's win branch plays, then the rest of the script (runner.inPlace); the script ends and the runner is idle. |
| `r68-gate-after-work.mjs` | game | the real game on CinderKing's data | engine audit B5: a gate on Brindlemere's north exit that gives 7 gold and fades out: the gold is given, the HUD refreshed and the screen fades back in (walk.runScript). |
| `r69-script-fight-tips.mjs` | game | the real game on CinderKing's data | engine audit B6: two fights run by a `reach` trigger's script (one XP short of level 2, then at 1 HP): Rowan's win, level and hurt tips each play once, in that order (battle.told). |
| `r70-errors-no-lock.mjs` | game | the real game on CinderKing's data | engine audit B7: (a) A on a thing whose script fades out then fails: logged, no unhandled rejection, the screen faded back in, the walk takes keys; (b) a run whose pop throws: the runner is not left running and a later run runs; (c) entering a missing spot throws and the screen is not left black. |
| `r71-continue-changed-map.mjs` | game | the real game on CinderKing's data | engine audit B8: a save on a map the game no longer has, loaded with the title's Continue and with the hook's load, enters the start; a save on a cell now solid falls back to the start spot (walk.enterSaved). |
| `r72-sim-every-player.mjs` | node | the repo (CINDER_ROOT) | engine audit C1: arenaInput is in core/arena-input.js (no system, no screen); tools/arena/sim.mjs does not import systems/arena.js, has the mash and mash9 players and --gear (the Chapter 1 kit wins more than bare hands). |
| `r73-hero-lunge.mjs` | node | the repo (CINDER_ROOT) | engine audit C2: Rowan's swing landing within the screen's lunge beyond his reach rolls, beyond it misses; on the simulator's table (100 a cell) mashing never beats timing (mash <= stand). |
| `r74-damage-types.mjs` | node | the repo (CINDER_ROOT) | engine audit C3: damageFactor case by case (thornreach-dead, Ash Shade, Gate-Warden, giant rat); strike() halves (round down), doubles, zeroes by type; derive gives the weapon's damage type and magic; a mace hit on thornreach-dead doubles in the arena. |
| `r75-multiattack.mjs` | node | the repo (CINDER_ROOT) | engine audit C4: the Wight's Longsword in the data; turnAttacks per foe (Gate-Warden Life Drain + Longsword, Gravecaller two hammers, thornreach-dead its sword not its bow); the Gate-Warden's second attack rolls after the first's hold in the arena; two answers a round in the menu battle. C6 adds the lists ("one with its bite and two with its claws", plural names, "one attack with its X", the first choice it can make): gargoyle, harpy, bandit-captain, troll, manticore, werewolf, mummy, giant-scorpion. |
| `r76-level-and-ac-rules.mjs` | node | the repo (CINDER_ROOT) | engine audit C5: a level-up raises current HP by the level's gain (no full heal; full stays full); Bracers of Defense's structured only_if (no armour, no shield) in derive and the stat card; a shield with no ac_bonus gives +2 in derive and on the stat card. |
| `r77-fight-presses-kept.mjs` | node | the repo (CINDER_ROOT) | engine audit C7: core/arena-input.js makeLatch keeps A and Y through a roll's hold and the settle after a hit, expires a press after about 0.3 s of steps that could use it, keeps B until a pause is allowed (once), clear() drops all; a drink and Y in one step drink; systems/arena.js uses the latch. |
| `r78-fight-ends-cleanly.mjs` | real game (laid out, CinderKing's data) | headless Chromium | engine audit C8: arenaInput refuses a foe's empty tell frames; a throw in the win's show reaches the caller, the battle is not left active and the next fight opens and is won; a throw in a frame's step ends the fight as fled with a console warning and the battle not active. |
| `r79-fight-shows-real-time.mjs` | node | the repo (CINDER_ROOT) | engine audit C9: core/tween.js tween(clock, s, fn) on a fake clock at 30 and 60 fps: the show takes its time within a frame, one call a frame, t never back, the last at 1, a 0 s show one call; systems/arena.js has no fixed 1/30 or 1/15 s waits left and draws its shows with tween. |
| `r80-save-one-bad-value.mjs` | node | the repo (CINDER_ROOT) | engine audit D1: the pack check names a once trigger with no id; markUsed takes only an id; newState writes SAVE_VERSION; a save with a null in used, a number in flags, false in asked, null in visited is repaired (hasSave true, the strings kept, each listed in dropped); a save with no hero is still refused; loadContent refuses game.json save 4. |
| `r81-save-renames.mjs` | node | the repo (CINDER_ROOT) | engine audit D2: game.json renames {flags, used, items, quests, maps} applied to an old save (a flag, a used trigger, an item in the bag and worn, merged with one of the new name, a quest and its notes, the map the hero stands on and visited), nothing renamed listed as dropped; a saved stage brought within the quest's last stage and listed; pellas-knight's saved 5 kept (seven advances, stages named to 2); a bad renames refused at load. |
| `r82-give-all-or-nothing.mjs` | node | the repo (CINDER_ROOT) | engine audit D3: a give with xp "x", -5 or 2.5, gold "5", -3 or 1.5, give "rapier" or [5] is refused and changes nothing (bag, gold, xp, level); a good give gives, with its three gains. |
| `r83-conditions-edges.mjs` | node | the repo (CINDER_ROOT) | engine audit D4: chapter:P in a new game, chapter:1 after pack 1's begins flag; chapter-1 true with the chapter-1 main quest begun; parsed() keeps the parse; the pack check names a reversed stage range and a set-flag of armed and of hurt; loadContent's unknownNames lists has:/done: and a flag nothing knows. |
| `r84-startup-at-once.mjs` | node | the repo (CINDER_ROOT) | engine audit D6: loadContent asks for its files together (10 or more in flight) and a file that fails is still named; the animals' sheets load together and update waits for them without throwing; main.js asks for the world, the vistas and the animals together and does not await the animals' sheets before the title. |
| `r85-vista-cannot-stick.mjs` | engine | stand-ins (a vista engine; the card's talk stand-ins) | engine audit E1: words that fail over a picture, and an unknown sound in a wordless vista, leave no picture, no vista mode on top and the HUD back (input.pop as strict as the real one); a face that fails to load is left out and the page is still shown and closed with A. |

The helpers `_lib.mjs`, `_browser.mjs` (the cards' own test page), `_game.mjs` (the real game on CinderKing's data) and `_battle.mjs`
(the battle stand-ins on the real data) are not tests.
