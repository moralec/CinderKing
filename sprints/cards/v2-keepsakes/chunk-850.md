# Step 850: core/bag.js, keepsakes listed last

Change ONE function in `core/bag.js`: `rows(state, items)`. Touch nothing else in the file and no other file.

Today it returns the worn things (sorted by name), then the bag's things (sorted by name). Items of `kind: 'keepsake'` (little
things Rowan collects, CK-165) must come after all the bag's other things, also sorted by name among themselves:

```js
  worn.sort((a, b) => a.name.localeCompare(b.name));
  const other = bag.filter((r) => r.kind !== 'keepsake');
  const keep = bag.filter((r) => r.kind === 'keepsake');
  other.sort((a, b) => a.name.localeCompare(b.name));
  keep.sort((a, b) => a.name.localeCompare(b.name));
  return [...worn, ...other, ...keep];
```

The rows keep their shape `{id, name, count, worn, kind}`; an unknown id still throws `unknown item: "<id>"`.

## Test

`node plans/v2-keepsakes/tests/step-850.mjs` (from the build folder). Exit 0 = pass.
