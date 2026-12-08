# Action battles, addendum E: the B menu in a cream box, and a bar of things to use

* **Author:** Carlos Morales (decisions); Claude (addendum)
* **Date:** 2026-12-08 (revised the same day after the review, docs/designs/action-battle/addendum-e-review.md)
* **Changes:** the design's "The B menu" (approved 6 Dec) and its drawing today (`systems/arena.js` openMenu, closeMenu, menuKey).
  What B offers, when it may open (`canPause`), a drink costing a round and Run's chance roll do not change. Only how the menu
  looks and how a thing is picked.

## What the author asked for

After playing the arena build with addendum D on the handheld (7 Dec evening; story/PLAY-NOTES-2026-12-07.md, row 20):

* "Action menu in fights is not white and difficult to navigate (I suggest items and run, and items opens a visual bar with
  things you can use)."

On the mock-up (https://claude.ai/artifact/9VUngEEtUP5KvRh3TRJskq, "The fight's B menu" screen): "Visually both look great."

What is wrong today: the menu is the pages' default panel (`layouts.parts.panel`, fill `#203020` at 0.85) with the list in the
pages' ink, which is the same `#203020`: dark words on dark. Choosing Item writes the draughts' list at another place with no box
under it, over the menu.

## The changes

1. **The box.** B opens a small box in the cream card look (`layouts.parts.card`, the talk box's look, dark words), on the right
   above the foe (moved slightly from today's place to fit the cream box): **Items**, then **Run**. Against a boss only Items, and
   the box is one `gap` shorter. The cursor starts on Items; up and down move (stopping at the ends), A picks, B closes; left and
   right do nothing. Data: `layouts.arena.menu` {panel, list, gap} plus `style`, the name of a panel style in `layouts.parts`
   (CinderKing `"card"`), looked up as `parts.panel(engine, M.panel, {style: layouts.parts[M.style]})`; left out, today's default
   panel.
2. **The fight waits, dimmed.** While the box or the bar is open, one black rect over the whole screen at `dim` (CinderKing 0.18),
   made on the arena's layer before the box, so it dims the fight and the HP panels and lies under the box and the bar. Left out
   or 0: no rect.
3. **The bar.** Items opens a bar across the top, under the two health panels (both fighters stay in sight): a cream box with a
   row of square slots, one per thing in `potionList` (systems/battle.js:73: exactly the drinkable things in the bag, kind `potion`
   with a heal, sorted by name; never every `kind: potion`). The box is destroyed while the bar is open and rebuilt on B, cursor
   on Items.
   * A slot shows the thing's icon (`facts(id, engine.state, content).icon`, core/itemfacts.js:19, drawn with `parts.icon` as
     pages/itemscreen.js:102 does) and its count right-aligned in the slot's bottom-right corner, shown only above 1 (as the Items
     page).
   * Three looks, from data: the **chosen** slot (fill `chosen_fill`, edge `frame_ink`, 2 px), a **filled** slot (fill `slot_fill`,
     edge `slot_edge`, 1 px), an **empty** slot (the filled look, no icon).
   * On the right of the slots: the chosen thing's name, wrapped to at most two rows of 16 letters with core/textfit.js `rows()`,
     at `name`, rows `line` apart; under it, at `name` y + 2 `line`, what it does: texts `battle.heals` ("Heals {heal}", from its
     `effect.heal`) in `what_ink`.
   * Left and right move the cursor over the things only (never onto an empty slot), stopping at the ends; up and down do nothing.
     A uses the chosen thing exactly as today's list does (rolled, out of the bag, the drink goes with the next step); B goes back
     to the box.
4. **Nothing to use.** With nothing usable the bar still opens, all slots empty, and `battle.none` ("Nothing to drink.") is
   written at `name`. A does nothing; B goes back.
5. **More things than slots.** The bar shows `slots` slots (CinderKing 6). With more things, the row scrolls to keep the cursor
   in sight, and `<` and `>` are drawn at `more_left` and `more_right` when there are things beyond that end.
6. **Icons arrive late.** `parts.icon` loads a picture on first use, while keys are handled at once. As pages/itemscreen.js:102
   does, each bar draw takes a number; an icon that arrives after the bar has moved on or closed is destroyed, a failed load is
   ignored. `closeMenu` (also called by `winNow` and the fight's close) removes the box, the bar, the dim and every icon.
7. **Sound.** Moving the cursor in the box or along the bar plays the `cursor` moment of `layouts.arena.sounds` (CinderKing the
   existing `arena-blip`); left out, silent. `cursor` joins the moments the check accepts (core/content.js:198).

Words: texts `battle.items` "Items" for the arena's box (left out: `battle.item`, which stays for the menu battle);
`battle.heals` "Heals {heal}" (required when `bar` is present).

**Old data.** An arena game with no `menu.bar` keeps today's draught list (`menu.potions`, `menu.note`), so the older arena
fixtures still drink. CinderKing moves to the bar and drops `potions` and `note`.

## Data (CinderKing)

```json
"menu": {
  "panel": [236, 100, 76, 48], "list": [244, 110, 64, 32], "gap": 16, "style": "card", "dim": 0.18,
  "bar": { "panel": [6, 32, 308, 38], "slots": 6, "first": [16, 37], "slot": [24, 28], "step": 26,
           "icon": [4, 3], "count": [22, 19], "name": [182, 40], "line": 10,
           "more_left": [7, 47], "more_right": [171, 47],
           "chosen_fill": "#f8f8e8", "frame_ink": "#203020", "slot_fill": "#e6e2c8", "slot_edge": "#a8a48c", "what_ink": "#587058" }
}
```

Screen pixels; `icon` and `count` from a slot's corner (`count` is the right edge of a right-aligned number); slots end at
16 + 5 x 26 + 24 = 170, `>` at 171-178, the name from 182 (16 letters to the panel's inside edge 313); `<` at 7-14, before the
first slot at 16. Inks `#rrggbb`.

## Checks (core/content.js, the arena layout check)

`menu.panel` and `list` four whole numbers, `gap` whole > 0 (not checked today either); `style` names an object in
`layouts.parts` with `fill` and `edge` `#rrggbb`; `dim` 0-1; `bar` every field above (rects and points whole numbers, `slots`
whole 1-12, inks `#rrggbb`); `cursor` among the sound moments; `battle.heals` contains `{heal}` when `bar` is present.

## Test hook

`view().menu` stays true while the box or the bar is open; `view().bar` is `null` or `{index, ids}` (the chosen slot and the
things shown), so a test can press right and read the slot. `arenaStep` with `drink` works as today (it does not go through the
menu).

## Where

| Where | Change | Who |
|---|---|---|
| `systems/arena.js` | the box in `menu.style`, the dim, the rows from `battle.items`; the bar (slots, icons with the draw number, counts, looks, name and what, empty, scrolling and arrows, the `cursor` sound); menuKey's keys; closeMenu removes everything; `view().bar`; no `bar`: today's list | card |
| `core/content.js` | the checks above | card |
| `layouts.json`, `texts.json` | the data above; `battle.items`, `battle.heals` | data |

One card. The landed test step-963 (reads the "Item" row, "<name> x2" and presses down on the list) is superseded by the card's
tests for CinderKing's data and kept running on its own fixture (no `bar`: today's list); steps 964 and 965 are checked by the card.

## Alternatives

* **Keep the list, only make the box cream.** Rejected: the author asked for a visual bar; pictures read faster than names on
  the handheld's screen.
* **The bar at the bottom, as many games put a quick bar.** Rejected: it covers both fighters' feet and Rowan's drink frame; the
  sky under the health panels is empty.
* **Every thing in the bag in the bar** (keys, rope, notes). Rejected: only what can be used in a fight belongs there; the rest is
  on the Items page.
