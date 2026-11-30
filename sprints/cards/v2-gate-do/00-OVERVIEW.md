# Card V2GD: a closed gate can run commands (step 906)

The author, 30 Nov: "The game still has the chapter 1 after receiving the mission, it should wait until he leaves the area to the
graveyard area. That is the milestone."

Today a closed gate (`pack.gates`) can only say a line when Rowan steps at its exit or into its block. This card lets a gate carry
`do`, a list of script commands, which the engine runs instead of a line; then it works the blocks and people out again, since a `do`
may set flags. A gate with no `do` answers exactly as today.

| step | file | what |
|---|---|---|
| 906 | `core/story.js`, `systems/walk.js` | `gateAt` returns the first closed gate itself (`gateFor` keeps giving its line); walk.js runs a closed gate's `do`, or says its line as today, at an exit and at a block cell; `refresh()` after a `do`. |

No data changes in this card. The story's plan after it lands (Claude's, in the story compiler), Brindlemere's east exit in this
order: the block gate closed until Maren's mission is taken (today's Thornwood line); then a gate closed until `left-for-thornwood`
whose `do` is the Chapter 1 cover and `set-flag left-for-thornwood`; then the "still being written" line until Chapter 2. The cover
leaves Maren's hand-over talk.

**Test:** `tests/step-906.mjs`: the lookup in Node (gateAt order, gateFor, closedBlocks with a do-only gate), then the real game
(test/review/_game.mjs openReal): the test's own gates on Brindlemere's east exit and the east-gate block; stepping east runs the `do`
(its line shows, its flag is set, no "exit leads nowhere" error, Rowan stays), the next gate then says its line; walking into the block
runs its `do` and the block opens after; a line-only gate with a `who` still says its line. FAILS on the current tree (no gateAt; the
`do` gate is passed over and the exit throws "exit leads nowhere"), PASSES with the reference (`reference.diff`, also in the chunk).
