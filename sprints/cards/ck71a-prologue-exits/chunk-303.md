# Step 303: walking into a closed exit

Feature: **world** (one file)

**The fault.** In the Prologue Rowan walks off the edge of Brindlemere into Thornwood and every other road. The author: "Orwyn wants
you home by dusk. The road can wait." From this step an arrow into a closed exit shows that exit's line in the dialogue box, and Rowan
stays in town on the tile where he stood.

**Files.** `js/closed.js`.

**Do.** Add below the object `Closed`, exactly this shape (as `js/lairgate.js` does for a lair's gate):

```
wrap(Ctl, 'step', old => (dir) => {
  if (G.scene && !G.busy && !G.dialogueOpen && !Modes.top()) {
    const c = Closed.at(G.map, G.px + DIRS[dir][0], G.py + DIRS[dir][1])
    if (c) {
      G.facing = dir
      if (G.scene.showFacing) G.scene.showFacing()
      say([c.says])                                  // one page: the exit's line
      return Promise.resolve(false)                  // no step: Rowan stays where he is
    }
  }
  return old(dir)
})
```

**Contract.** A new game, Rowan on the tile inside the town next to an exit (east: 46,11; north: 35,1; south: 35,30; west: 1,13): the
arrow into the exit leaves him on `town` on the same tile, and the dialogue box shows that exit's line of the data, one page; A closes
it and an arrow away from the exit walks him on. After Elder Maren gives her quest the east exit leads out of town as before.

**Traps.**
1. Do not make the exit solid (`Ctl.blocked`): the suite walks to every exit (`data.reachable`). Refuse the step only.
2. Only a step is refused: `hook.actions.travel` and the warps of doors are not touched.
3. Keep the guard (`G.scene && !G.busy && !G.dialogueOpen && !Modes.top()`): while a line is open, a held arrow must not say it again.

**Acceptance test.** `node plans/ck71a-prologue-exits/tests/chunk-303.mjs` (about 6 min): the four exits by keys, A, a step away; Elder
Maren's quest (set-up) and the east road out.
