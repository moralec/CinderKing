# Step 860: core/story.js, triggersFor knows win, level and hurt

Change ONE function in `core/story.js`: `triggersFor(pack, kind, detail, state)`. Touch nothing else.

Today it throws for any kind but `'enter'` and `'wear'`:

```js
  if (kind !== 'enter' && kind !== 'wear') {
    throw new Error('unknown trigger kind: "' + kind + '"');
  }
```

Allow three more kinds: `'win'` (a fight won), `'level'` (a level gained), `'hurt'` (a fight ended badly hurt):

```js
  if (!['enter', 'wear', 'win', 'level', 'hurt'].includes(kind)) {
    throw new Error('unknown trigger kind: "' + kind + '"');
  }
```

These three match on `t.on === kind` alone (no map, from or items to compare); the rest of the loop is unchanged: `when` must hold and
a used `once` trigger is skipped. Any other kind still throws.

## Test

`node plans/v2-tip-triggers/tests/step-860.mjs` (from the build folder). Exit 0 = pass.
