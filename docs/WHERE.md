# What is where (the author, 30 Nov: "lets establish a rule of what is where"; approved as drafted)

| Folder | Holds | Never holds |
|---|---|---|
| `engine/` | the engine: its code, its own pictures (fonts, four HUD icons), its tests, its build (`build.mjs`) and its sample game (`test/sample-game/`, the engine's test fixture, as Solarus keeps `tests/testing_quest`); `ship/` (git-ignored) is where `npm run ship` in `cinderking/` builds the game | any game's data or pictures; trials, mocks, sources |
| `cinderking/` | CinderKing's game folder (step R1, 1 Dec): `data/` and `assets/` the game loads, `dev/book-pics/` (the books' picture sources the compiler reads), `package.json` (`npm run ship`) | engine code; trials, mocks |
| `story/` | words: scripts, sheets, drafts (the compiler's input) | pictures other than chosen story art |
| `art/library/` | approved pictures, one per piece (props, buildings, animals, foes, covers, characters) | candidates |
| `art/characters/<who>/` | the chosen pictures of a character (`final`, `faces`, `portraits`, `game-sheets`, `looks`) | unchosen sets |
| `art/machine/` | the map machine's code; `out/<map>/<run>` only for the run behind each installed map (the .tmj's "made") and the room painter's style anchors (rowan-house, brass-kettle, fenn-store r01) | superseded runs |
| `board/` | review notes and scripts (committed); its pictures, `site/` and `refs/` stay local (.gitignore) | - |
| `sprints/cards/` | engine cards, with the reference shots their tests use | - |
| `tools/`, `tests/`, `docs/`, `review/` | tools, the test suite (`tests/out` is regenerated, not kept), designs and processes, critiques | - |

**Trials** (candidates, test renders, mock pictures) go in the session's scratch folder or a git-ignored `trials/` folder, never in
`art/`, `engine/` or `cinderking/`. When the author chooses, the winner moves into `art/` (and its game copy into `cinderking/assets`), with a
PROVENANCE.md row; the rest are deleted.

On 30 Nov the trials already in the repo were deleted (about 1.9 GB: board design pictures, Highmarrow trial runs, Rowan's
unchosen sets, agent/val, superseded map runs, test screenshots; the author: "Delete now"). The small rat's source moved to
`art/library/foes/rat.png`.

`game-v2/` was renamed `engine/` on 2 Dec (R1b); older records say game-v2.

`game/`, the first version of the game (v0.7, Phaser 3), was retired on 15 Dec (the author: "Retire"): it is no longer in the
tree, and the test suite tests only `engine/` with `cinderking/`. Git history keeps it (the last commit with it is 2889c53).
Older records that name `game/` mean that old build.
