# Card run CK122 (kettle cellar): the cellar is entered from inside the Brass Kettle

The author, playing the build with Brindlemere V2.0 (25 Nov): "We replaced the map but the entrance to the cellar is still behind Pella."
The town's picture has no cellar door, but the town's grid still comes from CK89, whose landed version kept the cellar door OUTSIDE
the Brass Kettle (town 30,17), with Pella standing by it (town 31,18). The author decided on 24 Nov: "the cellar should be an underground
area that you visit from the tavern itself". This card moves it there. **One card**, **light** (no gate chunk), from the build of the
run before. The town's picture (`assets/paint/town.png`) does not change.

| step | what the player gets | kind of step |
|---|---|---|
| 310 | Pella stands behind the bar of the Brass Kettle from the start, and the quest log says so | a **data** edit (`data/world.json`) |
| 311 | the Brass Kettle has stairs at 14,7; walking onto them leads down into the cellar | a **data** edit and a few lines of **code** (`js/brindlemere.js` reads the new `rooms`) |
| 312 | no cellar door in the town; the cellar's way out leads back up the stairs into the Kettle (14,6) | a **data** edit and two lines of **code** (a move value of three, `[x, y, map]`) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck122-kettle-cellar/tests/chunk-NNN.mjs` in the game folder (3 to 5 min). The test runs
the step's own check (a new game, the arrow keys and A, as a player), then the tests of the game's own suite that are about the step and a
short regression. A FAIL line says what a player could not see or do. Syntax first: `timeout 20 node --check js/brindlemere.js`; JSON
first: `python3 -c "import json; json.load(open('data/brindlemere.json'))"`. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `SETUP`, `UI_BUILD`, `G`, `DB`, `hook`). **Touch only the files your step
  names.**
- **The town's exits are not this card's** (another card closes them): never change `exits` or the four road warps of
  `data/brindlemere.json` (north, east, south, west).
- **Keep what is in `js/brindlemere.js`**: every list it moves and the order it moves them in. Steps 311 and 312 ADD lines; they remove none.
- The town's grid rows stay as they are: the well the picture draws (town 23-24, 14-15) is already solid in the grid.

## Names you will use

`Brindle.data` = `data/brindlemere.json` as loaded: `rows`, `warps`, `exits`, `spawn`, `move` ("x,y" of the old map -> `[x, y]` on the
new one), and after step 311 `rooms`. `MAPS[name]` = a map: `rows` (strings, one letter a tile), `legend` (letter -> `{ g, top, solid }`;
`top: 'd:39'` draws frame 39 of the dungeon sheet over the tile), `warps` (`[{ x, y, to, tx, ty, facing }]`: stepping on x, y goes to map
`to` at tx, ty). `MAPS['brass-kettle']` is the Kettle's room (16 x 9, its door out at 7,8, a new arrival at 7,7); `MAPS['kettle-cellar']`
is the cellar (its way out at 7,8, back to where `js/houses.js` sent it: the town). `Houses.doors` = `[{ map, x, y }]`, the doors of the
rooms (the cellar's is the town's 25,4 before the move table moves it).
