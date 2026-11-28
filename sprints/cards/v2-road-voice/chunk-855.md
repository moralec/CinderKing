# Step 855: systems/walk.js, the road lines in Rowan's voice

Change `systems/walk.js` only. Touch no other file.

The roads out of a map have gates (`pack.gates`, each `{map, exit, block?, until, line, who?, mood?}`); while a gate is closed,
walking into its exit (or into its drawn block) says its `line`. The author wants Rowan's thoughts to show his face, so a gate may
now carry `who` (and `mood`): its line must then be said by that person.

There are TWO places in `systems/walk.js` that say a gate's line, both like this today:

```js
const line = gateFor(pack, m.id, exitName, state);      // (the second place uses bname, a block's name, instead of exitName)
if (line) {
  await engine.runner.run([{ say: [line] }]);
```

In BOTH, find the gate that gave the line and pass its `who` and `mood` when it has a `who`:

```js
  const g = (pack.gates || []).find((x) => x.map === m.id && (x.exit === NAME || x.block === NAME) && x.line === line);
  await engine.runner.run([g && g.who ? { say: [line], who: g.who, mood: g.mood ?? null } : { say: [line] }]);
```

(NAME is `exitName` in the first place and `bname` in the second.) A gate with no `who` is said exactly as before:
`[{ say: [line] }]`, nothing else in the step. Change nothing else (the locked doors' lines stay as they are).

## Test

`node plans/v2-road-voice/tests/step-855.mjs` (from the build folder). Exit 0 = pass.
