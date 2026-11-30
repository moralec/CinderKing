# Step 341: the Gravecaller by his throne, the vial in the east alcove

Feature: **crypt** (a few lines of code)

**The change** (the author, 25 Nov). Everything the game placed in the old room moves to its spot on the new floor, by the file's `move`:
the Gravecaller stands in front of his throne (5,4), where Rowan meets him coming up the gap in the wall (5,5); the red vial among the
bones waits in the chest of the east alcove (21,3), past the rubble room; the old way out (8,11) is the stair up (11,2). The Gravecaller
keeps his own picture where he stands now.

**Files.** `js/crypt.js`.

**Do.** In `SETUP.push(function crypt() { ... })`, after the loop over the warps into the crypt and BEFORE the last line (the
`console.error` of `Crypt.missing`), add:

```
done = new Set()                                    // an object reached twice (SPOT and hook.landmarks share them) moves once
mv(o)   o in done, or o.x < 0 (a place off the map): return
        done.add(o); n = d.move[o.x + ',' + o.y]; n: o.x = n[0]; o.y = n[1]; else Crypt.missing.push(o.x + ',' + o.y)
every value s of SPOT, of hook.landmarks, of Folk.place, every a of ACTORS, i of ITEMS, n of hook.npcs, every p of every list of
  Tales.at: it exists and its map === 'crypt': mv(it)
every key of Object.keys(MapFoes.at) that starts with 'crypt,':
  [map, x, y] = key.split(','); n = d.move[x + ',' + y]
  none: Crypt.missing.push('foe ' + key); next
  id = MapFoes.at[key]; delete MapFoes.at[key]; MapFoes.at['crypt,' + n[0] + ',' + n[1]] = id
```

**Contract.** After START: `Crypt.missing` is empty; `hook.landmarks.boss` is crypt 5,4, `.vial` crypt 21,3, `.cryptExit` crypt 11,2;
`Tales.at['the-restless-crypt'][4]` is crypt 5,4; the only crypt key of `MapFoes.at` is `crypt,5,4`; nothing is drawn at 8,3 or 14,7. With
the keys from 11,3 (down 4, left 3, up 1, left 3, up 1) Rowan reaches 5,5; up and A: the Gravecaller's fight; won: stage 5 and the
Gravecaller's Bell. Then down, right 3, down, right 13, up 3: the east alcove at 21,4; up and A on the chest: a Healing Draught.

**Traps.** `MapFoes.at` was filled by its own SETUP from the old places (`crypt,8,3`): without the re-key the Gravecaller is drawn as a
plain figure. `hook.npcs` is a getter: read it, then change the objects in it. Change the keys of `MapFoes.at` after collecting them
(`Object.keys` first), not while walking the object.

**Acceptance test.** `node plans/ck74-crypt-floor1/tests/chunk-341.mjs` (about 4 min).
