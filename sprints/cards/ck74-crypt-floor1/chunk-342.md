# Step 342: the stairs down are closed, with a line

Feature: **crypt** (a few lines of code)

**The change** (the author, 25 Nov). The painting has stairs down in the lower hall (20,13 and 20,14, entered from 19,14). Floor 2 is not
built yet, so they lead nowhere: stepping onto them, Rowan stays where he is, turns to them and reads "The stairs go down into the dark.
Not yet." No broken warp. The file's `closed` says where (both stair cells) and what is read.

**Files.** `js/crypt.js`.

**What exists.** `js/lairgate.js` stops a step the same way (read it): `wrap(Ctl, 'step', ...)`, `DIRS[dir]` (`[dx, dy]`), `G.px`,
`G.py`, `G.facing`, `G.scene.showFacing`, `G.busy`, `G.dialogueOpen`, `Modes.top()`, `say(pages)`.

**Do.** At the end of `js/crypt.js` (outside the SETUP), add:

```
Crypt.closed = (x, y) => G.map === 'crypt' and Crypt.data and (Crypt.data.closed || []).find(c => c.x === x && c.y === y), else null
wrap(Ctl, 'step', old => dir => {
  G.scene and not G.busy and not G.dialogueOpen and not Modes.top():
    c = Crypt.closed(G.px + DIRS[dir][0], G.py + DIRS[dir][1])
    c: G.facing = dir; G.scene.showFacing and G.scene.showFacing(); say(c.pages); return Promise.resolve(false)
  return old(dir)
})
```

**Contract.** `MAPS.crypt.warps` has nothing on 20,13 or 20,14. From crypt 19,14 the right arrow shows the line, the hero stays on 19,14
facing right; A closes it; again the same. The rest of the lower hall walks as before (17,14 <-> 19,14; the east passage 22,14 up to
22,11).

**Traps.** Do not add a warp or change the rows: the stairs stay floor in the grid; only the step onto them is stopped. Keep the line in
the data (`c.pages`), not in the code.

**Acceptance test.** `node plans/ck74-crypt-floor1/tests/chunk-342.mjs` (about 3 min).
