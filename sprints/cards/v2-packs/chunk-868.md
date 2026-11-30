# Step 868: core/content.js, every chapter's pack merged into content.pack

Change `core/content.js` only.

Today `loadContent` reads `game.packs[0].file` and returns it as `pack`. Make it read **every** entry of `game.packs`, in order, and
return their merge as `pack`, plus `chapters`, the list of each entry's `chapter`.

1. Every entry of `game.packs` must have a `file` string; a missing one is a ContentError naming `packs.<i>.file` (as `packs.0.file`
   is today). Each pack file gets the same version check as today (`_checkVersion(pack, path, 'pack')`).
2. Merge, starting from a copy of the first pack, then each later pack in order. For every key of the later pack:
   - the key `start`, and any key whose value is not a list or a plain object (`pack`, `chapter`, `title`, ...): keep the first
     pack's value (a later chapter's `start` never runs at New game);
   - a key the merge does not have yet: take the later pack's value;
   - a list: the merged list followed by the later list's items. For `flags`, an item already in the list is not added twice. For
     every other list, an item with an `id` already in the merged list is a ContentError: message
     `<later file>: <key> has the id "<id>", already in an earlier pack`, field `<key>`;
   - a plain object (`talks`, `quests`, `texts`, `scenes`, `doors`, ...): each of its keys is added. For `talks` a key already there
     (one person's talks in two chapters) joins: the merged list followed by the later list. For every other object a key already
     there is a ContentError: message `<later file>: <key> has the id "<id>", already in an earlier pack`, field `<key>`.
3. The packs read from `getJson` are not changed (copy what you merge into).
4. Return `pack` (the merge) and a new key `chapters` (`['P']` today) beside the others.

With one pack, `pack` is exactly that pack.

## Test

`node plans/v2-packs/tests/step-868.mjs` (from the build folder). Exit 0 = pass.
