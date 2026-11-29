# Card V2OP: what the story needs (for the main session; describes, does not edit)

Nothing here is needed for the card to land: steps 885–887 only add pages, and their tests inject their own words. This is what makes
the game *use* them once they have landed. The compiler (tools/story/emit_engine.py) and the sheets (story/sheets/P.json) are not
touched by this card.

## 1. Mabel Fenn: two replies, "I'd like to buy" / "I'd like to sell"

The author, 29 Nov: "for the buy and sell we can have different entries in the conversation to buy or sell". Today the sheet gives
Mabel only lines (`"Fenn's Store. Rope, rations, a blade if you must. Coin first, dear."`), and nothing in the pack opens her shop (the
`open: shop` command exists in main.js, but only tests call it). Proposed, in her `talks` (her greet stays as it is):

```json
{"say": "I'd like to buy", "pages": [], "do": [{"open": "shop", "with": {"shop": "fenn-store", "mode": "buy"}}]},
{"say": "I'd like to sell", "pages": [], "do": [{"open": "shop", "with": {"shop": "fenn-store", "mode": "sell"}}]}
```

Neither reply has `once` or `then`: they stay on her list for good. Whether Mabel says a line before the screen opens (pages) is the
author's call; empty here, so no new words to approve and nothing to check against the no-repeated-lines rule.

**The compiler, `tools/story/emit_engine.py`:**
- `open` is already a command and `shop` already a page (VOCAB_DEFAULT `pages: ["shop", "book"]`): the replies above pass through as
  they are, as `{"open": "book", "with": {"shelf": [...]}}` does for the bookshelves.
- New checks on an `open: shop`: `with.shop` is a shop in data/shops.json, and `with.mode` is `"buy"` or `"sell"` (a missing mode still
  opens the old pages/shop.js, see main.js.diff; the compiler should require one, so no new talk opens the old page).
- Add `"loot"` to `pages` (part 2).

## 2. Containers: the painted barrel, crate, sack or chest opens on the loot screen

Today each keepsake thing (`ks-old-horseshoe`, `ks-thornreach-penny`, `ks-carved-knight`, `ks-candle-stub`) has one `once` entry that
gives the thing at once (`give` with "Rowan found [the X]." and 5 XP), runs its tips and, for the knight, starts Pella's Knight. The
walk marks the thing's id used after the entry (systems/walk.js), which is what the r52 checks and the save rely on.

Proposed emit for each, e.g. the barrel by Rowan's door:

```json
{"when": ["not:used:ks-old-horseshoe"], "do": [
  {"say": ["A rusty horseshoe, three nails still in it. That's luck, isn't it?"], "who": "rowan", "mood": "calm"},
  {"open": "loot", "with": {"id": "ks-old-horseshoe", "title": "THE BARREL", "items": ["old-horseshoe"]}},
  {"if": ["used:ks-old-horseshoe", "not:found-old-horseshoe"], "do": [{"give": [], "xp": 5}, {"set-flag": "found-old-horseshoe"}]},
  {"if": ["not:containers-taught"], "do": [...as today...]},
  {"if": ["not:tip-keepsake"], "do": [...as today...]}]}
```

- **No `once`:** backing out with B must not lose the thing. Instead `when: not:used:<thing id>`: pages/loot.js marks the thing's id
  used when the container is emptied, the same mark `once` makes today, so the entry goes quiet and `sprite_used` shows exactly as now.
- **Saves:** what is taken is in `state.used` (`loot:<thing id>:<item>` per item, the thing id when empty), a list every save already
  holds and checks; old saves with the thing id already used never open it again. No save version change.
- XP, quest starts (the knight: `quest pellas-knight on` + `advance`) and flags go inside the `if used:<thing id>` with a `found-…`
  flag, so they happen once, on the visit that empties it.
- "Rowan found [the X]." is no longer needed (the screen shows what he takes). Rowan's first line (what he sees) stays before the screen.
- **Container names** for the titles are the author's: the sheet's thing words (barrel, crate, feed sack, honey jar) would give "THE
  BARREL", "THE CRATE", "THE FEED SACK", "THE HONEY JAR". The compiler takes them from a new optional `container` name on the thing.

**Tests that change by design when part 2 is emitted:** r52-containers-real (A on the barrel then opens the loot screen; its
"Rowan found the Old Horseshoe." box check and the press-through flow become "A, then A on the thing / TAKE ALL").
