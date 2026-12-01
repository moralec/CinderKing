# What is where (the author, 30 Nov: "lets establish a rule of what is where"; approved as drafted)

| Folder | Holds | Never holds |
|---|---|---|
| `game-v2/` | only what the game loads (code, data, assets) and its own tests; the engine's build (`build.mjs`) and its sample game (`test/sample-game/`) | trials, mocks, sources |
| `story/` | words: scripts, sheets, drafts (the compiler's input) | pictures other than chosen story art |
| `art/library/` | approved pictures, one per piece (props, buildings, animals, foes, covers, characters) | candidates |
| `art/characters/<who>/` | the chosen pictures of a character (`final`, `faces`, `portraits`, `game-sheets`, `looks`) | unchosen sets |
| `art/machine/` | the map machine's code; `out/<map>/<run>` only for the run behind each installed map (the .tmj's "made") and the room painter's style anchors (rowan-house, brass-kettle, fenn-store r01) | superseded runs |
| `board/` | review notes and scripts (committed); its pictures, `site/` and `refs/` stay local (.gitignore) | - |
| `sprints/cards/` | engine cards, with the reference shots their tests use | - |
| `tools/`, `tests/`, `docs/`, `review/` | tools, the test suite (`tests/out` is regenerated, not kept), designs and processes, critiques | - |

**Trials** (candidates, test renders, mock pictures) go in the session's scratch folder or a git-ignored `trials/` folder, never in
`art/` or `game-v2/`. When the author chooses, the winner moves into `art/` (and its game copy into `game-v2/assets`), with a
PROVENANCE.md row; the rest are deleted.

On 30 Nov the trials already in the repo were deleted (about 1.9 GB: board design pictures, Highmarrow trial runs, Rowan's
unchosen sets, agent/val, superseded map runs, test screenshots; the author: "Delete now"). The small rat's source moved to
`art/library/foes/rat.png`.
