# Step 861: systems/walk.js, after a random fight, fire win, level and hurt

Change `systems/walk.js` only. Touch no other file.

In the encounter check after a step (section 7), the fight is started like this today:

```js
            await engine.battle.fight(foe, { backdrop: enc.backdrop ?? null });
```

`engine.battle.fight` resolves with the result: `'won'`, `'lost'` or `'fled'`. Replace that one line with:

```js
            const levelBefore = state.hero.level;
            const result = await engine.battle.fight(foe, { backdrop: enc.backdrop ?? null });
            if (result === 'won') engine.triggers.fire('win', { foe });
            if (state.hero.level > levelBefore) engine.triggers.fire('level', { level: state.hero.level });
            if (result !== 'lost') {
              const maxHp = derive(state.hero, engine.content.items, engine.content.srd.rules).maxHp;
              if ((state.hero.hp ?? maxHp) * 2 <= maxHp) engine.triggers.fire('hurt', {});
            }
```

and add at the top of the file: `import { derive } from '../core/hero.js';` (`state` is the `engine.state` the function already uses
there; `hp` null means full). Keep the lines after it (`fought = true` before, `await afterScript()` after) as they are. The triggers
only queue scripts (`engine.triggers.fire`); the walk runs them as it already does.

## Test

`node plans/v2-tip-triggers/tests/step-861.mjs` (from the build folder). Exit 0 = pass.
